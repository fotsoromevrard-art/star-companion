/**
 * Bibliothèque de réponses écrites à l'avance.
 * Les réponses sont dans library.json : modifier ce fichier suffit à changer ce que dit Léonard.
 * Le même fichier peut être hébergé en ligne (REMOTE_URL) pour corriger les réponses sans refaire l'APK.
 */
import bundled from "./library.json";
import { hasAnyWord, normalizeText } from "./text";

export type LibraryEntry = {
  id: string;
  /** Fragments d'expression régulière, appliqués à un texte sans accents et en minuscules. */
  words: string[];
  answer: string;
};

export type Library = { version: number; entries: LibraryEntry[]; fallbacks: string[] };

/** Fichier public de votre dépôt : les réponses qu'il contient remplacent celles de l'APK (même id). */
export const REMOTE_URL = "https://raw.githubusercontent.com/fotsoromevrard-art/star-companion/main/apps/web/src/leonardo/library.json";
const CACHE_KEY = "leonardo-library-v1";

const isLibrary = (value: unknown): value is Library => {
  const data = value as Library | null;
  return Boolean(
    data && Array.isArray(data.entries) && Array.isArray(data.fallbacks) &&
    data.entries.every((entry) => typeof entry?.id === "string" && typeof entry.answer === "string" && Array.isArray(entry.words))
  );
};

let active: Library = bundled as Library;

/** Superpose une bibliothèque en ligne à celle de l'APK : même id = réponse remplacée, nouvel id = ajoutée. */
export const mergeLibrary = (base: Library, extra: Library): Library => {
  const replaced = new Map(extra.entries.map((entry) => [entry.id, entry]));
  const entries = base.entries.map((entry) => replaced.get(entry.id) ?? entry);
  for (const entry of extra.entries) if (!base.entries.some((item) => item.id === entry.id)) entries.push(entry);
  return { version: extra.version, entries, fallbacks: extra.fallbacks.length ? extra.fallbacks : base.fallbacks };
};

const safeRegexList = (words: string[]) => words.filter((word) => {
  try { new RegExp(word); return true; } catch { return false; }
});

/** Renvoie l'entrée la mieux reconnue, ou null. En cas d'égalité, la première de la liste gagne. */
export const matchAnswer = (question: string, library: Library = active): LibraryEntry | null => {
  const normalized = normalizeText(question);
  let best: { entry: LibraryEntry; score: number } | null = null;
  for (const entry of library.entries) {
    const hits = safeRegexList(entry.words).filter((word) => hasAnyWord(normalized, [word])).length;
    if (hits > 0 && (!best || hits > best.score)) best = { entry, score: hits };
  }
  return best?.entry ?? null;
};

let fallbackIndex = 0;
export const fallbackAnswer = (library: Library = active) => {
  const list = library.fallbacks.length ? library.fallbacks : ["Pose-moi ta question autrement."];
  fallbackIndex = (fallbackIndex + 1) % list.length;
  return list[fallbackIndex];
};

/** Charge la copie gardée en mémoire du téléphone, puis tente de la mettre à jour en ligne (4 secondes au plus). */
export const refreshLibrary = async () => {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as unknown;
    if (isLibrary(cached)) active = mergeLibrary(bundled as Library, cached);
  } catch { /* pas de cache */ }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(REMOTE_URL, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timer);
    if (!response.ok) return;
    const remote = await response.json() as unknown;
    if (!isLibrary(remote)) return;
    active = mergeLibrary(bundled as Library, remote);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(remote)); } catch { /* stockage indisponible */ }
  } catch { /* hors ligne : on garde la bibliothèque de l'APK */ }
};
