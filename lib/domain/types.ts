export type PersonaId = "quick" | "average" | "struggling";

export type Phase = "briefing" | "comprehension" | "worksheet" | "wrap_up";

export type GoalTier = "primary" | "secondary";

export type GoalInteractionState = "unobserved" | "surfaced" | "resolved";

export type GoalMastery = "secure" | "fragile" | "misconception";

export interface LearningGoal {
  id: string;
  tier: GoalTier;
  label: string;
  description: string;
  relatedProblemIds?: string[];
}

export interface GoalProfileEntry {
  goalId: string;
  mastery: GoalMastery;
  interaction: GoalInteractionState;
  /** Mutable estimate from 0–1. Mastery remains the immutable session seed. */
  confidence: number;
}

export interface Problem {
  id: string;
  prompt: string;
  /** Canonical correct answer, e.g. "3x^2" */
  answer: string;
  /** Misconceptions the student persona may act out on this problem */
  misconceptions: string[];
}

export interface LessonSectionCopy {
  headline?: string;
  prompt: string;
}

export interface WorksheetContent {
  id: string;
  title: string;
  subject: string;
  lobby: {
    summary: string;
    durationMinutes: number;
  };
  sections: {
    explain: LessonSectionCopy & { headline: string };
    practice: LessonSectionCopy;
    reflect: LessonSectionCopy & { headline: string };
  };
  goals: LearningGoal[];
  problems: Problem[];
}

export interface Persona {
  id: PersonaId;
  displayName: string;
  name: string;
  blurb: string;
  /** How many wrong attempts the student makes before it can get a problem right */
  minMistakesPerProblem: number;
  /** Prompt fragment describing how this student behaves */
  behavior: string;
}

export type StudentToolCall =
  | { tool: "write_attempt"; problemId: string; answer: string }
  | { tool: "declare_understanding"; understood: boolean; confusion?: string }
  | { tool: "request_hint_topic"; topic: string }
  | { tool: "surface_goal"; goalId: string; confusion?: string; evidence?: string }
  | { tool: "resolve_goal"; goalId: string; evidence?: string };

export interface Attempt {
  problemId: string;
  answer: string;
  correct: boolean;
}

export interface GoalConfidenceEventData {
  goalId: string;
  from: number;
  to: number;
  evidence?: string;
  phase: Phase;
  problemId?: string;
}

export interface SessionEvent {
  at: number;
  kind:
    | "phase_changed"
    | "problem_advanced"
    | "attempt_written"
    | "understanding_declared"
    | "hint_requested"
    | "goal_surfaced"
    | "goal_resolved"
    | "goal_confidence_changed"
    | "rejected";
  detail: string;
  /** Present for goal_confidence_changed; kept typed instead of encoded in detail. */
  data?: GoalConfidenceEventData;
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
  /** Seed that produced goalMastery for this attempt */
  goalSeed: number;
  goalProfile: GoalProfileEntry[];
  events: SessionEvent[];
}
