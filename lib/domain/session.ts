import { DEFAULT_LESSON } from "@/content";
import { findGoal, findGoalEntry, seedGoalProfile } from "./goals";
import type {
  GoalConfidenceEventData,
  Phase,
  PersonaId,
  SessionEvent,
  SessionState,
  StudentToolCall,
  WorksheetContent,
} from "./types";

const PHASE_ORDER: Phase[] = [
  "briefing",
  "comprehension",
  "worksheet",
  "wrap_up",
];

export const GOAL_CONFIDENCE_DELTA = {
  surfaced: -0.15,
  resolved: 0.2,
} as const;

export function createSession(
  persona: PersonaId,
  goalSeed = Date.now(),
  content: WorksheetContent = DEFAULT_LESSON,
): SessionState {
  return {
    persona,
    phase: "briefing",
    content,
    currentProblemIndex: 0,
    attempts: [],
    confusions: [],
    hintTopics: [],
    goalSeed,
    goalProfile: seedGoalProfile(content.goals, persona, goalSeed),
    events: [],
  };
}

const SUPERSCRIPTS: Record<string, string> = {
  "⁰": "^0", "¹": "^1", "²": "^2", "³": "^3", "⁴": "^4",
  "⁵": "^5", "⁶": "^6", "⁷": "^7", "⁸": "^8", "⁹": "^9",
};

export function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPERSCRIPTS[c])
    .replaceAll("**", "^")
    .replace(/[\s*·]/g, "");
}

function withEvent(
  state: SessionState,
  kind: SessionEvent["kind"],
  detail: string,
  data?: GoalConfidenceEventData,
): SessionState {
  return {
    ...state,
    events: [...state.events, { at: Date.now(), kind, detail, ...(data ? { data } : {}) }],
  };
}

function changeGoalConfidence(
  state: SessionState,
  goalId: string,
  delta: number,
  evidence?: string,
): SessionState {
  const entry = findGoalEntry(state.goalProfile, goalId);
  if (!entry) return state;

  const from = entry.confidence;
  const to = Math.round(Math.min(1, Math.max(0, from + delta)) * 100) / 100;
  const goalProfile = state.goalProfile.map((item) =>
    item.goalId === goalId ? { ...item, confidence: to } : item,
  );
  const currentProblem =
    state.phase === "worksheet"
      ? state.content.problems[state.currentProblemIndex]
      : undefined;
  return withEvent(
    { ...state, goalProfile },
    "goal_confidence_changed",
    `${goalId}: ${from.toFixed(2)} → ${to.toFixed(2)}`,
    {
      goalId,
      from,
      to,
      evidence,
      phase: state.phase,
      problemId: currentProblem?.id,
    },
  );
}

export function studentUnderstands(state: SessionState): boolean {
  for (let index = state.events.length - 1; index >= 0; index -= 1) {
    const event = state.events[index];
    if (event.kind === "understanding_declared") {
      return event.detail === "understood";
    }
  }
  return false;
}

export function blockingGoals(state: SessionState) {
  return state.goalProfile.filter(
    (entry) => entry.interaction === "surfaced",
  );
}

export function hasBlockingGoals(state: SessionState): boolean {
  return blockingGoals(state).length > 0;
}

function applySetPhase(state: SessionState, phase: Phase): SessionState {
  if (PHASE_ORDER.indexOf(phase) <= PHASE_ORDER.indexOf(state.phase)) {
    return withEvent(state, "rejected", `cannot move back to ${phase}`);
  }
  if (phase === "worksheet" && !studentUnderstands(state)) {
    return withEvent(
      state,
      "rejected",
      "worksheet locked until the student declares understanding",
    );
  }
  if (phase === "worksheet" && hasBlockingGoals(state)) {
    return withEvent(
      state,
      "rejected",
      "worksheet locked until surfaced goals are addressed",
    );
  }
  return withEvent({ ...state, phase }, "phase_changed", phase);
}

export function openWorksheet(state: SessionState): SessionState {
  let next = state;
  if (next.phase === "briefing") {
    next = applySetPhase(next, "comprehension");
  }
  return applySetPhase(next, "worksheet");
}

function applyWriteAttempt(
  state: SessionState,
  problemId: string,
  answer: string,
): SessionState {
  const current = state.content.problems[state.currentProblemIndex];
  if (state.phase !== "worksheet" || !current || current.id !== problemId) {
    return withEvent(state, "rejected", `attempt on ${problemId} not allowed`);
  }
  const correct = normalizeAnswer(answer) === normalizeAnswer(current.answer);
  const next: SessionState = {
    ...state,
    attempts: [...state.attempts, { problemId, answer, correct }],
  };
  if (!correct) {
    return withEvent(next, "attempt_written", `${problemId}: wrong`);
  }
  return withEvent(
    next,
    "attempt_written",
    `${problemId}: correct`,
  );
}

export function canAdvanceProblem(state: SessionState): boolean {
  if (state.phase !== "worksheet") return false;
  if (hasBlockingGoals(state)) return false;
  const current = state.content.problems[state.currentProblemIndex];
  if (!current) return false;
  return state.attempts.some(
    (attempt) => attempt.problemId === current.id && attempt.correct,
  );
}

export function advanceProblem(state: SessionState): SessionState {
  if (!canAdvanceProblem(state)) {
    const reason = hasBlockingGoals(state)
      ? "teacher cannot advance until surfaced goals are addressed"
      : "teacher cannot advance until the current problem is correct";
    return withEvent(state, "rejected", reason);
  }

  const lastProblem =
    state.currentProblemIndex >= state.content.problems.length - 1;
  if (lastProblem) {
    return withEvent(
      { ...state, phase: "wrap_up" },
      "phase_changed",
      "wrap_up",
    );
  }

  return withEvent(
    { ...state, currentProblemIndex: state.currentProblemIndex + 1 },
    "problem_advanced",
    state.content.problems[state.currentProblemIndex + 1].id,
  );
}

function applySurfaceGoal(
  state: SessionState,
  goalId: string,
  confusion?: string,
  evidence?: string,
): SessionState {
  const goal = findGoal(state.content.goals, goalId);
  const entry = findGoalEntry(state.goalProfile, goalId);
  if (!goal || !entry) {
    return withEvent(state, "rejected", `unknown goal ${goalId}`);
  }
  if (entry.interaction === "surfaced") {
    return withEvent(state, "rejected", `${goalId} already surfaced`);
  }

  const goalProfile = state.goalProfile.map((item) =>
    item.goalId === goalId
      ? { ...item, interaction: "surfaced" as const }
      : item,
  );
  const next: SessionState = {
    ...state,
    goalProfile,
    confusions: confusion ? [...state.confusions, confusion] : state.confusions,
  };
  const surfaced = withEvent(
    next,
    "goal_surfaced",
    confusion ? `${goalId}: ${confusion}` : goalId,
  );
  return changeGoalConfidence(
    surfaced,
    goalId,
    GOAL_CONFIDENCE_DELTA.surfaced,
    evidence ?? confusion,
  );
}

function applyResolveGoal(
  state: SessionState,
  goalId: string,
  evidence?: string,
): SessionState {
  const goal = findGoal(state.content.goals, goalId);
  const entry = findGoalEntry(state.goalProfile, goalId);
  if (!goal || !entry) {
    return withEvent(state, "rejected", `unknown goal ${goalId}`);
  }
  if (entry.interaction === "unobserved") {
    // Teacher addressed it before Sam named the gap — still counts as resolved.
  }
  if (entry.interaction === "resolved") {
    return withEvent(state, "rejected", `${goalId} already resolved`);
  }

  const goalProfile = state.goalProfile.map((item) =>
    item.goalId === goalId
      ? { ...item, interaction: "resolved" as const }
      : item,
  );
  const resolved = withEvent(
    { ...state, goalProfile },
    "goal_resolved",
    goalId,
  );
  return changeGoalConfidence(
    resolved,
    goalId,
    GOAL_CONFIDENCE_DELTA.resolved,
    evidence,
  );
}

export function applyToolCall(
  state: SessionState,
  call: StudentToolCall,
): SessionState {
  switch (call.tool) {
    case "write_attempt":
      return applyWriteAttempt(state, call.problemId, call.answer);
    case "declare_understanding": {
      if (call.understood && hasBlockingGoals(state)) {
        return withEvent(
          state,
          "rejected",
          "cannot declare understanding while surfaced goals are open",
        );
      }
      const next = call.understood
        ? state
        : {
            ...state,
            confusions: call.confusion
              ? [...state.confusions, call.confusion]
              : state.confusions,
          };
      return withEvent(
        next,
        "understanding_declared",
        call.understood ? "understood" : (call.confusion ?? "confused"),
      );
    }
    case "request_hint_topic":
      return withEvent(
        { ...state, hintTopics: [...state.hintTopics, call.topic] },
        "hint_requested",
        call.topic,
      );
    case "surface_goal":
      return applySurfaceGoal(state, call.goalId, call.confusion, call.evidence);
    case "resolve_goal":
      return applyResolveGoal(state, call.goalId, call.evidence);
  }
}
