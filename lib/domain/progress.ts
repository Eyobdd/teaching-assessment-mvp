import type { GoalConfidenceEventData, SessionState } from "./types";

export function questionProgress(state: SessionState): number {
  const problemIds = new Set(state.content.problems.map((problem) => problem.id));
  if (problemIds.size === 0) return 0;

  const correctProblemIds = new Set(
    state.attempts
      .filter((attempt) => attempt.correct && problemIds.has(attempt.problemId))
      .map((attempt) => attempt.problemId),
  );
  return correctProblemIds.size / problemIds.size;
}

export function conceptualProgress(state: SessionState): number {
  const primaryGoalIds = new Set(
    state.content.goals
      .filter((goal) => goal.tier === "primary")
      .map((goal) => goal.id),
  );
  if (primaryGoalIds.size === 0) return 0;

  const observedConfidence = state.goalProfile.reduce((sum, entry) => {
    if (!primaryGoalIds.has(entry.goalId) || entry.interaction === "unobserved") {
      return sum;
    }
    return sum + entry.confidence;
  }, 0);
  return observedConfidence / primaryGoalIds.size;
}

export function goalConfidenceTrajectory(
  state: Pick<SessionState, "events">,
): GoalConfidenceEventData[] {
  return state.events.flatMap((event) =>
    event.kind === "goal_confidence_changed" && event.data ? [event.data] : [],
  );
}
