/** Dictée vocale : réutilise la transcription audio du moteur existant. */
import { useEffect, useRef, useState } from "react";
import { api, ApiRequestError } from "../lib/api";

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export function useVoice(onText: (text: string) => void, onError: (message: string) => void) {
  const [state, setState] = useState<"idle" | "recording" | "writing">("idle");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mountedRef = useRef(true);
  const supported = typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    };
  }, []);

  const toggle = async () => {
    if (state === "recording") {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (!mountedRef.current) return;
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        if (!blob.size) { setState("idle"); return; }
        setState("writing");
        try {
          const result = await api.media.transcribe({
            audioBase64: await toBase64(blob), mimeType: blob.type || "audio/webm", filename: "question.webm"
          });
          if (mountedRef.current && result.text.trim()) onText(result.text.trim());
        } catch (error) {
          const detail = error instanceof ApiRequestError ? ` (${error.message})` : "";
          onError(`La voix n'a pas pu être transcrite. Choisis un modèle de transcription dans les réglages avancés${detail}.`);
        } finally {
          if (mountedRef.current) setState("idle");
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setState("recording");
    } catch {
      onError("Le microphone n'est pas accessible. Autorise-le dans les réglages du téléphone.");
      setState("idle");
    }
  };

  return { supported, state, toggle };
}
