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
      ? "View feedback"
      : sessionFinished
        ? "Get score"
        : sessionStarted
          ? "End call"
          : "Leave";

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
      />

      <div className="relative flex min-w-0 flex-1 flex-col gap-4 p-4 pt-14 lg:min-h-0 lg:flex-row lg:gap-4 lg:p-4">
        <section className="relative min-h-[60dvh] min-w-0 flex-1 overflow-hidden rounded-2xl bg-paper text-paper-ink lg:min-h-0">
          <LessonWorkspace
            session={live.sessionState}
            onContinue={live.continueToWorksheet}
            onAdvanceProblem={live.advanceToNextProblem}
            connected={connected}
          />
        </section>

        <aside className="flex min-h-[34rem] w-full shrink-0 flex-col gap-4 overflow-hidden lg:h-full lg:min-h-0 lg:w-[320px]">
          <SamPresence
            speaking={live.studentSpeaking}
            activityLabel={activity.label}
            activityDotClass={activity.dot}
            personaLabel={studentLabel}
          />

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
            <ConversationPanel
              transcript={live.transcript}
              connected={connected}
              error={live.error}
              viewportRef={transcriptRef}
              onViewportScroll={updateTranscriptPin}
            />

            <div className="shrink-0 pb-[env(safe-area-inset-bottom)]">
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
        </aside>
      </div>
    </main>
  );
}
