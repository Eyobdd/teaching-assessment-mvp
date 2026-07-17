import { POWER_RULE } from "@/content/power-rule";
import type {
  Phase,
  PersonaId,
  SessionEvent,
  SessionState,
  StudentToolCall,
} from "./types";

const PHASE_ORDER: Phase[] = [
  "briefing",
  "comprehension",
  "worksheet",
  "wrap_up",
];

export function createSession(persona: PersonaId): SessionState {
  return {
    persona,
    phase: "briefing",
    content: POWER_RULE,
    currentProblemIndex: 0,
    attempts: [],
    confusions: [],
    hintTopics: [],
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
): SessionState {
  return {
    ...state,
    events: [...state.events, { at: Date.now(), kind, detail }],
  };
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
  const current = state.content.problems[state.currentProblemIndex];
  if (!current) return false;
  return state.attempts.some(
    (attempt) => attempt.problemId === current.id && attempt.correct,
  );
}

export function advanceProblem(state: SessionState): SessionState {
  if (!canAdvanceProblem(state)) {
    return withEvent(
      state,
      "rejected",
      "teacher cannot advance until the current problem is correct",
    );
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

export function applyToolCall(
  state: SessionState,
  call: StudentToolCall,
): SessionState {
  switch (call.tool) {
    case "set_phase":
      return applySetPhase(state, call.phase);
    case "write_attempt":
      return applyWriteAttempt(state, call.problemId, call.answer);
    case "declare_understanding": {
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
  }
}
