"use client";

import {
  GoogleGenAI,
  Modality,
  type LiveServerMessage,
  type Session,
} from "@google/genai";
import { useCallback, useEffect, useRef, useState } from "react";
import { POWER_RULE } from "@/content/power-rule";
import {
  advanceProblem,
  applyToolCall,
  createSession,
  openWorksheet,
} from "@/lib/domain/session";
import type { PersonaId, SessionState } from "@/lib/domain/types";
import { startMicCapture, PcmPlayer, type MicCapture } from "./audio";
import { buildStudentSystemPrompt } from "./prompt";
import { parseToolCall, STUDENT_TOOLS } from "./tools";

export type LiveActivity =
  | "ready"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "ended"
  | "error";

export interface TranscriptEntry {
  role: "teacher" | "student";
  text: string;
}

export function useLiveSession(persona: PersonaId) {
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [studentSpeaking, setStudentSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [activity, setActivity] = useState<LiveActivity>("ready");
  const [micLevel, setMicLevel] = useState(0);

  const sessionRef = useRef<Session | null>(null);
  const micRef = useRef<MicCapture | null>(null);
  const playerRef = useRef<PcmPlayer | null>(null);
  const connectionIdRef = useRef(0);

  const [sessionState, setSessionState] = useState<SessionState>(() =>
    createSession(persona, 0),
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

  const cleanupMedia = useCallback(() => {
    micRef.current?.stop();
    micRef.current = null;
    playerRef.current?.close();
    playerRef.current = null;
  }, []);

  const cleanup = useCallback(() => {
    cleanupMedia();
    sessionRef.current?.close();
    sessionRef.current = null;
  }, [cleanupMedia]);

  const stop = useCallback(() => {
    connectionIdRef.current += 1;
    cleanup();
    setStudentSpeaking(false);
    setMicLevel(0);
    setActivity((a) => (a === "error" ? a : "ended"));
  }, [cleanup]);

  useEffect(
    () => () => {
      connectionIdRef.current += 1;
      cleanup();
    },
    [cleanup],
  );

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
      const blocking = after.goalProfile
        .filter((entry) => entry.interaction === "surfaced")
        .map((entry) => entry.goalId);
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
          blockingGoals: blocking,
          goalProfile: after.goalProfile.map((entry) => ({
            goalId: entry.goalId,
            interaction: entry.interaction,
            confidence: entry.confidence,
          })),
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
        setActivity("thinking");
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
      if (content?.turnComplete && !playerRef.current?.isPlaying()) {
        setActivity("listening");
      }
    },
    [appendTranscript, handleToolCalls],
  );

  const start = useCallback(async () => {
    const connectionId = connectionIdRef.current + 1;
    connectionIdRef.current = connectionId;
    cleanup();
    setActivity("connecting");
    setError(null);
    stateRef.current = createSession(persona);
    setSessionState(stateRef.current);
    setTranscript([]);
    try {
      const player = new PcmPlayer((speaking) => {
        if (connectionIdRef.current !== connectionId) return;
        setStudentSpeaking(speaking);
        setActivity(speaking ? "speaking" : "listening");
      });
      // This runs before any network await so browser autoplay policy treats
      // the audio context as user-initiated.
      await player.prepare();
      if (connectionIdRef.current !== connectionId) {
        player.close();
        return;
      }
      playerRef.current = player;

      const res = await fetch("/api/live-token", { method: "POST" });
      const body = await res.json();
      if (connectionIdRef.current !== connectionId) {
        player.close();
        return;
      }
      if (!res.ok) throw new Error(body.error ?? "Could not create session token");

      const ai = new GoogleGenAI({
        apiKey: body.token,
        httpOptions: { apiVersion: "v1alpha" },
      });
      const session = await ai.live.connect({
        model: body.model,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: buildStudentSystemPrompt(
            persona,
            POWER_RULE,
            stateRef.current.goalProfile,
          ),
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{ functionDeclarations: STUDENT_TOOLS }],
        },
        callbacks: {
          onmessage: (message) => {
            if (connectionIdRef.current === connectionId) {
              handleMessage(message);
            }
          },
          onerror: (e: ErrorEvent) => {
            if (connectionIdRef.current !== connectionId) return;
            setError(e.message || "Gemini Live connection failed");
            setActivity("error");
            connectionIdRef.current += 1;
            cleanup();
          },
          onclose: () => {
            if (connectionIdRef.current !== connectionId) return;
            cleanupMedia();
            sessionRef.current = null;
            setActivity((a) => (a === "error" ? a : "ended"));
          },
        },
      });
      if (connectionIdRef.current !== connectionId) {
        session.close();
        player.close();
        return;
      }
      sessionRef.current = session;

      let lastLevelUpdate = 0;
      const mic = await startMicCapture(
        (data) => {
          if (connectionIdRef.current !== connectionId) return;
          session.sendRealtimeInput({
            audio: { data, mimeType: "audio/pcm;rate=16000" },
          });
        },
        (level) => {
          if (connectionIdRef.current !== connectionId) return;
          const now = performance.now();
          if (now - lastLevelUpdate > 80) {
            lastLevelUpdate = now;
            const bars = Math.min(5, Math.ceil(level * 5));
            setMicLevel((current) => (current === bars ? current : bars));
          }
        },
      );
      if (connectionIdRef.current !== connectionId) {
        mic.stop();
        session.close();
        player.close();
        return;
      }
      micRef.current = mic;
      setActivity("listening");
      session.sendRealtimeInput({
        text: "The lesson has just started. Greet the teacher as Sam and ask them to explain the big idea of the power rule.",
      });
    } catch (e) {
      if (connectionIdRef.current !== connectionId) return;
      connectionIdRef.current += 1;
      cleanup();
      setError(e instanceof Error ? e.message : String(e));
      setActivity("error");
    }
  }, [persona, handleMessage, cleanup, cleanupMedia]);

  const restart = useCallback(() => {
    void start();
  }, [start]);

  const continueToWorksheet = useCallback(() => {
    const next = openWorksheet(stateRef.current);
    stateRef.current = next;
    setSessionState(next);
    sessionRef.current?.sendRealtimeInput({
      text: "The teacher pressed Continue. The first worksheet problem is now visible. Look at problem 1, think aloud, and ask the teacher how you should begin.",
    });
  }, []);

  const advanceToNextProblem = useCallback(() => {
    const next = advanceProblem(stateRef.current);
    stateRef.current = next;
    setSessionState(next);

    if (next.phase === "wrap_up") {
      sessionRef.current?.sendRealtimeInput({
        text: "The teacher confirmed the final answer and finished practice. Briefly explain what you learned, including the power rule in your own words.",
      });
      return;
    }

    const problem = next.content.problems[next.currentProblemIndex];
    sessionRef.current?.sendRealtimeInput({
      text: `The teacher confirmed your reasoning and moved to ${problem.id}: ${problem.prompt}. Think aloud, then ask the teacher how you should approach it.`,
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      micRef.current?.setMuted(!m);
      return !m;
    });
  }, []);

  return {
    error,
    transcript,
    studentSpeaking,
    muted,
    activity,
    micLevel,
    sessionState,
    start,
    restart,
    stop,
    toggleMute,
    continueToWorksheet,
    advanceToNextProblem,
  };
}
