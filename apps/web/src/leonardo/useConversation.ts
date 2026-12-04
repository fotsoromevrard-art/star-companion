import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useWebSocket } from "../lib/useWebSocket";
import { generateId } from "../lib/uuid";
import type { MessageDTO } from "../types";
import { fallbackAnswer, matchAnswer, refreshLibrary } from "./library";
import { describeError, hasVoice, loadMessages, prepareTurn } from "./service";
import type { Treasure } from "./treasures";

export type Failure = { message: string; retryMessageId: string | null; needsSettings?: boolean };

const upsert = (list: MessageDTO[], message: MessageDTO) =>
  list.some((item) => item.id === message.id)
    ? list.map((item) => (item.id === message.id ? message : item))
    : [...list, message];

export function useConversation(characterId: string, chatId: string) {
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [streaming, setStreaming] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [found, setFound] = useState<Treasure[]>([]);
  const requestRef = useRef<string | null>(null);
  const awaitedRef = useRef<Treasure[]>([]);
  const lastQuestionRef = useRef<string | null>(null);
  const lockRef = useRef(false);

  const finish = useCallback(() => {
    requestRef.current = null;
    lockRef.current = false;
    setBusy(false);
    setPending(null);
    setStreaming("");
  }, []);

  const reload = useCallback(async () => {
    const list = await loadMessages(chatId);
    setMessages(list);
    setLoaded(true);
  }, [chatId]);

  const reportLoadError = useCallback(() => {
    setFailure({ message: "Impossible de relire cette conversation. Reviens à l'accueil et réessaie.", retryMessageId: null });
  }, []);

  const { connect, send, isConnected } = useWebSocket({
    onOpen: () => {
      // Après une coupure, la base locale fait foi.
      if (requestRef.current) {
        finish();
        void reload().catch(reportLoadError);
      }
    },
    onMessage: (event) => {
      if (!requestRef.current || (event.requestId && event.requestId !== requestRef.current)) return;
      if (event.type === "user_message") {
        const message = event.message as MessageDTO;
        if (message.role === "user") lastQuestionRef.current = message.id;
        setPending(null);
        setMessages((list) => upsert(list, message));
      } else if (event.type === "token") {
        setStreaming((text) => text + String(event.content ?? ""));
      } else if (event.type === "assistant_message") {
        setStreaming("");
        setMessages((list) => upsert(list, event.message as MessageDTO));
      } else if (event.type === "generation_done" || event.type === "generation_stopped") {
        const treasures = awaitedRef.current;
        awaitedRef.current = [];
        finish();
        if (treasures.length) setFound(treasures);
        // Un « resend » retire les anciens messages : on relit pour rester fidèle.
        void reload().catch(reportLoadError);
      } else if (event.type === "error") {
        const modelError = event.modelError as { code?: string } | undefined;
        setFailure({ message: describeError(modelError?.code, event.error), retryMessageId: lastQuestionRef.current });
        finish();
        void reload().catch(reportLoadError);
      }
    },
    reconnectInterval: 1500,
    maxReconnectAttempts: 40
  });

  useEffect(() => {
    connect();
    void refreshLibrary();
    void reload().catch(reportLoadError);
  }, [connect, reload, reportLoadError]);

  /** Renvoie vrai si la question est partie (le champ peut alors être vidé). */
  const ask = useCallback(async (content: string) => {
    const text = content.trim();
    if (!text || lockRef.current) return false;
    lockRef.current = true;
    setBusy(true);
    setFailure(null);
    setFound([]);
    try {
      const voice = hasVoice(await api.settings.get());
      const scripted = matchAnswer(text);
      // Une réponse prête est donnée tout de suite. Une longue question nuancée va plutôt à l'IA, si elle est configurée.
      if ((scripted && !(voice && text.length > 90)) || !voice) {
        const treasures = await prepareTurn(characterId, chatId, text);
        const asked = await api.messages.create({ chatId, role: "user", content: text });
        const answered = await api.messages.create({ chatId, role: "assistant", characterId, content: scripted?.answer ?? fallbackAnswer() });
        setMessages((list) => upsert(upsert(list, asked), answered));
        finish();
        if (treasures.length) setFound(treasures);
        void reload().catch(reportLoadError);
        return true;
      }
      const treasures = await prepareTurn(characterId, chatId, text);
      const requestId = generateId();
      requestRef.current = requestId;
      lastQuestionRef.current = null;
      awaitedRef.current = treasures;
      if (!send({ type: "generate", requestId, chatId, content: text })) {
        connect();
        setFailure({ message: "L'atelier n'est pas encore prêt. Réessaie dans un instant.", retryMessageId: null });
        finish();
        return false;
      }
      setPending(text);
      return true;
    } catch (error) {
      setFailure({ message: describeError(null, error instanceof Error ? error.message : null), retryMessageId: null });
      finish();
      return false;
    }
  }, [characterId, chatId, connect, finish, reload, reportLoadError, send]);

  /** Redemande une réponse à une question restée sans suite. */
  const retry = useCallback((messageId: string) => {
    if (lockRef.current) return;
    const requestId = generateId();
    requestRef.current = requestId;
    lastQuestionRef.current = messageId;
    lockRef.current = true;
    setBusy(true);
    setFailure(null);
    if (!send({ type: "resend", requestId, messageId })) {
      connect();
      setFailure({ message: "L'atelier n'est pas encore prêt. Réessaie dans un instant.", retryMessageId: messageId });
      finish();
    }
  }, [connect, finish, send]);

  const stop = useCallback(() => {
    if (requestRef.current) send({ type: "stop", requestId: requestRef.current });
  }, [send]);

  return { messages, loaded, pending, streaming, busy, failure, found, isConnected, ask, retry, stop, dismissFound: () => setFound([]) };
}
