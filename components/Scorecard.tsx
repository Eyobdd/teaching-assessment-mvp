"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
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
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`h-2.5 w-8 rounded-sm ${
            i <= value ? "bg-gold" : "bg-board-line"
          }`}
        />
      ))}
    </div>
  );
}

function List({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className={`text-sm uppercase tracking-widest mb-2 ${tone}`}>{title}</h2>
      <ul className="space-y-1.5 text-chalk/90 text-sm leading-relaxed list-disc pl-5">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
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
  const stored: Stored | null = raw ? JSON.parse(raw) : null;
  const assessment = stored?.assessment;

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-14">
      <div className="rise w-full max-w-xl">
        <p className="font-[family-name:var(--font-display)] text-2xl text-chalk">
          Chalk
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-5xl text-chalk mt-6">
          Your teaching scorecard
        </h1>

        {!assessment ? (
          <div className="mt-8 border border-board-line rounded-lg p-6 bg-board-deep/60">
            <p className="text-chalk-dim">
              {stored?.error ??
                "No assessment found. Finish a session to get scored."}
            </p>
          </div>
        ) : (
          <div className="mt-10 space-y-10">
            <p className="text-chalk-dim leading-relaxed">{assessment.summary}</p>

            <section className="space-y-4">
              {RUBRIC_DIMENSIONS.map((dim) => (
                <div key={dim.id} className="flex items-center justify-between gap-4">
                  <p className="text-chalk/90">{dim.label}</p>
                  <ScoreBar value={assessment.scores[dim.id]} />
                </div>
              ))}
            </section>

            <List title="What worked" items={assessment.strengths} tone="text-ok" />
            <List title="Gaps" items={assessment.gaps} tone="text-alert" />
            <List
              title="Practice next"
              items={assessment.reteach}
              tone="text-gold"
            />
          </div>
        )}

        <div className="mt-12 flex gap-3">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full bg-gold text-ink font-medium hover:bg-gold-deep transition-colors"
          >
            Teach again
          </Link>
        </div>
      </div>
    </main>
  );
}
