/** Liaison entre le jeu et l'API existante de Star Companion (serveur ou moteur embarqué Android). */
import { api, request } from "../lib/api";
import type { ChatDTO, CharacterDTO, MessageDTO, PublicUserSettingsDTO } from "../types";
import { FIRST_GREETING, GAME_TAG, leonardoCharacter, returningGreeting, versionTag } from "./character";
import { analyseCuriosity, buildStageNote, type CuriosityMessage } from "./progression";
import { themeById } from "./themes";
import { treasureById, type Treasure } from "./treasures";

const MEMORY_TURNS = 20;
const PENDING_ID = "pending-question";

let characterPromise: Promise<CharacterDTO> | null = null;

const loadLeonardo = async () => {
  const characters = await api.characters.list();
  const found = characters.find((character) => character.tags.includes(GAME_TAG));
  if (!found) return api.characters.create(leonardoCharacter());
  if (!found.tags.includes(versionTag)) return api.characters.update(found.id, leonardoCharacter());
  return found;
};

/** Crée Léonard au premier lancement. La promesse partagée évite un double ajout. */
export const ensureLeonardo = () => {
  characterPromise ??= loadLeonardo().catch((error) => {
    characterPromise = null;
    throw error;
  });
  return characterPromise;
};

export const listSessions = async (characterId: string) =>
  (await api.chats.list())
    .filter((chat) => chat.characterId === characterId && !chat.deletedAt && !chat.isArchived)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export const loadMessages = (chatId: string) =>
  request<MessageDTO[]>(`/api/messages?chatId=${encodeURIComponent(chatId)}`);

/** Toutes les questions du joueur, toutes séances confondues. */
export const loadQuestions = async (sessions: ChatDTO[]): Promise<CuriosityMessage[]> => {
  const ids = new Set(sessions.map((chat) => chat.id));
  const messages = await request<MessageDTO[]>("/api/messages");
  return messages
    .filter((message) => message.role === "user" && ids.has(message.chatId))
    .map(({ id, chatId, content, createdAt }) => ({ id, chatId, content, createdAt }));
};

const sessionTitle = () =>
  `Séance du ${new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`;

/** Ouvre une nouvelle séance : Léonard parle le premier. */
export const createSession = async (characterId: string): Promise<ChatDTO> => {
  const sessions = await listSessions(characterId);
  // Une séance encore vierge est réutilisée plutôt que d'en empiler.
  const untouched = sessions.find((chat) => chat.messageCount <= 1);
  if (untouched) {
    if (untouched.messageCount === 0) await greet(untouched.id, characterId, FIRST_GREETING);
    return untouched;
  }

  const previous = sessions[0];
  let greeting = FIRST_GREETING;
  if (previous) {
    const state = analyseCuriosity(await loadQuestions(sessions));
    const latest = Object.entries(state.themes).sort((a, b) => b[1].lastAt.localeCompare(a[1].lastAt))[0];
    greeting = returningGreeting(latest ? themeById(latest[0])?.label ?? null : null);
  }
  const chat = await api.chats.create({
    title: sessionTitle(),
    characterId,
    memoryTurns: MEMORY_TURNS,
    // Ce que Léonard a retenu du visiteur le suit d'une séance à l'autre.
    userProfileSummary: previous?.userProfileSummary ?? ""
  });
  await greet(chat.id, characterId, greeting);
  return chat;
};

const greet = (chatId: string, characterId: string, content: string) =>
  api.messages.create({ chatId, role: "assistant", characterId, content, variants: [content], activeVariantIndex: 0 });

/** Reprend la séance la plus récente, ou en ouvre une première. */
export const resumeSession = async (characterId: string) => {
  const sessions = await listSessions(characterId);
  if (!sessions.length) return createSession(characterId);
  const latest = sessions[0];
  if (latest.messageCount === 0) await greet(latest.id, characterId, FIRST_GREETING);
  return latest;
};

const toEnvelope = (note: string) =>
  JSON.stringify({ type: "user-custom-config", version: 2, displayName: "", prefix: "", prompt: "", suffix: note.slice(0, 9000) });

/**
 * Avant l'envoi : calcule les découvertes provoquées par la question
 * et joint à la séance les notes de mise en scène lues par le moteur.
 */
export const prepareTurn = async (characterId: string, chatId: string, content: string): Promise<Treasure[]> => {
  const sessions = await listSessions(characterId);
  const questions = await loadQuestions(sessions);
  const pending: CuriosityMessage = { id: PENDING_ID, chatId, content, createdAt: new Date().toISOString() };
  const all = [...questions, pending];
  await api.chats.update(chatId, { userPersona: toEnvelope(buildStageNote(all, chatId, PENDING_ID)) });

  if (!questions.some((question) => question.chatId === chatId)) {
    const flat = content.replace(/\s+/g, " ").trim();
    await api.chats.update(chatId, { title: flat.length > 48 ? `${flat.slice(0, 47)}…` : flat });
  }

  return analyseCuriosity(all)
    .discoveries.filter((found) => found.messageId === PENDING_ID)
    .map((found) => treasureById(found.treasureId))
    .filter((treasure): treasure is Treasure => Boolean(treasure));
};

/** Vrai si une clé est enregistrée, ou si le modèle tourne sur le réseau local. */
export const hasVoice = (settings: PublicUserSettingsDTO) => {
  const active = settings.providers.find((provider) => provider.id === settings.activeProviderId);
  const localUrl = /^https?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i;
  return Boolean(active?.hasKey || settings.hasApiKey || localUrl.test(active?.apiBaseUrl ?? settings.apiBaseUrl));
};

const ERRORS: Record<string, string> = {
  configuration_incomplete: "La configuration du modèle est incomplète. Vérifie les réglages.",
  invalid_url: "L'adresse du service d'intelligence artificielle n'est pas valide.",
  authentication: "La clé API est refusée par le fournisseur. Vérifie-la dans les réglages.",
  permission_denied: "Cette clé n'a pas accès au modèle choisi.",
  model_not_found: "Le modèle choisi est introuvable chez ce fournisseur.",
  rate_limited: "Trop de demandes à la fois. Patiente un instant.",
  quota_exceeded: "Le quota ou le crédit du compte fournisseur est épuisé.",
  context_overflow: "La conversation est devenue trop longue pour ce modèle. Ouvre une nouvelle séance.",
  safety_blocked: "Le fournisseur a bloqué cette demande.",
  timeout: "La réponse tarde trop. Réessaie.",
  tls_failed: "La connexion sécurisée au fournisseur a échoué.",
  connection_failed: "Impossible de joindre le fournisseur. Vérifie ta connexion Internet.",
  provider_unavailable: "Le fournisseur est momentanément indisponible.",
  budget_blocked: "Le budget fixé dans les réglages avancés est atteint.",
  stream_interrupted: "La réponse a été interrompue."
};

export const describeError = (code: unknown, fallback: unknown) =>
  (typeof code === "string" && ERRORS[code]) || (typeof fallback === "string" && fallback) || "La réponse n'est pas parvenue jusqu'à toi.";
