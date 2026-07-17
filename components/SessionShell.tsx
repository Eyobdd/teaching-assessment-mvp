"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PERSONAS } from "@/content/power-rule";
import { SCORECARD_STORAGE_KEY } from "./Scorecard";
import type { PersonaId } from "@/lib/domain/types";
import { useLiveSession } from "@/lib/live/useLiveSession";
import { DrawingCanvas } from "./DrawingCanvas";
import { Worksheet } from "./Worksheet";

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

  useEffect(() => {
    transcriptRef.current?.scrollTo({
      top: transcriptRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [live.transcript]);

  return (
    <main className="flex-1 flex flex-col h-dvh">
      <header className="flex items-center justify-between px-5 py-3 border-b border-board-line">
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-xl text-chalk hover:text-gold transition-colors"
        >
          Chalk
        </Link>
        <p className="text-sm text-chalk-dim">
          The Power Rule · teaching {studentLabel}
        </p>
      </header>

      <div className="flex-1 flex max-md:flex-col min-h-0">
        {/* Shared workspace */}
        <section className="flex-1 min-w-0 min-h-0 m-4 md:mr-2 max-md:mb-2 rounded-xl bg-paper text-ink shadow-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-3 border-b border-paper-line flex items-center justify-between">
            <h1 className="font-[family-name:var(--font-display)] text-lg">
              Worksheet — The Power Rule
            </h1>
            <span className="text-xs uppercase tracking-widest text-ink/40">
              shared workspace
            </span>
          </div>
          <div className="relative flex-1 min-h-0 flex flex-col">
            {live.status === "live" ||
            live.status === "ended" ||
            live.sessionState.attempts.length > 0 ? (
              <Worksheet session={live.sessionState} />
            ) : (
              <div className="flex-1 flex items-center justify-center text-ink/35 text-sm">
                Worksheet appears here once the lesson starts.
              </div>
            )}
            <DrawingCanvas
              onFrame={live.sendFrame}
              active={live.status === "live"}
            />
          </div>
        </section>

        {/* Call rail */}
        <aside className="md:w-64 shrink-0 m-4 md:ml-2 max-md:mt-2 flex md:flex-col gap-3 max-md:h-36">
          <div
            className={`rounded-xl bg-board-deep border border-board-line md:aspect-video max-md:flex-1 flex flex-col items-center justify-center gap-2 ${
              live.studentSpeaking ? "speaking border-gold/60" : ""
            }`}
          >
            <div className="size-12 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center text-gold font-[family-name:var(--font-display)] text-lg">
              S
            </div>
            <p className="text-xs text-chalk-dim">{studentLabel}</p>
          </div>
          <div className="rounded-xl bg-board-deep border border-board-line md:aspect-video max-md:flex-1 flex flex-col items-center justify-center gap-2">
            <div className="size-12 rounded-full bg-chalk/10 border border-chalk/30 flex items-center justify-center text-chalk font-[family-name:var(--font-display)] text-lg">
              You
            </div>
            <p className="text-xs text-chalk-dim">
              Teacher{live.muted ? " · muted" : ""}
            </p>
          </div>

          <div
            ref={transcriptRef}
            className="flex-1 max-md:flex-[2] rounded-xl bg-board-deep/60 border border-board-line p-3 overflow-y-auto"
          >
            <p className="text-xs uppercase tracking-widest text-chalk-dim mb-2">
              Transcript
            </p>
            {live.transcript.length === 0 ? (
              <p className="text-sm text-chalk-dim/70 italic">
                {live.status === "live"
                  ? "Say hi to Sam — you're live."
                  : "The conversation will appear here."}
              </p>
            ) : (
              <div className="space-y-2">
                {live.transcript.map((entry, i) => (
                  <p key={i} className="text-sm leading-snug">
                    <span
                      className={
                        entry.role === "student" ? "text-gold" : "text-chalk-dim"
                      }
                    >
                      {entry.role === "student" ? "Sam" : "You"}:
                    </span>{" "}
                    <span className="text-chalk/90">{entry.text}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {live.error && (
            <p className="text-xs text-alert bg-alert/10 border border-alert/30 rounded-lg p-2.5">
              {live.error}
            </p>
          )}
        </aside>
      </div>

      {/* Control bar */}
      <footer className="flex items-center justify-center gap-3 pb-5">
        {live.status === "idle" || live.status === "error" ? (
          <button
            type="button"
            onClick={live.start}
            className="px-5 py-2.5 rounded-full bg-gold text-ink font-medium hover:bg-gold-deep transition-colors"
          >
            {live.status === "error" ? "Retry" : "Start lesson"}
          </button>
        ) : live.status === "connecting" ? (
          <button
            type="button"
            disabled
            className="px-5 py-2.5 rounded-full bg-gold/60 text-ink font-medium"
          >
            Connecting…
          </button>
        ) : (
          <button
            type="button"
            onClick={live.toggleMute}
            className="px-5 py-2.5 rounded-full bg-board-deep border border-board-line text-chalk font-medium hover:border-chalk-dim transition-colors"
          >
            {live.muted ? "Unmute" : "Mute"}
          </button>
        )}
        <button
          type="button"
          onClick={endSession}
          disabled={assessing}
          className="px-5 py-2.5 rounded-full bg-alert/90 text-chalk font-medium hover:bg-alert transition-colors disabled:opacity-60"
        >
          {assessing ? "Scoring your teaching…" : "End session"}
        </button>
      </footer>
    </main>
  );
}
