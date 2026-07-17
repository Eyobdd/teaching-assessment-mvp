import type { SessionState } from "./types";
import type { TranscriptEntry } from "@/lib/live/useLiveSession";
import { goalConfidenceTrajectory } from "./progress";

export const RUBRIC_DIMENSIONS = [
  { id: "conceptualClarity", label: "Conceptual clarity" },
  { id: "responsivenessToConfusion", label: "Responsiveness to confusion" },
  { id: "scaffolding", label: "Scaffolding" },
  { id: "precision", label: "Precision & math language" },
  { id: "diagnosisOfMistakes", label: "Diagnosis of mistakes" },
  { id: "gapCoverage", label: "Gap discovery & follow-through" },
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
    | "persona"
    | "phase"
    | "attempts"
    | "confusions"
    | "hintTopics"
    | "goalProfile"
    | "events"
    | "content"
  >;
}

export function buildAssessmentPrompt(req: AssessmentRequest): string {
  const dialogue = req.transcript
    .map((t) => `${t.role === "teacher" ? "TEACHER" : "STUDENT"}: ${t.text}`)
    .join("\n");
  const attempts = req.session.attempts
    .map((a) => `${a.problemId}: "${a.answer}" (${a.correct ? "correct" : "wrong"})`)
    .join("\n");
  const goals = req.session.content.goals
    .map((goal) => {
      const entry = req.session.goalProfile.find((item) => item.goalId === goal.id);
      return `${goal.id} [${goal.tier}] ${goal.label} | mastery seed: ${entry?.mastery ?? "?"} | final confidence: ${entry?.confidence?.toFixed(2) ?? "?"} | final state: ${entry?.interaction ?? "?"}`;
    })
    .join("\n");
  const trajectory = goalConfidenceTrajectory(req.session)
    .map((event) => {
      const context = [
        `phase=${event.phase}`,
        event.problemId ? `problem=${event.problemId}` : null,
        event.evidence ? `evidence="${event.evidence}"` : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `${event.goalId}: ${event.from.toFixed(2)} → ${event.to.toFixed(2)} (${context})`;
    })
    .join("\n");

  return `You are an expert teaching coach. A teacher just ran a tutoring session teaching "${req.session.content.title}" (${req.session.content.subject}) to a simulated student (persona: ${req.session.persona}). Assess the TEACHER, not the student.

## Session transcript
${dialogue || "(no transcript captured)"}

## Worksheet attempts by the student
${attempts || "(none)"}

## Learning goals and final interaction states
${goals || "(none)"}

## Confidence trajectory
${trajectory || "(no goal-specific evidence recorded)"}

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
- gapCoverage: how well did they discover and follow through on learning gaps?

Critical scoring rules for gapCoverage and related commentary:
- Do NOT penalize goals that stayed unobserved. If a secondary gap never came up, say so neutrally and do not treat it as a teaching failure.
- DO penalize goals that were surfaced (student confusion became visible) and left unresolved.
- DO reward teachers who notice fragile understanding, ask confirmatory questions, and resolve goals.
- Extra credit evidence: resolving a goal that was still unobserved because the teacher proactively checked a prerequisite.
- Reward confidence that remains durable after later explanations; flag regressions that were surfaced and not repaired.
- Confidence is supporting evidence, not a substitute for completing every worksheet problem.

Be strict: 3 is competent, 5 is exceptional. If the session ended early or the teacher barely spoke, score what you saw and say so in the summary. Give concrete, quotable evidence in strengths/gaps where possible.`;
}

function asScore(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.min(5, Math.max(1, Math.round(n)));
}

export function parseAssessment(raw: unknown): TeachingAssessment | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const scores = o.scores as Record<string, unknown> | undefined;
  if (!scores) return null;
  const parsedScores = {} as TeachingAssessment["scores"];
  for (const dim of RUBRIC_DIMENSIONS) {
    const score = asScore(scores[dim.id]);
    if (score === null) return null;
    parsedScores[dim.id] = score;
  }
  const strArray = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
  return {
    scores: parsedScores,
    summary: typeof o.summary === "string" ? o.summary : "",
    strengths: strArray(o.strengths),
    gaps: strArray(o.gaps),
    reteach: strArray(o.reteach),
  };
}
