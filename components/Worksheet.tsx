import { Check, X } from "lucide-react";
import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import type { SessionState } from "@/lib/domain/types";
import {
  canAdvanceProblem,
  hasBlockingGoals,
  studentUnderstands,
} from "@/lib/domain/session";

interface Props {
  session: SessionState;
  onContinue: () => void;
  onAdvanceProblem: () => void;
  connected: boolean;
  viewportRef: RefObject<HTMLDivElement | null>;
}

export function LessonWorkspace({
  session,
  onContinue,
  onAdvanceProblem,
  connected,
  viewportRef,
}: Props) {
  const worksheetOpen =
    session.phase === "worksheet" || session.phase === "wrap_up";
  const understood = studentUnderstands(session);
  const primaryGoals = session.content.goals.filter(
    (goal) => goal.tier === "primary",
  );
  const blockedByGoals = hasBlockingGoals(session);

  if (!worksheetOpen) {
    return (
      <div
        id="lesson-canvas-viewport"
        ref={viewportRef}
        className="canvas-scroll-viewport h-full overflow-y-auto px-7 pb-10 pt-16 sm:px-12 sm:pb-12 sm:pt-10 lg:px-16"
      >
        <article className="mx-auto max-w-3xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-ink/65">
            Part 1 / Explain
          </p>
          <Progress
            value={20}
            aria-label="Lesson progress"
            className="mt-4 max-w-28 [&_[data-slot=progress-track]]:bg-paper-line [&_[data-slot=progress-indicator]]:bg-paper-ink"
          />

          <h2 className="mt-10 text-3xl font-medium tracking-[-0.035em] text-paper-ink sm:text-4xl">
            What does the power rule do?
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-7 text-paper-ink/68">
            Teach Sam the idea before touching a problem. Use the notes below
            as anchors, not a script. Sam will interrupt if something does not
            make sense.
          </p>

          <div className="mt-12">
            {primaryGoals.map((item, index) => (
              <article
                key={item.id}
                className="grid gap-2 border-t border-paper-line py-5 sm:grid-cols-[3rem_1fr_1.15fr] sm:gap-5"
              >
                <span className="font-mono text-xs text-paper-ink/65">
                  0{index + 1}
                </span>
                <h3 className="text-sm font-medium text-paper-ink">
                  {item.label}
                </h3>
                <p className="text-sm leading-6 text-paper-ink/68">
                  {item.description}
                </p>
              </article>
            ))}
            <Separator />
          </div>

          <div className="mt-9">
            {!connected ? (
              <p className="text-sm text-paper-ink/68">
                Start the lesson when you are ready. Sam will greet you and ask
                you to begin.
              </p>
            ) : blockedByGoals ? (
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-destructive">
                  <X className="size-3.5" />
                  Sam still has an open confusion
                </p>
                <p className="mt-3 max-w-xl text-lg leading-7 text-paper-ink">
                  &ldquo;{session.confusions.at(-1) ?? "Can you explain that part again?"}&rdquo;
                </p>
              </div>
            ) : understood ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium text-paper-ink">
                    <Check className="size-4" />
                    Sam is ready for practice
                  </p>
                  <p className="mt-1 text-sm text-paper-ink/68">
                    Keep explaining or move on when you are satisfied.
                  </p>
                </div>
                <Button onClick={onContinue} size="lg">
                  Move to practice
                </Button>
              </div>
            ) : session.confusions.length > 0 ? (
              <div>
                <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-destructive">
                  <X className="size-3.5" />
                  Sam is still unsure
                </p>
                <p className="mt-3 max-w-xl text-lg leading-7 text-paper-ink">
                  &ldquo;{session.confusions.at(-1)}&rdquo;
                </p>
              </div>
            ) : (
              <p className="text-sm text-paper-ink/68">
                Explain these ideas in your own words. Sam will tell you when
                they are ready to continue.
              </p>
            )}
          </div>
        </article>
      </div>
    );
  }

  if (session.phase === "wrap_up") {
    const correctProblems = new Set(
      session.attempts
        .filter((attempt) => attempt.correct)
        .map((attempt) => attempt.problemId),
    ).size;
    const resolvedGoals = session.goalProfile.filter(
      (entry) => entry.interaction === "resolved",
    ).length;
    const surfacedLeft = session.goalProfile.filter(
      (entry) => entry.interaction === "surfaced",
    ).length;

    return (
      <div
        id="lesson-canvas-viewport"
        ref={viewportRef}
        className="canvas-scroll-viewport h-full overflow-y-auto px-7 pb-10 pt-16 sm:px-12 sm:pb-12 sm:pt-10 lg:px-16"
      >
        <article className="mx-auto flex min-h-full max-w-3xl flex-col">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-ink/65">
            Part 3 / Reflect
          </p>
          <Progress
            value={100}
            aria-label="Lesson progress"
            className="mt-4 max-w-28 [&_[data-slot=progress-track]]:bg-paper-line [&_[data-slot=progress-indicator]]:bg-paper-ink"
          />

          <div className="flex flex-1 flex-col justify-center py-14">
            <div className="flex size-11 items-center justify-center rounded-full border border-paper-ink/20">
              <Check className="size-5" />
            </div>
            <h2 className="mt-7 text-4xl font-medium tracking-[-0.04em] text-paper-ink sm:text-5xl">
              Practice complete.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-paper-ink/68">
              Sam worked through {correctProblems} of{" "}
              {session.content.problems.length} problems. You resolved{" "}
              {resolvedGoals} learning goals
              {surfacedLeft > 0
                ? `, with ${surfacedLeft} still open`
                : ""}
              . Let them summarize, ask one final follow-up if you want, then
              end the session when you are satisfied.
            </p>

            <div className="mt-10 border-y border-paper-line py-6">
              <div>
                <p className="text-sm font-medium text-paper-ink">
                  Ready for your teaching feedback?
                </p>
                <p className="mt-1 text-sm leading-6 text-paper-ink/65">
                  Use <strong>End session &amp; view feedback</strong> in the
                  control bar below. It will build a scorecard from the full
                  conversation, worksheet attempts, and how gaps were
                  discovered or left open.
                </p>
              </div>
            </div>
          </div>
        </article>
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
  const openGoalConfusion = blockedByGoals;

  return (
    <div
      id="lesson-canvas-viewport"
      ref={viewportRef}
      className="canvas-scroll-viewport h-full overflow-y-auto px-7 pb-10 pt-16 sm:px-12 sm:pb-12 sm:pt-10 lg:px-16"
    >
      <article className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-ink/65">
            Part 2 / Practice
          </p>
          <span className="font-mono text-xs text-paper-ink/65">
            Question{" "}
            {Math.min(
              session.currentProblemIndex + 1,
              session.content.problems.length,
            )}{" "}
            of {session.content.problems.length}
          </span>
        </div>
        <Progress
          value={
            20 +
            ((session.currentProblemIndex + (readyForNextProblem ? 1 : 0)) /
              session.content.problems.length) *
              70
          }
          aria-label="Lesson progress"
          className="mt-4 max-w-28 [&_[data-slot=progress-track]]:bg-paper-line [&_[data-slot=progress-indicator]]:bg-paper-ink"
        />

        <div className="mt-14 py-5 sm:py-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-paper-ink/65">
            Prompt
          </p>
          <p className="mt-5 text-4xl font-medium tracking-[-0.04em] text-paper-ink sm:text-5xl">
            {visibleProblem.prompt}
          </p>
          <p className="mt-5 text-sm text-paper-ink/68">
            Ask Sam how they would begin. Probe the reasoning, not just the
            answer.
          </p>
        </div>

        <Separator className="mt-8" />
        <div className="min-h-28 py-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-paper-ink/65">
            Sam&apos;s work
          </p>
          {attempts.length === 0 ? (
            <p className="mt-4 text-sm text-paper-ink/65">
              Sam&apos;s attempt will appear here as they talk through it.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {attempts.map((attempt, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 text-paper-ink"
                >
                  {attempt.correct ? (
                    <Check className="size-4" />
                  ) : (
                    <X className="size-4 text-destructive" />
                  )}
                  <span
                    className={`font-mono text-base ${
                      attempt.correct ? "" : "text-paper-ink/65 line-through"
                    }`}
                  >
                    {attempt.answer}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        {openGoalConfusion ? (
          <div className="border-t border-paper-line pt-6">
            <p className="max-w-lg text-sm leading-6 text-paper-ink/68">
              Sam raised an open confusion. Address it before moving to the
              next question.
            </p>
          </div>
        ) : (
          readyForNextProblem && (
            <div className="flex flex-col gap-4 border-t border-paper-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-lg text-sm leading-6 text-paper-ink/68">
                Sam has a correct answer. Keep probing, or confirm when you are
                satisfied with their reasoning.
              </p>
              <Button onClick={onAdvanceProblem} size="lg">
                {lastProblem ? "Finish practice" : "Next question"}
              </Button>
            </div>
          )
        )}
      </article>
    </div>
  );
}
