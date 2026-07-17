"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  RUBRIC_DIMENSIONS,
  type TeachingAssessment,
} from "@/lib/domain/rubric";
import { SCORECARD_STORAGE_KEY } from "@/lib/client/storage";

interface Stored {
  assessment?: TeachingAssessment;
  error?: string;
}

function ScoreBar({ value }: { value: number }) {
  return (
    <div className="flex w-40 items-center gap-3">
      <Progress
        value={value * 20}
        aria-label={`${value} out of 5`}
        className="flex-1 [&_[data-slot=progress-track]]:bg-paper-line [&_[data-slot=progress-indicator]]:bg-paper-ink"
      />
      <span className="w-8 font-mono text-xs text-paper-ink/65">{value}/5</span>
    </div>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-4 border-t border-paper-line py-7 sm:grid-cols-[9rem_1fr]">
      <h2 className="font-mono text-[11px] uppercase tracking-[0.15em] text-paper-ink/65">
        {title}
      </h2>
      <ul className="space-y-2 text-sm leading-6 text-paper-ink/65">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3">
            <span aria-hidden="true">—</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const noopSubscribe = () => () => {};

export function Scorecard() {
  const raw = useSyncExternalStore(
    noopSubscribe,
    () => sessionStorage.getItem(SCORECARD_STORAGE_KEY),
    () => null,
  );
  let stored: Stored | null = null;
  if (raw) {
    try {
      stored = JSON.parse(raw) as Stored;
    } catch {
      stored = { error: "Saved scorecard was not valid JSON" };
    }
  }
  const assessment = stored?.assessment;

  return (
    <main className="min-h-dvh bg-canvas px-3 py-3 text-paper-ink sm:px-6 sm:py-6">
      <article className="mx-auto min-h-[calc(100dvh-3rem)] max-w-4xl bg-paper px-7 py-9 sm:px-12 sm:py-12">
        <div className="flex items-center justify-between gap-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-paper-ink/65">
            Chalk / Teaching assessment
          </p>
          <Link
            href="/"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ArrowLeft />
            Lobby
          </Link>
        </div>
        <Separator className="my-8" />
        <h1 className="max-w-xl text-4xl font-medium tracking-[-0.04em] sm:text-5xl">
          Teaching scorecard
        </h1>
        {!assessment ? (
          <p className="mt-8 max-w-xl text-paper-ink/68">
            {stored?.error ??
              "No assessment found. Finish a session to get scored."}
          </p>
        ) : (
          <div className="mt-10">
            <p className="max-w-2xl text-base leading-7 text-paper-ink/62">
              {assessment.summary}
            </p>

            <section className="my-10 border-y border-paper-line">
              {RUBRIC_DIMENSIONS.map((dim) => (
                <div
                  key={dim.id}
                  className="flex items-center justify-between gap-6 border-b border-paper-line py-4 last:border-b-0"
                >
                  <p className="text-sm text-paper-ink/75">{dim.label}</p>
                  <ScoreBar value={assessment.scores[dim.id]} />
                </div>
              ))}
            </section>

            <List title="What worked" items={assessment.strengths} />
            <List title="Gaps" items={assessment.gaps} />
            <List title="Practice next" items={assessment.reteach} />
          </div>
        )}

        <div className="mt-10">
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Teach again
          </Link>
        </div>
      </article>
    </main>
  );
}
