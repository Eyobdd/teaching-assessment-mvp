"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PERSONAS } from "@/content/power-rule";
import { SCORECARD_STORAGE_KEY } from "@/lib/client/storage";
import type { PersonaId } from "@/lib/domain/types";
import { useLiveSession } from "@/lib/live/useLiveSession";
import { ConversationPanel } from "./ConversationPanel";
import { SamPresence } from "./SamPresence";
import { SessionSidebar } from "./SessionSidebar";
import { VoiceControlBar } from "./VoiceControlBar";
import { LessonWorkspace } from "./Worksheet";

const ACTIVITY_COPY = {
  ready: {
    label: "Ready",
    dot: "bg-white/25",
  },
  connecting: {
    label: "Connecting",
    dot: "animate-pulse bg-signal",
  },
  listening: {
    label: "Listening",
    dot: "bg-signal",
  },
  thinking: {
    label: "Thinking",
    dot: "animate-pulse bg-signal/70",
  },
  speaking: {
    label: "Speaking",
    dot: "animate-pulse bg-signal",
  },
  ended: {
    label: "Ended",
    dot: "bg-white/25",
  },
  error: {
    label: "Unavailable",
    dot: "bg-destructive",
  },
} as const;

function asPersonaId(value: string | null): PersonaId {
  return value === "quick" || value === "struggling" ? value : "average";
}

export function SessionShell() {
  const params = useSearchParams();
  const persona = asPersonaId(params.get("persona"));
  const studentLabel = PERSONAS[persona].displayName;

  const router = useRouter();
  const live = useLiveSession(persona);
  const [assessing, setAssessing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const keepTranscriptPinnedRef = useRef(true);
  const activity = ACTIVITY_COPY[live.activity];
  const connected =
    live.activity === "listening" ||
    live.activity === "thinking" ||
    live.activity === "speaking";
  const sessionStarted =
    connected ||
    live.activity === "connecting" ||
    live.transcript.length > 0;
  const sessionFinished =
    live.activity === "ended" && live.transcript.length > 0;
  const endLabel = assessing
    ? "Scoring…"
    : live.sessionState.phase === "wrap_up"
      ? "End session & view feedback"
      : sessionFinished
        ? "Get score"
      : sessionStarted
        ? "End session"
        : "Leave session";

  async function endSession() {
    live.stop();
    if (!sessionStarted) {
      router.push("/");
      return;
    }
    setAssessing(true);
    try {
      const res = await fetch("/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: live.transcript,
          session: live.sessionState,
        }),
      });
      const body = await res.json();
      sessionStorage.setItem(
        SCORECARD_STORAGE_KEY,
        JSON.stringify(res.ok ? { assessment: body } : { error: body.error }),
      );
    } catch (e) {
      sessionStorage.setItem(
        SCORECARD_STORAGE_KEY,
        JSON.stringify({ error: e instanceof Error ? e.message : String(e) }),
      );
    }
    router.push("/scorecard");
  }

  useLayoutEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript || !keepTranscriptPinnedRef.current) return;
    transcript.scrollTop = transcript.scrollHeight;
  }, [live.transcript]);

  function updateTranscriptPin() {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    const distanceFromBottom =
      transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight;
    keepTranscriptPinnedRef.current = distanceFromBottom < 80;
  }

  return (
    <main className="relative flex min-h-dvh overflow-x-hidden bg-canvas text-foreground lg:h-dvh lg:overflow-hidden">
      <SessionSidebar
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        session={live.sessionState}
        studentLabel={studentLabel}
        onRestart={live.restart}
        restartDisabled={live.activity === "connecting"}
        onEnd={endSession}
        endDisabled={assessing}
        endLabel={endLabel}
        leaveOnly={!sessionStarted}
      />

      <div className="relative flex min-w-0 flex-1 flex-col px-4 pb-8 pt-16 lg:min-h-0 lg:px-5 lg:pt-5">
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5">
          <section className="relative min-h-[68dvh] min-w-0 overflow-hidden bg-paper text-paper-ink lg:min-h-0">
            <LessonWorkspace
              session={live.sessionState}
              onContinue={live.continueToWorksheet}
              onAdvanceProblem={live.advanceToNextProblem}
              connected={connected}
            />
          </section>

          <div className="grid min-h-[620px] min-w-0 grid-rows-[8rem_minmax(0,1fr)] gap-4 lg:min-h-0 lg:gap-5">
            <SamPresence
              speaking={live.studentSpeaking}
              activityLabel={activity.label}
              activityDotClass={activity.dot}
              personaLabel={studentLabel}
            />
            <ConversationPanel
              transcript={live.transcript}
              connected={connected}
              error={live.error}
              viewportRef={transcriptRef}
              onViewportScroll={updateTranscriptPin}
            />
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-4 lg:absolute lg:bottom-1 lg:left-0 lg:right-[340px] lg:px-0">
          <VoiceControlBar
            activity={live.activity}
            activityLabel={activity.label}
            connected={connected}
            muted={live.muted}
            micLevel={live.micLevel}
            assessing={assessing}
            wrapUp={live.sessionState.phase === "wrap_up"}
            sessionStarted={sessionStarted}
            sessionFinished={sessionFinished}
            endLabel={endLabel}
            onStart={live.start}
            onToggleMute={live.toggleMute}
            onEnd={endSession}
          />
        </div>
      </div>
    </main>
  );
}
