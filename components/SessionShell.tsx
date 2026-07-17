"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PERSONAS } from "@/content";
import { SCORECARD_STORAGE_KEY } from "@/lib/client/storage";
import {
  conceptualProgress,
  questionProgress,
} from "@/lib/domain/progress";
import type { PersonaId } from "@/lib/domain/types";
import { useLiveSession } from "@/lib/live/useLiveSession";
import { CanvasScrollbar } from "./CanvasScrollbar";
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
  const lessonScrollRef = useRef<HTMLDivElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const keepTranscriptPinnedRef = useRef(true);
  const activity = ACTIVITY_COPY[live.activity];
  const worksheetProgress = questionProgress(live.sessionState);
  const understandingProgress = conceptualProgress(live.sessionState);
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
  const canvasContentKey = [
    live.sessionState.phase,
    live.sessionState.currentProblemIndex,
    live.sessionState.attempts.length,
    live.sessionState.confusions.length,
    live.sessionState.goalProfile
      .map((goal) => `${goal.interaction}:${goal.confidence}`)
      .join(","),
  ].join(":");
  const practiceComplete = live.sessionState.phase === "wrap_up";
  const canGetFeedback = practiceComplete;
  const endLabel = assessing
    ? "Scoring…"
    : canGetFeedback
      ? "View feedback"
      : "Leave";

  async function endSession() {
    // Mid-lesson exits leave without scoring; feedback requires wrap-up.
    if (!canGetFeedback) {
      live.stop();
      router.push("/");
      return;
    }

    live.stop();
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
      const body = (await res.json().catch(() => ({
        error: "Assessment response was not valid JSON",
      }))) as { error?: string };
      sessionStorage.setItem(
        SCORECARD_STORAGE_KEY,
        JSON.stringify(
          res.ok ? { assessment: body } : { error: body.error ?? "Assessment failed" },
        ),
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
    <main className="session-shell-background relative flex min-h-dvh overflow-x-hidden text-foreground lg:h-dvh lg:overflow-hidden">
      <SessionSidebar
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        session={live.sessionState}
        studentLabel={studentLabel}
      />

      <div className="liquid-glass-workspace relative flex min-w-0 flex-1 flex-col gap-6 p-6 pt-16 backdrop-blur-3xl backdrop-saturate-150 lg:min-h-0 lg:flex-row lg:px-12 lg:py-[72px]">
        <CanvasScrollbar
          viewportRef={lessonScrollRef}
          contentKey={canvasContentKey}
        />

        <section className="relative min-h-[60dvh] min-w-0 flex-1 overflow-hidden rounded-2xl bg-paper text-paper-ink lg:min-h-0">
          <LessonWorkspace
            session={live.sessionState}
            onContinue={live.continueToWorksheet}
            onAdvanceProblem={live.advanceToNextProblem}
            connected={connected}
            viewportRef={lessonScrollRef}
          />
        </section>

        <aside className="flex min-h-[34rem] w-full shrink-0 flex-col gap-6 overflow-hidden lg:h-full lg:min-h-0 lg:w-[320px]">
          <SamPresence
            speaking={live.studentSpeaking}
            activityLabel={activity.label}
            activityDotClass={activity.dot}
            personaLabel={studentLabel}
            questionProgress={worksheetProgress}
            conceptualProgress={understandingProgress}
          />

          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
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
                connected={connected}
                muted={live.muted}
                assessing={assessing}
                sessionStarted={sessionStarted}
                sessionFinished={sessionFinished}
                canGetFeedback={canGetFeedback}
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
