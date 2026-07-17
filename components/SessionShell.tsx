"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PERSONAS } from "@/content/power-rule";
import { SCORECARD_STORAGE_KEY } from "@/lib/client/storage";
import type { PersonaId } from "@/lib/domain/types";
import { useLiveSession } from "@/lib/live/useLiveSession";
import { LessonWorkspace } from "./Worksheet";

const ACTIVITY_COPY = {
  ready: {
    label: "Ready when you are",
    detail: "Start the lesson to meet Sam.",
    color: "bg-ink/25",
  },
  connecting: {
    label: "Bringing Sam in…",
    detail: "Connecting voice and microphone.",
    color: "bg-gold animate-pulse",
  },
  listening: {
    label: "Sam is listening",
    detail: "Explain the lesson out loud.",
    color: "bg-ok",
  },
  thinking: {
    label: "Sam is thinking",
    detail: "They are processing your explanation.",
    color: "bg-gold animate-pulse",
  },
  speaking: {
    label: "Sam is speaking",
    detail: "You can interrupt naturally.",
    color: "bg-gold",
  },
  ended: {
    label: "Session ended",
    detail: "Start again whenever you are ready.",
    color: "bg-ink/25",
  },
  error: {
    label: "Sam could not join",
    detail: "Check the message below and retry.",
    color: "bg-alert",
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
  const transcriptRef = useRef<HTMLDivElement>(null);
  const keepTranscriptPinnedRef = useRef(true);
  const activity = ACTIVITY_COPY[live.activity];
  const connected =
    live.activity === "listening" ||
    live.activity === "thinking" ||
    live.activity === "speaking";

  async function endSession() {
    live.stop();
    if (live.transcript.length === 0) {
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
    <main className="flex min-h-dvh flex-1 flex-col bg-[#efede7] text-ink lg:h-dvh lg:overflow-hidden">
      <header className="flex items-center justify-between border-b border-black/10 bg-paper px-5 py-3 sm:px-7">
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-2xl text-ink transition-colors hover:text-gold-deep"
        >
          Chalk
        </Link>
        <div className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink/40 sm:flex">
          <span
            className={
              live.sessionState.phase === "briefing"
                ? "text-ink"
                : "text-ink/35"
            }
          >
            Explain
          </span>
          <span>→</span>
          <span
            className={
              live.sessionState.phase === "worksheet"
                ? "text-ink"
                : "text-ink/35"
            }
          >
            Practice
          </span>
          <span>→</span>
          <span
            className={
              live.sessionState.phase === "wrap_up"
                ? "text-ink"
                : "text-ink/35"
            }
          >
            Reflect
          </span>
        </div>
        <p className="text-sm text-ink/50">
          {live.sessionState.content.title}
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 lg:flex-row lg:gap-5 lg:p-5">
        <section className="flex min-h-[560px] min-w-0 flex-1 flex-col overflow-hidden rounded-[24px] border border-black/10 bg-paper shadow-[0_18px_60px_rgba(27,32,25,0.08)]">
          <div className="flex items-center justify-between border-b border-paper-line px-6 py-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/35">
                Lesson workspace
              </p>
              <h1 className="mt-1 font-[family-name:var(--font-display)] text-xl">
                {live.sessionState.content.title}
              </h1>
            </div>
            <span className="rounded-full border border-paper-line bg-white/50 px-3 py-1.5 text-xs text-ink/45">
              {live.sessionState.content.subject}
            </span>
          </div>
          <div className="relative flex min-h-0 flex-1 flex-col">
            <LessonWorkspace
              session={live.sessionState}
              onContinue={live.continueToWorksheet}
              onAdvanceProblem={live.advanceToNextProblem}
              connected={connected}
            />
          </div>
        </section>

        <aside className="flex min-h-[560px] w-full shrink-0 flex-col overflow-hidden rounded-[24px] bg-board-deep text-chalk shadow-[0_18px_60px_rgba(27,32,25,0.16)] lg:w-[360px]">
          <div className="border-b border-white/10 p-5">
            <div className="flex items-center gap-4">
              <div
                className={`relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gold/15 font-[family-name:var(--font-display)] text-2xl text-gold ${
                  live.studentSpeaking ? "speaking" : ""
                }`}
              >
                S
                <span
                  className={`absolute -bottom-1 -right-1 size-3.5 rounded-full border-2 border-board-deep ${activity.color}`}
                />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-chalk">{studentLabel}</p>
                <p
                  aria-live="polite"
                  className="mt-0.5 text-sm text-chalk-dim"
                >
                  {activity.label}
                </p>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-white/[0.045] px-3.5 py-3 text-sm text-chalk-dim">
              {activity.detail}
            </p>
          </div>

          <div
            ref={transcriptRef}
            onScroll={updateTranscriptPin}
            aria-live="polite"
            className="min-h-56 max-h-80 flex-1 overflow-y-auto overscroll-contain px-5 py-5 lg:max-h-none"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-chalk-dim/60">
              Conversation
            </p>
            {live.transcript.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-white/10 px-4 py-6 text-center">
                <p className="text-sm text-chalk-dim">
                  {connected
                    ? "Sam is joining the conversation…"
                    : "Your conversation with Sam will appear here."}
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {live.transcript.map((entry, index) => (
                  <div key={index}>
                    <p
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        entry.role === "student"
                          ? "text-gold"
                          : "text-chalk-dim/60"
                      }`}
                    >
                      {entry.role === "student" ? "Sam" : "You"}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-chalk/90">
                      {entry.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {live.error && (
            <div className="mx-5 mb-3 rounded-xl border border-alert/35 bg-alert/10 p-3 text-sm text-[#ffb6a3]">
              <p className="font-semibold">Connection problem</p>
              <p className="mt-1 opacity-85">{live.error}</p>
            </div>
          )}

          <div className="border-t border-white/10 p-4">
            {connected && (
              <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/[0.045] px-3 py-2.5">
                <div className="flex h-5 items-end gap-1">
                  {[1, 2, 3, 4, 5].map((bar) => (
                    <span
                      key={bar}
                      className={`w-1 rounded-full transition-colors ${
                        !live.muted && live.micLevel >= bar
                          ? "bg-ok"
                          : "bg-white/15"
                      }`}
                      style={{ height: `${7 + bar * 2}px` }}
                    />
                  ))}
                </div>
                <span className="text-xs text-chalk-dim">
                  {live.muted
                    ? "Microphone muted"
                    : live.micLevel > 0
                      ? "We can hear you"
                      : "Microphone on"}
                </span>
              </div>
            )}

            <div className="flex gap-2">
              {live.activity === "ready" ||
              live.activity === "ended" ||
              live.activity === "error" ? (
                <button
                  type="button"
                  onClick={live.start}
                  className="flex-1 rounded-full bg-gold px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-deep"
                >
                  {live.activity === "error" ? "Try again" : "Start lesson"}
                </button>
              ) : live.activity === "connecting" ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 rounded-full bg-gold/55 px-4 py-2.5 text-sm font-semibold text-ink"
                >
                  Connecting…
                </button>
              ) : (
                <button
                  type="button"
                  onClick={live.toggleMute}
                  className="flex-1 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-chalk transition-colors hover:bg-white/10"
                >
                  {live.muted ? "Unmute" : "Mute"}
                </button>
              )}
              <button
                type="button"
                onClick={endSession}
                disabled={assessing}
                className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-semibold text-chalk-dim transition-colors hover:border-alert/60 hover:text-[#ffb6a3] disabled:opacity-60"
              >
                {assessing ? "Scoring…" : "End"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
