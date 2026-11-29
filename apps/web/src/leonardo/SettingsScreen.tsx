/** Choix du modèle et du fournisseur. La clé est saisie ici et gardée par le moteur local, jamais dans le code. */
import { useEffect, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import type { PublicUserSettingsDTO } from "../types";
import { Icon } from "./icons";
import { describeError } from "./service";
import { buildSettingsInput, KINDS, kindOf, trimUrl, type Kind } from "./settingsModel";

export function SettingsScreen({ onBack, onAdvanced }: { onBack: () => void; onAdvanced: () => void }) {
  const [current, setCurrent] = useState<PublicUserSettingsDTO | null>(null);
  const [form, setForm] = useState({ kind: "anthropic" as Kind, url: KINDS.anthropic.url, model: KINDS.anthropic.models[0], key: "", maxTokens: 4000 });
  const [status, setStatus] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [working, setWorking] = useState(false);

  const fill = (settings: PublicUserSettingsDTO) => {
    setCurrent(settings);
    const active = settings.providers.find((provider) => provider.id === settings.activeProviderId);
    // Sans configuration, on garde la proposition par défaut.
    if (!active && !settings.hasApiKey) return;
    const kind = kindOf(active?.provider ?? settings.activeProvider);
    const model = active?.models.find((item) => item.id === settings.activeModelId);
    setForm({
      kind,
      url: active?.apiBaseUrl ?? settings.apiBaseUrl,
      model: model?.model ?? settings.model,
      key: "",
      maxTokens: model?.generationParameters?.maxTokens ?? Math.max(settings.maxTokens, 1200)
    });
  };

  useEffect(() => {
    void api.settings.get().then(fill).catch(() => setStatus({ tone: "bad", text: "Les réglages sont illisibles pour l'instant." }));
  }, []);

  const keyStored = Boolean(current?.providers.some((provider) =>
    provider.hasKey && kindOf(provider.provider) === form.kind && trimUrl(provider.apiBaseUrl) === trimUrl(form.url)));

  const save = async (event: FormEvent, test: boolean) => {
    event.preventDefault();
    if (!current || working) return;
    if (!form.model.trim() || !/^https?:\/\//i.test(form.url.trim())) {
      setStatus({ tone: "bad", text: "Indique un modèle et une adresse commençant par https://." });
      return;
    }
    setWorking(true);
    setStatus(null);
    try {
      fill(await api.settings.update(buildSettingsInput(current, form)));
      if (test) {
        const result = await api.settings.test();
        setStatus({ tone: "ok", text: `Léonard répond (${result.model}).` });
      } else {
        setStatus({ tone: "ok", text: "Réglages enregistrés." });
      }
    } catch (error) {
      setStatus({ tone: "bad", text: describeError(null, error instanceof Error ? error.message : null) });
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="leo-page-screen">
      <header>
        <button type="button" className="leo-icon" onClick={onBack} aria-label="Retour"><Icon name="close" /></button>
        <h1>Réglages</h1>
      </header>
      <form className="leo-form" onSubmit={(event) => void save(event, false)}>
        <p className="leo-hint">La voix de Léonard vient d'un modèle d'intelligence artificielle. La clé API s'obtient chez le fournisseur (service payant à l'usage).</p>
        <label>Fournisseur
          <select value={form.kind} onChange={(event) => {
            const kind = event.target.value as Kind;
            setForm({ ...form, kind, url: KINDS[kind].url, model: KINDS[kind].models[0] ?? "", key: "" });
          }}>
            {Object.entries(KINDS).map(([id, kind]) => <option key={id} value={id}>{kind.label}</option>)}
          </select>
        </label>
        <label>Modèle
          <input value={form.model} list="leo-models" autoCapitalize="none" autoCorrect="off" onChange={(event) => setForm({ ...form, model: event.target.value })} placeholder="Nom exact du modèle" />
          <datalist id="leo-models">{KINDS[form.kind].models.map((model) => <option key={model} value={model} />)}</datalist>
        </label>
        <label>Adresse de l'API
          <input type="url" value={form.url} autoCapitalize="none" onChange={(event) => setForm({ ...form, url: event.target.value })} />
        </label>
        <label>Clé API
          <input type="password" value={form.key} autoComplete="off" onChange={(event) => setForm({ ...form, key: event.target.value })} placeholder={keyStored ? "Clé enregistrée (laisser vide pour la garder)" : "Colle ta clé ici"} />
        </label>
        <label>Longueur maximale d'une réponse (jetons)
          <input type="number" min={200} max={32000} step={100} value={form.maxTokens} onChange={(event) => setForm({ ...form, maxTokens: Math.min(32000, Math.max(200, Number(event.target.value) || 200)) })} />
        </label>
        {status ? <p className={status.tone === "ok" ? "leo-success" : "leo-alert"} role="status">{status.text}</p> : null}
        <button type="submit" className="leo-button leo-wide" disabled={!current || working}>Enregistrer</button>
        <button type="button" className="leo-button leo-wide leo-quiet" disabled={!current || working} onClick={(event) => void save(event, true)}>Enregistrer et tester</button>
        <button type="button" className="leo-link" onClick={onAdvanced}>Réglages avancés (voix, sauvegardes, coûts — en anglais)</button>
        <p className="leo-hint">Basé sur le projet libre Star Companion, sous licence AGPL-3.0-or-later. Le code source modifié doit rester disponible aux utilisateurs.</p>
      </form>
    </div>
  );
}
