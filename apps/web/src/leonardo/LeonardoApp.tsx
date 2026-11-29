import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useMobileViewport } from "../lib/useMobileViewport";
import { AtelierScreen } from "./AtelierScreen";
import { Icon } from "./icons";
import { Scene } from "./Scene";
import { HistorySheet, NotebookSheet, TopicsSheet } from "./Sheets";
import { SettingsScreen } from "./SettingsScreen";
import { ensureLeonardo, resumeSession } from "./service";

const AdvancedSettings = lazy(() => import("./AdvancedSettings"));

type Route = {
  screen: "home" | "atelier" | "settings" | "advanced";
  sheet?: "topics" | "notebook" | "history";
  chatId?: string;
};

const HOME: Route = { screen: "home" };
const BOOT_ATTEMPTS = 40;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function LeonardoApp() {
  useMobileViewport();
  const [route, setRoute] = useState<Route>(HOME);
  const [characterId, setCharacterId] = useState<string | null>(null);
  const [boot, setBoot] = useState<"loading" | "ready" | "locked" | "failed">("loading");
  const [draft, setDraft] = useState("");
  const [entering, setEntering] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const bootRun = useRef(0);

  /** Le moteur embarqué met quelques secondes à démarrer : on patiente. */
  const start = useCallback(async () => {
    const run = ++bootRun.current;
    setBoot("loading");
    for (let attempt = 0; attempt < BOOT_ATTEMPTS; attempt += 1) {
      try {
        const { locked } = await api.privacy.status();
        if (run !== bootRun.current) return;
        if (locked) { setBoot("locked"); return; }
        const leonardo = await ensureLeonardo();
        if (run !== bootRun.current) return;
        setCharacterId(leonardo.id);
        setBoot("ready");
        return;
      } catch {
        await wait(1500);
        if (run !== bootRun.current) return;
      }
    }
    setBoot("failed");
  }, []);

  useEffect(() => { void start(); }, [start]);

  useEffect(() => {
    const lock = () => setBoot("locked");
    window.addEventListener("star-companion:privacy-locked", lock);
    return () => window.removeEventListener("star-companion:privacy-locked", lock);
  }, []);

  // Le bouton « retour » d'Android suit l'historique.
  useEffect(() => {
    window.history.replaceState(HOME, "");
    const onPop = (event: PopStateEvent) => setRoute((event.state as Route | null) ?? HOME);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((next: Route) => {
    window.history.pushState(next, "");
    setRoute(next);
  }, []);
  const swap = useCallback((next: Route) => {
    window.history.replaceState(next, "");
    setRoute(next);
  }, []);
  const back = useCallback(() => window.history.back(), []);

  const enter = async () => {
    if (!characterId || entering) return;
    setEntering(true);
    setNotice(null);
    try {
      const session = await resumeSession(characterId);
      go({ screen: "atelier", chatId: session.id });
    } catch {
      setNotice("La porte résiste. Réessaie dans un instant.");
    } finally {
      setEntering(false);
    }
  };

  /** Ferme la fiche ouverte sur l'atelier, puis agit : l'ancienne séance ne reste pas dans l'historique. */
  const closeSheetThen = (then: () => void) => {
    if (route.screen !== "atelier" || !route.sheet) { then(); return; }
    window.addEventListener("popstate", then, { once: true });
    window.history.back();
  };

  const openSession = (chatId: string) => {
    setDraft("");
    closeSheetThen(() => swap({ screen: "atelier", chatId }));
  };

  const replaceRemovedSession = (chatId: string) =>
    closeSheetThen(() => {
      swap({ screen: "atelier", chatId });
      go({ screen: "atelier", chatId, sheet: "history" });
    });

  if (boot === "locked") return <LockScreen onUnlocked={() => void start()} />;

  return (
    <main className="leo">
      {route.screen === "home" ? (
        <div className="leo-home">
          <div className="leo-title">
            <h1>Léonard de Vinci</h1>
            <p>Secrets de la Création</p>
          </div>
          <Scene large />
          <div className="leo-menu">
            {boot === "loading" ? <p className="leo-hint" role="status">Léonard allume ses chandelles…</p> : null}
            {boot === "failed" ? (
              <div className="leo-alert" role="alert">
                <p>L'atelier ne répond pas.</p>
                <button type="button" className="leo-button" onClick={() => void start()}>Réessayer</button>
              </div>
            ) : null}
            {notice ? <p className="leo-alert" role="alert">{notice}</p> : null}
            <button type="button" className="leo-button leo-primary" disabled={boot !== "ready" || entering} onClick={() => void enter()}>
              Entrer dans l'atelier
            </button>
            <button type="button" className="leo-button" disabled={boot !== "ready"} onClick={() => go({ screen: "home", sheet: "notebook" })}>
              <Icon name="book" /> Carnet de découvertes
            </button>
            <button type="button" className="leo-button leo-quiet" disabled={boot !== "ready"} onClick={() => go({ screen: "settings" })}>
              <Icon name="gear" /> Réglages
            </button>
          </div>
        </div>
      ) : null}

      {route.screen === "atelier" && route.chatId && characterId ? (
        <AtelierScreen
          key={route.chatId}
          characterId={characterId}
          chatId={route.chatId}
          draft={draft}
          onDraft={setDraft}
          onHome={back}
          onTopics={() => go({ ...route, sheet: "topics" })}
          onNotebook={() => go({ ...route, sheet: "notebook" })}
          onHistory={() => go({ ...route, sheet: "history" })}
          onSettings={() => go({ screen: "settings" })}
        />
      ) : null}

      {route.screen === "settings" ? <SettingsScreen onBack={back} onAdvanced={() => go({ screen: "advanced" })} /> : null}
      {route.screen === "advanced" ? (
        <Suspense fallback={<p className="leo-hint">Ouverture…</p>}>
          <AdvancedSettings onBack={back} />
        </Suspense>
      ) : null}

      {characterId && route.sheet === "topics" ? (
        <TopicsSheet characterId={characterId} onClose={back} onPick={(question) => { setDraft(question); back(); }} />
      ) : null}
      {characterId && route.sheet === "notebook" ? (
        <NotebookSheet characterId={characterId} onClose={back} onOpenSession={openSession} />
      ) : null}
      {characterId && route.sheet === "history" && route.chatId ? (
        <HistorySheet
          characterId={characterId}
          currentChatId={route.chatId}
          onClose={back}
          onOpenSession={openSession}
          onCurrentRemoved={replaceRemovedSession}
        />
      ) : null}
    </main>
  );
}

function LockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  return (
    <main className="leo">
      <form className="leo-form leo-lock" onSubmit={(event) => {
        event.preventDefault();
        void api.privacy.unlock(code).then(onUnlocked).catch(() => setError(true));
      }}>
        <h1>L'atelier est fermé à clé</h1>
        <label>Code
          <input type="password" autoFocus minLength={4} maxLength={128} value={code} onChange={(event) => setCode(event.target.value)} />
        </label>
        {error ? <p className="leo-alert" role="alert">Code incorrect.</p> : null}
        <button type="submit" className="leo-button leo-wide">Ouvrir</button>
      </form>
    </main>
  );
}
