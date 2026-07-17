"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

const PERSONA_NAMES: Record<string, string> = {
  quick: "Sam · quick study",
  average: "Sam · steady learner",
  struggling: "Sam · needs coaching",
};

export function SessionShell() {
  const params = useSearchParams();
  const persona = params.get("persona") ?? "average";
  const studentLabel = PERSONA_NAMES[persona] ?? PERSONA_NAMES.average;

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

      <div className="flex-1 flex min-h-0">
        {/* Shared workspace */}
        <section className="flex-1 min-w-0 m-4 mr-2 rounded-xl bg-paper text-ink shadow-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-3 border-b border-paper-line flex items-center justify-between">
            <h1 className="font-[family-name:var(--font-display)] text-lg">
              Worksheet — The Power Rule
            </h1>
            <span className="text-xs uppercase tracking-widest text-ink/40">
              shared workspace
            </span>
          </div>
          <div className="flex-1 flex items-center justify-center text-ink/35 text-sm">
            Worksheet appears here once the lesson starts.
          </div>
        </section>

        {/* Call rail */}
        <aside className="w-64 shrink-0 m-4 ml-2 flex flex-col gap-3">
          <div className="rounded-xl bg-board-deep border border-board-line aspect-video flex flex-col items-center justify-center gap-2">
            <div className="size-12 rounded-full bg-gold/15 border border-gold/40 flex items-center justify-center text-gold font-[family-name:var(--font-display)] text-lg">
              S
            </div>
            <p className="text-xs text-chalk-dim">{studentLabel}</p>
          </div>
          <div className="rounded-xl bg-board-deep border border-board-line aspect-video flex flex-col items-center justify-center gap-2">
            <div className="size-12 rounded-full bg-chalk/10 border border-chalk/30 flex items-center justify-center text-chalk font-[family-name:var(--font-display)] text-lg">
              You
            </div>
            <p className="text-xs text-chalk-dim">Teacher</p>
          </div>

          <div className="flex-1 rounded-xl bg-board-deep/60 border border-board-line p-3 overflow-y-auto">
            <p className="text-xs uppercase tracking-widest text-chalk-dim mb-2">
              Transcript
            </p>
            <p className="text-sm text-chalk-dim/70 italic">
              The conversation will appear here.
            </p>
          </div>
        </aside>
      </div>

      {/* Control bar */}
      <footer className="flex items-center justify-center gap-3 pb-5">
        <button
          type="button"
          className="px-5 py-2.5 rounded-full bg-gold text-ink font-medium hover:bg-gold-deep transition-colors"
        >
          Start lesson
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-full bg-alert/90 text-chalk font-medium hover:bg-alert transition-colors"
        >
          End session
        </Link>
      </footer>
    </main>
  );
}
