import { describe, expect, it } from "vitest";
import { applyToolCall, createSession } from "./session";
import { buildAssessmentPrompt } from "./rubric";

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
