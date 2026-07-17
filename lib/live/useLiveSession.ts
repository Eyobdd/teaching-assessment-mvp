"use client";

import {
  GoogleGenAI,
  Modality,
  type LiveServerMessage,
  type Session,
} from "@google/genai";
import { useCallback, useEffect, useRef, useState } from "react";
import { POWER_RULE } from "@/content/power-rule";
import { applyToolCall, createSession } from "@/lib/domain/session";
import type { PersonaId, SessionState } from "@/lib/domain/types";
import { startMicCapture, PcmPlayer, type MicCapture } from "./audio";
import { buildStudentSystemPrompt } from "./prompt";
import { parseToolCall, STUDENT_TOOLS } from "./tools";

export type LiveStatus = "idle" | "connecting" | "live" | "ended" | "error";

export interface TranscriptEntry {
  role: "teacher" | "student";
  text: string;
}

export function useLiveSession(persona: PersonaId) {
  const [status, setStatus] = useState<LiveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [studentSpeaking, setStudentSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);

  const sessionRef = useRef<Session | null>(null);
  const micRef = useRef<MicCapture | null>(null);
  const playerRef = useRef<PcmPlayer | null>(null);

  const [sessionState, setSessionState] = useState<SessionState>(() =>
    createSession(persona),
  );
  const stateRef = useRef<SessionState>(sessionState);

  const appendTranscript = useCallback(
    (role: TranscriptEntry["role"], text: string) => {
      if (!text) return;
      setTranscript((prev) => {
        const last = prev.at(-1);
        if (last?.role === role) {
          return [...prev.slice(0, -1), { role, text: last.text + text }];
        }
        return [...prev, { role, text }];
      });
    },
    [],
  );

  const stop = useCallback(() => {
    micRef.current?.stop();
    micRef.current = null;
    playerRef.current?.close();
    playerRef.current = null;
    sessionRef.current?.close();
    sessionRef.current = null;
    setStudentSpeaking(false);
    setStatus((s) => (s === "error" ? s : "ended"));
  }, []);

  useEffect(() => stop, [stop]);

  const handleToolCalls = useCallback((message: LiveServerMessage) => {
    const calls = message.toolCall?.functionCalls ?? [];
    if (calls.length === 0) return;

    const responses = calls.map((fc) => {
      const call = parseToolCall(fc.name, fc.args);
      if (!call) {
        return {
          id: fc.id,
          name: fc.name,
          response: { status: "rejected", detail: "unknown tool or bad arguments" },
        };
      }
      const before = stateRef.current;
      const after = applyToolCall(before, call);
      stateRef.current = after;
      setSessionState(after);

      const lastEvent = after.events.at(-1);
      const currentProblem = after.content.problems[after.currentProblemIndex];
      return {
        id: fc.id,
        name: fc.name,
        response: {
          status: lastEvent?.kind === "rejected" ? "rejected" : "ok",
          detail: lastEvent?.detail ?? "",
          phase: after.phase,
          currentProblem: currentProblem
            ? `${currentProblem.id}: ${currentProblem.prompt}`
            : "worksheet complete",
        },
      };
    });

    sessionRef.current?.sendToolResponse({ functionResponses: responses });
  }, []);

  const handleMessage = useCallback(
    (message: LiveServerMessage) => {
      handleToolCalls(message);
      const content = message.serverContent;
      if (content?.interrupted) {
        playerRef.current?.flush();
        return;
      }
      if (content?.inputTranscription?.text) {
        appendTranscript("teacher", content.inputTranscription.text);
      }
      if (content?.outputTranscription?.text) {
        appendTranscript("student", content.outputTranscription.text);
      }
      for (const part of content?.modelTurn?.parts ?? []) {
        if (part.inlineData?.data) {
          playerRef.current?.enqueue(part.inlineData.data);
        }
      }
    },
    [appendTranscript, handleToolCalls],
  );

  const start = useCallback(async () => {
    setStatus("connecting");
    setError(null);
    stateRef.current = createSession(persona);
    setSessionState(stateRef.current);
    setTranscript([]);
    try {
      const res = await fetch("/api/live-token", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not create session token");

      const ai = new GoogleGenAI({
        apiKey: body.token,
        httpOptions: { apiVersion: "v1alpha" },
      });
      playerRef.current = new PcmPlayer(setStudentSpeaking);

      const session = await ai.live.connect({
        model: body.model,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: buildStudentSystemPrompt(persona, POWER_RULE),
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: STUDENT_TOOLS }],
        },
        callbacks: {
          onmessage: handleMessage,
          onerror: (e: ErrorEvent) => {
            setError(e.message);
            setStatus("error");
          },
          onclose: () => setStatus((s) => (s === "live" ? "ended" : s)),
        },
      });
      sessionRef.current = session;

      micRef.current = await startMicCapture((data) => {
        sessionRef.current?.sendRealtimeInput({
          audio: { data, mimeType: "audio/pcm;rate=16000" },
        });
      });
      setStatus("live");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("error");
      stop();
    }
  }, [persona, handleMessage, stop]);

  const sendFrame = useCallback((base64Jpeg: string) => {
    sessionRef.current?.sendRealtimeInput({
      video: { data: base64Jpeg, mimeType: "image/jpeg" },
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      micRef.current?.setMuted(!m);
      return !m;
    });
  }, []);

  return {
    status,
    error,
    transcript,
    studentSpeaking,
    muted,
    sessionState,
    start,
    stop,
    toggleMute,
    sendFrame,
  };
}
