import type { PublicUserSettingsDTO, SettingsInput } from "../types";

export type Kind = "anthropic" | "google-gemini" | "openai-compatible";

export const KINDS: Record<Kind, { label: string; url: string; models: string[] }> = {
  anthropic: { label: "Anthropic (Claude)", url: "https://api.anthropic.com/v1", models: ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"] },
  "google-gemini": { label: "Google (Gemini)", url: "https://generativelanguage.googleapis.com/v1beta", models: ["gemini-3.8-flash"] },
  "openai-compatible": { label: "OpenAI ou service compatible", url: "https://api.openai.com/v1", models: [] }
};

export const kindOf = (provider: string): Kind => {
  const value = provider.toLowerCase();
  if (value === "anthropic" || value.startsWith("claude")) return "anthropic";
  if (value.startsWith("google") || value.startsWith("gemini")) return "google-gemini";
  return "openai-compatible";
};

export const trimUrl = (value: string) => value.trim().replace(/\/+$/, "");

export const buildSettingsInput = (
  current: PublicUserSettingsDTO,
  form: { kind: Kind; url: string; model: string; key: string; maxTokens: number }
): SettingsInput => {
  const url = trimUrl(form.url);
  // Un profil est lié à un fournisseur et à une adresse : une clé ne suit jamais vers une autre adresse.
  const sameTarget = (provider: { provider: string; apiBaseUrl: string }) => kindOf(provider.provider) === form.kind && trimUrl(provider.apiBaseUrl) === url;
  const active = current.providers.find((provider) => provider.id === current.activeProviderId);
  const existing = active && sameTarget(active) ? active : current.providers.find(sameTarget);
  const id = existing?.id ?? `leo-${form.kind}-${Date.now().toString(36)}`;
  const activeModelId = existing?.id === current.activeProviderId ? current.activeModelId : "";
  const model = form.model.trim();
  const known = existing?.models.find((item) => item.model === model);
  // Les autres modèles du profil (mémoire, transcription…) sont conservés.
  const modelId = known?.id ?? (existing?.models.some((item) => item.id === activeModelId) ? activeModelId : `leo-chat-${Date.now().toString(36)}`);
  const entry = { ...(known ?? {}), id: modelId, label: model, model, generationParameters: { temperature: 0.85, maxTokens: form.maxTokens, topP: 1 } };
  const models = [...(existing?.models.filter((item) => item.id !== modelId) ?? []), entry];
  const profile = {
    id,
    label: existing?.label ?? KINDS[form.kind].label,
    provider: form.kind,
    apiBaseUrl: url,
    ...(form.key.trim() ? { key: form.key.trim() } : {}),
    models
  };
  // Les préférences par module qui viseraient un modèle disparu sont retirées.
  const providers = [...current.providers.filter((provider) => provider.id !== id), profile];
  const preferences: SettingsInput["moduleModelPreferences"] = Object.fromEntries(
    Object.entries(current.moduleModelPreferences ?? {}).filter(([moduleId, value]) =>
      moduleId !== "chat" && providers.some((provider) => provider.id === value?.providerId && provider.models.some((item) => item.id === value.modelId)))
  );
  return {
    activeProvider: form.kind,
    apiBaseUrl: url,
    model,
    apiKey: form.key.trim(),
    temperature: 0.85,
    maxTokens: form.maxTokens,
    topP: 1,
    language: "en",
    providers,
    activeProviderId: id,
    activeModelId: modelId,
    moduleModelPreferences: preferences,
    autoSummarizeUser: current.autoSummarizeUser
  };
};
