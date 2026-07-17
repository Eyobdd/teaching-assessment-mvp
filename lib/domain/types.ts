export type PersonaId = "quick" | "average" | "struggling";

export type Phase = "briefing" | "comprehension" | "worksheet" | "wrap_up";

export interface Problem {
  id: string;
  prompt: string;
  /** Canonical correct answer, e.g. "3x^2" */
  answer: string;
  /** Misconceptions the student persona may act out on this problem */
  misconceptions: string[];
}

export interface WorksheetContent {
  id: string;
  title: string;
  subject: string;
  problems: Problem[];
}

export interface Persona {
  id: PersonaId;
  displayName: string;
  /** How many wrong attempts the student makes before it can get a problem right */
  minMistakesPerProblem: number;
  /** Prompt fragment describing how this student behaves */
  behavior: string;
}

export type StudentToolCall =
  | { tool: "set_phase"; phase: Phase }
  | { tool: "write_attempt"; problemId: string; answer: string }
  | { tool: "declare_understanding"; understood: boolean; confusion?: string }
  | { tool: "request_hint_topic"; topic: string };

export interface Attempt {
  problemId: string;
  answer: string;
  correct: boolean;
}

export interface SessionEvent {
  at: number;
  kind:
    | "phase_changed"
    | "problem_advanced"
    | "attempt_written"
    | "understanding_declared"
    | "hint_requested"
    | "rejected";
  detail: string;
}

export interface SessionState {
  persona: PersonaId;
  phase: Phase;
  content: WorksheetContent;
  /** Index into content.problems for the problem being worked on */
  currentProblemIndex: number;
  attempts: Attempt[];
  confusions: string[];
  hintTopics: string[];
  events: SessionEvent[];
}
