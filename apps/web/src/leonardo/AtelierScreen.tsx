import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "./icons";
import { RichText } from "./RichText";
import { Scene } from "./Scene";
import type { Treasure } from "./treasures";
import { useConversation } from "./useConversation";
import { useVoice } from "./useVoice";

type Props = {
  characterId: string;
  chatId: string;
  draft: string;
  onDraft: (value: string | ((current: string) => string)) => void;
  onHome: () => void;
  onTopics: () => void;
  onNotebook: () => void;
  onHistory: () => void;
  onSettings: () => void;
};

export function AtelierScreen({ characterId, chatId, draft, onDraft, onHome, onTopics, onNotebook, onHistory, onSettings }: Props) {
  const talk = useConversation(characterId, chatId);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voice = useVoice(
    (text) => onDraft((current) => (current.trim() ? `${current.trim()} ${text}` : text)),
    setVoiceError
  );
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);

  const visible = talk.messages.filter((message) => message.role !== "system");
  const last = visible.at(-1);
  const unanswered = !talk.busy && last?.role === "user" ? last.id : null;
  const retryId = talk.busy ? null : talk.failure?.retryMessageId ?? unanswered;

  useEffect(() => {
    const list = listRef.current;
    if (list && stickRef.current) list.scrollTop = list.scrollHeight;
  }, [talk.messages, talk.streaming, talk.pending, talk.failure, talk.found, talk.busy]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight + 4, 140)}px`;
  }, [draft]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft;
    if (!text.trim() || talk.busy) return;
    stickRef.current = true;
    if (await talk.ask(text)) onDraft((current) => (current === text ? "" : current));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Au clavier physique, Entrée envoie ; sur téléphone, elle va à la ligne.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !window.matchMedia("(pointer: coarse)").matches) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <div className="leo-atelier">
      <header className="leo-top">
        <Scene thinking={talk.busy} />
        <nav className="leo-bar" aria-label="Atelier">
          <button type="button" className="leo-icon" onClick={onHome} aria-label="Accueil"><Icon name="home" /></button>
          <span className="leo-bar-space" />
          <button type="button" className="leo-icon" onClick={onTopics} aria-label="Sujets"><Icon name="doors" /></button>
          <button type="button" className="leo-icon" onClick={onNotebook} aria-label="Carnet de découvertes"><Icon name="book" /></button>
          <button type="button" className="leo-icon" onClick={onHistory} aria-label="Conversations précédentes"><Icon name="clock" /></button>
        </nav>
      </header>

      <div
        className="leo-talk"
        ref={listRef}
        role="log"
        aria-live="polite"
        onScroll={(event) => {
          const list = event.currentTarget;
          stickRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < 90;
        }}
      >
        {!talk.loaded && !talk.failure ? <p className="leo-hint">Léonard rassemble ses feuillets…</p> : null}
        {visible.map((message) => (
          <article key={message.id} className={`leo-msg leo-msg-${message.role}`}>
            {message.role === "assistant" ? <h2>Léonard</h2> : <h2 className="leo-sr">Toi</h2>}
            <RichText text={message.displayContent ?? message.content} />
          </article>
        ))}
        {talk.pending ? <article className="leo-msg leo-msg-user"><h2 className="leo-sr">Toi</h2><RichText text={talk.pending} /></article> : null}
        {talk.streaming ? <article className="leo-msg leo-msg-assistant" aria-busy="true"><h2>Léonard</h2><RichText text={talk.streaming} /></article> : null}
        {talk.busy && !talk.streaming ? <p className="leo-thinking">Léonard réfléchit<span aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p> : null}
        {talk.found.map((treasure: Treasure) => (
          <button type="button" key={treasure.id} className="leo-found" onClick={() => { talk.dismissFound(); onNotebook(); }}>
            <Icon name={treasure.kind === "secret" ? "key" : "star"} />
            <span><small>{treasure.kind === "secret" ? "Un secret s'ouvre" : "Un trésor découvert"}</small><strong>{treasure.title}</strong></span>
          </button>
        ))}
        {talk.failure || voiceError || retryId ? (
          <div className="leo-alert" role="alert">
            <p>{talk.failure?.message ?? voiceError ?? "Cette question attend encore sa réponse."}</p>
            {talk.failure?.needsSettings ? <button type="button" className="leo-button" onClick={onSettings}>Ouvrir les réglages</button> : null}
            {retryId ? <button type="button" className="leo-button" onClick={() => talk.retry(retryId)}>Demander à nouveau</button> : null}
          </div>
        ) : null}
      </div>

      <form className="leo-composer" onSubmit={submit}>
        {voice.supported ? (
          <button
            type="button"
            className={`leo-icon${voice.state === "recording" ? " is-recording" : ""}`}
            disabled={voice.state === "writing"}
            aria-label={voice.state === "recording" ? "Terminer la dictée" : "Dicter ma question"}
            aria-pressed={voice.state === "recording"}
            onClick={() => { setVoiceError(null); void voice.toggle(); }}
          ><Icon name="mic" /></button>
        ) : null}
        <textarea
          ref={inputRef}
          rows={1}
          value={draft}
          maxLength={20000}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={onKeyDown}
          aria-label="Ta question à Léonard"
          placeholder={voice.state === "writing" ? "Transcription…" : "Ta question…"}
        />
        {talk.busy ? (
          <button type="button" className="leo-send" onClick={talk.stop} aria-label="Interrompre la réponse"><Icon name="stop" /></button>
        ) : (
          <button type="submit" className="leo-send" disabled={!draft.trim()} aria-label="Envoyer"><Icon name="send" /></button>
        )}
      </form>
    </div>
  );
}
