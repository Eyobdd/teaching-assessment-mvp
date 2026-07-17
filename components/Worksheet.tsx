import type { SessionState } from "@/lib/domain/types";
import { canAdvanceProblem, studentUnderstands } from "@/lib/domain/session";

const BIG_IDE_BULLETS = [
  {
    title: "Bring the exponent down",
    detail: "The old exponent becomes a coefficient.",
  },
  {
    title: "Reduce the exponent by one",
    detail: "After moving it in front, subtract one from the power.",
  },
  {
    title: "Know the edge cases",
    detail: "The derivative of x is 1; the derivative of a constant is 0.",
  },
] as const;

interface Props {
  session: SessionState;
  onContinue: () => void;
  onAdvanceProblem: () => void;
  connected: boolean;
}

export function LessonWorkspace({
  session,
  onContinue,
  onAdvanceProblem,
  connected,
}: Props) {
  const worksheetOpen =
    session.phase === "worksheet" || session.phase === "wrap_up";
  const understood = studentUnderstands(session);

  if (!worksheetOpen) {
    return (
      <div className="flex-1 overflow-y-auto px-7 py-7 sm:px-10 sm:py-9">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink/45">
            <span className="flex size-6 items-center justify-center rounded-full bg-ink text-paper">
              1
            </span>
            Explain the big idea
          </div>

          <h2 className="mt-5 font-[family-name:var(--font-display)] text-3xl sm:text-4xl">
            What does the power rule do?
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink/65">
            Teach Sam the idea before touching a problem. Use the notes below
            as anchors—not a script. Sam will interrupt if something does not
            make sense.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {BIG_IDE_BULLETS.map((item, index) => (
              <article
                key={item.title}
                className="rounded-2xl border border-paper-line bg-white/55 p-5"
              >
                <span className="text-xs font-semibold text-gold-deep">
                  0{index + 1}
                </span>
                <h3 className="mt-3 font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink/55">
                  {item.detail}
                </p>
              </article>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-paper-line bg-ink/[0.035] p-5">
            {!connected ? (
              <p className="text-sm text-ink/55">
                Start the lesson when you are ready. Sam will greet you and ask
                you to begin.
              </p>
            ) : understood ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-ok">
                    Sam thinks they understand
                  </p>
                  <p className="mt-1 text-sm text-ink/55">
                    Move on when you are satisfied with the explanation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onContinue}
                  className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper transition-transform hover:-translate-y-0.5"
                >
                  Continue to question 1
                </button>
              </div>
            ) : session.confusions.length > 0 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-alert">
                  Sam is still unsure
                </p>
                <p className="mt-2 font-[family-name:var(--font-display)] text-xl text-ink">
                  “{session.confusions.at(-1)}”
                </p>
              </div>
            ) : (
              <p className="text-sm text-ink/55">
                Explain these ideas in your own words. Sam will tell you when
                they are ready to continue.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const problem = session.content.problems[session.currentProblemIndex];
  const visibleProblem =
    problem ?? session.content.problems[session.content.problems.length - 1];
  const attempts = session.attempts.filter(
    (attempt) => attempt.problemId === visibleProblem.id,
  );
  const readyForNextProblem = canAdvanceProblem(session);
  const lastProblem =
    session.currentProblemIndex === session.content.problems.length - 1;

  return (
    <div className="flex-1 overflow-y-auto px-7 py-7 sm:px-10 sm:py-9">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink/45">
            <span className="flex size-6 items-center justify-center rounded-full bg-ink text-paper">
              2
            </span>
            Work it out together
          </div>
          <span className="text-sm text-ink/45">
            Question{" "}
            {Math.min(
              session.currentProblemIndex + 1,
              session.content.problems.length,
            )}{" "}
            of {session.content.problems.length}
          </span>
        </div>

        <div className="mt-12 rounded-3xl border border-paper-line bg-white/60 px-7 py-10 text-center sm:px-12 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/40">
            Ask Sam how they would begin
          </p>
          <p className="mt-5 font-[family-name:var(--font-display)] text-4xl sm:text-5xl">
            {visibleProblem.prompt}
          </p>
        </div>

        <div className="mt-6 min-h-24 rounded-2xl border border-dashed border-paper-line p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/40">
            Sam&apos;s work
          </p>
          {attempts.length === 0 ? (
            <p className="mt-3 text-sm text-ink/45">
              Sam&apos;s attempt will appear here as they talk through it.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {attempts.map((attempt, index) => (
                <span
                  key={index}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-base ${
                    attempt.correct
                      ? "border-ok/50 bg-ok/10 text-ink"
                      : "border-alert/35 bg-alert/5 text-alert line-through"
                  }`}
                >
                  {attempt.answer}
                </span>
              ))}
            </div>
          )}
        </div>
        {readyForNextProblem && (
          <div className="mt-5 flex flex-col gap-3 border-t border-paper-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink/55">
              Sam has a correct answer. Keep probing, or confirm when you are
              satisfied with their reasoning.
            </p>
            <button
              type="button"
              onClick={onAdvanceProblem}
              className="shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper"
            >
              {lastProblem ? "Finish practice" : "Next question"}
            </button>
          </div>
        )}
      </div>
      {session.phase === "wrap_up" && (
        <p className="mt-8 text-center font-[family-name:var(--font-display)] text-lg text-ink/60">
          Worksheet complete — wrap up with Sam, then end the session.
        </p>
      )}
    </div>
  );
}
