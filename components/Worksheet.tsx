import type { SessionState } from "@/lib/domain/types";

export function Worksheet({ session }: { session: SessionState }) {
  const worksheetOpen =
    session.phase === "worksheet" || session.phase === "wrap_up";

  if (!worksheetOpen) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-ink/40 text-sm px-8 text-center">
        {session.phase === "briefing" ? (
          <p>Introduce the power rule at a high level — Sam is listening.</p>
        ) : (
          <p>
            Checking understanding… the worksheet unlocks once Sam says they
            get the idea.
          </p>
        )}
        {session.confusions.length > 0 && (
          <p className="text-alert/80 mt-2">
            Sam is stuck on: {session.confusions.at(-1)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6">
      <ol className="space-y-6 max-w-xl mx-auto">
        {session.content.problems.map((problem, i) => {
          const attempts = session.attempts.filter(
            (a) => a.problemId === problem.id,
          );
          const solved = attempts.some((a) => a.correct);
          const isCurrent =
            i === session.currentProblemIndex && session.phase === "worksheet";
          return (
            <li
              key={problem.id}
              className={`rounded-lg border px-5 py-4 transition-colors ${
                isCurrent
                  ? "border-gold-deep/60 bg-gold/5"
                  : solved
                    ? "border-ok/40"
                    : "border-paper-line"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <p className="font-medium">
                  {i + 1}. <span className="font-mono">{problem.prompt}</span>
                </p>
                {solved && <span className="text-ok text-sm">solved</span>}
                {isCurrent && !solved && (
                  <span className="text-gold-deep text-xs uppercase tracking-widest">
                    working
                  </span>
                )}
              </div>
              {attempts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {attempts.map((a, j) => (
                    <span
                      key={j}
                      className={`font-mono text-sm px-2 py-0.5 rounded border ${
                        a.correct
                          ? "border-ok/50 text-ink"
                          : "border-alert/40 text-alert line-through"
                      }`}
                    >
                      {a.answer}
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {session.phase === "wrap_up" && (
        <p className="text-center text-ink/60 mt-8 font-[family-name:var(--font-display)] text-lg">
          Worksheet complete — wrap up with Sam, then end the session.
        </p>
      )}
    </div>
  );
}
