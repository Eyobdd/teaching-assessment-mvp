import type { SessionState } from "./types";
import type { TranscriptEntry } from "@/lib/live/useLiveSession";

export const RUBRIC_DIMENSIONS = [
  { id: "conceptualClarity", label: "Conceptual clarity" },
  { id: "responsivenessToConfusion", label: "Responsiveness to confusion" },
  { id: "scaffolding", label: "Scaffolding" },
  { id: "precision", label: "Precision & math language" },
  { id: "diagnosisOfMistakes", label: "Diagnosis of mistakes" },
] as const;

export type RubricDimensionId = (typeof RUBRIC_DIMENSIONS)[number]["id"];

export interface TeachingAssessment {
  scores: Record<RubricDimensionId, number>;
  summary: string;
  strengths: string[];
  gaps: string[];
  reteach: string[];
}

export interface AssessmentRequest {
  transcript: TranscriptEntry[];
  session: Pick<
    SessionState,
    "persona" | "phase" | "attempts" | "confusions" | "hintTopics" | "events"
  >;
}

export function buildAssessmentPrompt(req: AssessmentRequest): string {
  const dialogue = req.transcript
    .map((t) => `${t.role === "teacher" ? "TEACHER" : "STUDENT"}: ${t.text}`)
    .join("\n");
  const attempts = req.session.attempts
    .map((a) => `${a.problemId}: "${a.answer}" (${a.correct ? "correct" : "wrong"})`)
    .join("\n");

  return `You are an expert teaching coach. A teacher just ran a tutoring session teaching the power rule (Calculus I) to a simulated student (persona: ${req.session.persona}). Assess the TEACHER, not the student.

## Session transcript
${dialogue || "(no transcript captured)"}

## Worksheet attempts by the student
${attempts || "(none)"}

## Session event log (tool actions, in order)
${req.session.events.map((e) => `${e.kind}: ${e.detail}`).join("\n") || "(none)"}

## Confusions the student raised
${req.session.confusions.join("; ") || "(none)"}

## Topics the student flagged as untaught
${req.session.hintTopics.join("; ") || "(none)"}

## Final phase reached
${req.session.phase}

Score the teacher 1-5 on each rubric dimension:
- conceptualClarity: was the core idea explained accurately and clearly?
- responsivenessToConfusion: did they notice and address the student's confusion, or plow ahead?
- scaffolding: did they break problems into steps and build on prior understanding?
- precision: correct, precise mathematical language?
- diagnosisOfMistakes: when the student erred, did they identify WHY and correct the underlying misconception?

Be strict: 3 is competent, 5 is exceptional. If the session ended early or the teacher barely spoke, score what you saw and say so in the summary. Give concrete, quotable evidence in strengths/gaps where possible.`;
}

export function parseAssessment(raw: unknown): TeachingAssessment | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const scores = o.scores as Record<string, unknown> | undefined;
  if (!scores) return null;
  for (const dim of RUBRIC_DIMENSIONS) {
    if (typeof scores[dim.id] !== "number") return null;
  }
  const strArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
  return {
    scores: Object.fromEntries(
      RUBRIC_DIMENSIONS.map((d) => [d.id, scores[d.id] as number]),
    ) as TeachingAssessment["scores"],
    summary: typeof o.summary === "string" ? o.summary : "",
    strengths: strArray(o.strengths),
    gaps: strArray(o.gaps),
    reteach: strArray(o.reteach),
  };
}
