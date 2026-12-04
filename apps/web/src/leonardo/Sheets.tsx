/** Les trois volets ouverts au-dessus de la conversation : sujets, carnet, conversations. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { ChatDTO } from "../types";
import { Icon } from "./icons";
import { analyseCuriosity, stageOf, type ProgressState } from "./progression";
import { createSession, listSessions, loadQuestions } from "./service";
import { CATEGORIES, THEMES } from "./themes";
import { TREASURES, type TreasureOrigin } from "./treasures";

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onCloseRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []);
  return (
    <section className="leo-sheet" role="dialog" aria-modal="true" aria-label={title}>
      <header>
        <h1>{title}</h1>
        <button ref={closeRef} type="button" className="leo-icon" onClick={onClose} aria-label="Fermer"><Icon name="close" /></button>
      </header>
      <div className="leo-sheet-body">{children}</div>
    </section>
  );
}

function useDiscoveries(characterId: string) {
  const [data, setData] = useState<{ state: ProgressState; sessions: ChatDTO[] } | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const sessions = await listSessions(characterId);
      const state = analyseCuriosity(await loadQuestions(sessions));
      if (alive) setData({ state, sessions });
    })().catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, [characterId]);
  return { data, error };
}

export function TopicsSheet({ characterId, onClose, onPick }: { characterId: string; onClose: () => void; onPick: (question: string) => void }) {
  const { data } = useDiscoveries(characterId);
  return (
    <Sheet title="Les quatre portes" onClose={onClose}>
      <p className="leo-hint">Ce ne sont que des entrées. Tu peux lui demander n'importe quoi, directement.</p>
      {CATEGORIES.map((category) => {
        const themes = THEMES.filter((theme) => theme.category === category.id);
        const explored = themes.filter((theme) => data?.state.themes[theme.id]);
        return (
          <section key={category.id} className={`leo-card leo-cat-${category.id}`}>
            <h2>{category.label}</h2>
            <p className="leo-motto">{category.motto}</p>
            {category.id === "secretes" ? (
              <>
                {explored.length ? <ul className="leo-tags">{explored.map((theme) => <li key={theme.id}>{theme.label}</li>)}</ul> : null}
                <p className="leo-sealed">{explored.length ? "D'autres portes restent closes." : "Aucune clé ne pend ici. Interroge, suppose, relie : ce qui est caché viendra de la conversation."}</p>
              </>
            ) : (
              <div className="leo-openers">
                {themes.map((theme) => (
                  <button type="button" key={theme.id} onClick={() => onPick(theme.opener ?? "")}>
                    <strong>{theme.label}{data?.state.themes[theme.id] ? <em> · exploré</em> : null}</strong>
                    <span>{theme.opener}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </Sheet>
  );
}

const ORIGINS: Record<TreasureOrigin, string> = {
  histoire: "Attesté par l'histoire",
  fiction: "Fable du jeu",
  mixte: "Histoire prolongée par une fable"
};

const depthWord = (value: number) => (value >= 8 ? "creusé" : value >= 3 ? "exploré" : "effleuré");

export function NotebookSheet({ characterId, onClose, onOpenSession }: { characterId: string; onClose: () => void; onOpenSession: (chatId: string) => void }) {
  const { data, error } = useDiscoveries(characterId);
  const state = data?.state;
  const found = TREASURES.filter((treasure) => state?.discoveries.some((item) => item.treasureId === treasure.id));
  const sealed = TREASURES.filter((treasure) => !found.includes(treasure));
  return (
    <Sheet title="Carnet de découvertes" onClose={onClose}>
      {error ? <p className="leo-alert" role="alert">Le carnet ne s'ouvre pas pour l'instant.</p> : null}
      {!state && !error ? <p className="leo-hint">On tourne les pages…</p> : null}
      {state ? (
        <>
          <p className="leo-stage">{stageOf(state).label}</p>
          <h2 className="leo-heading">Trésors et secrets</h2>
          {found.length === 0 ? <p className="leo-hint">Les pages sont encore blanches. Ta curiosité les remplira.</p> : null}
          {found.map((treasure) => {
            const discovery = state.discoveries.find((item) => item.treasureId === treasure.id)!;
            return (
              <article key={treasure.id} className="leo-card">
                <h3><Icon name={treasure.kind === "secret" ? "key" : "star"} /> {treasure.title}</h3>
                <p className="leo-page">{treasure.page}</p>
                <p className="leo-origin">{ORIGINS[treasure.origin]} · {new Date(discovery.at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
              </article>
            );
          })}
          {sealed.slice(0, 4).map((treasure) => (
            <article key={treasure.id} className="leo-card leo-locked">
              <h3>À découvrir</h3>
              <p>{treasure.riddle}</p>
            </article>
          ))}
          {sealed.length > 4 ? <p className="leo-hint">Et {sealed.length - 4} autres secrets à découvrir en posant tes questions.</p> : null}
          <h2 className="leo-heading">Sujets explorés</h2>
          {Object.keys(state.themes).length === 0 ? <p className="leo-hint">Aucun pour le moment.</p> : null}
          <div className="leo-openers">
            {THEMES.filter((theme) => state.themes[theme.id]).map((theme) => (
              <button type="button" key={theme.id} onClick={() => onOpenSession(state.themes[theme.id].lastChatId)}>
                <strong>{theme.label}</strong>
                <span>{depthWord(state.themes[theme.id].score)} · reprendre la conversation</span>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </Sheet>
  );
}

export function HistorySheet({ characterId, currentChatId, onClose, onOpenSession, onCurrentRemoved }: {
  characterId: string;
  currentChatId: string;
  onClose: () => void;
  onOpenSession: (chatId: string) => void;
  onCurrentRemoved: (nextChatId: string) => void;
}) {
  const [sessions, setSessions] = useState<ChatDTO[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listSessions(characterId).then(setSessions).catch(() => setError("Impossible de lire les conversations."));
  }, [characterId]);

  const run = async (action: () => Promise<void>) => {
    if (working) return;
    setWorking(true);
    setError(null);
    try { await action(); }
    catch { setError("L'opération a échoué. Réessaie."); }
    finally { setWorking(false); }
  };

  return (
    <Sheet title="Conversations" onClose={onClose}>
      <button type="button" className="leo-button leo-wide" disabled={working} onClick={() => void run(async () => onOpenSession((await createSession(characterId)).id))}>
        Nouvelle séance
      </button>
      {error ? <p className="leo-alert" role="alert">{error}</p> : null}
      {sessions?.map((chat) => (
        <article key={chat.id} className={`leo-card leo-session${chat.id === currentChatId ? " is-current" : ""}`}>
          <button type="button" className="leo-session-open" onClick={() => onOpenSession(chat.id)}>
            <strong>{chat.title}</strong>
            <span>{chat.lastMessagePreview?.content}</span>
            <small>{new Date(chat.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}{chat.id === currentChatId ? " · en cours" : ""}</small>
          </button>
          {confirming === chat.id ? (
            <div className="leo-confirm">
              <p>Mettre à la corbeille ? Ses découvertes quitteront le carnet.</p>
              <button type="button" className="leo-button" disabled={working} onClick={() => void run(async () => {
                await api.chats.remove(chat.id);
                const rest = await listSessions(characterId);
                setSessions(rest);
                setConfirming(null);
                if (chat.id === currentChatId) onCurrentRemoved(rest[0]?.id ?? (await createSession(characterId)).id);
              })}>Oui, retirer</button>
              <button type="button" className="leo-button leo-quiet" onClick={() => setConfirming(null)}>Garder</button>
            </div>
          ) : (
            <button type="button" className="leo-link" onClick={() => setConfirming(chat.id)}>Retirer</button>
          )}
        </article>
      ))}
    </Sheet>
  );
}
