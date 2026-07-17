import { describe, expect, it } from "vitest";
import { applyToolCall, createSession } from "./session";
import { buildAssessmentPrompt, parseAssessment } from "./rubric";

describe("buildAssessmentPrompt", () => {
  it("includes confidence evidence and regression guidance", () => {
    const initial = createSession("average", 5);
    const surfaced = applyToolCall(initial, {
      tool: "surface_goal",
      goalId: "bring-exponent-down",
      evidence: "The teacher did not explain where the coefficient came from.",
    });
    const resolved = applyToolCall(surfaced, {
      tool: "resolve_goal",
      goalId: "bring-exponent-down",
      evidence: "The teacher tied the coefficient to the original exponent.",
    });

    const prompt = buildAssessmentPrompt({
      transcript: [],
      session: resolved,
    });

    expect(prompt).toContain("## Confidence trajectory");
    expect(prompt).toContain(
      'evidence="The teacher tied the coefficient to the original exponent."',
    );
    expect(prompt).toContain("final confidence:");
    expect(prompt).toContain("flag regressions");
  });
});

describe("parseAssessment", () => {
  it("accepts numeric scores provided as strings", () => {
    const assessment = parseAssessment({
      scores: {
        conceptualClarity: "4",
        responsivenessToConfusion: 3,
        scaffolding: "5",
        precision: 4,
        diagnosisOfMistakes: 2,
        gapCoverage: "3",
      },
      summary: "Solid teaching.",
      strengths: ["Clear explanation"],
      gaps: [],
      reteach: ["Check prerequisites"],
    });
    expect(assessment?.scores.conceptualClarity).toBe(4);
    expect(assessment?.scores.scaffolding).toBe(5);
  });
});
