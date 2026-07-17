import { describe, expect, it } from "vitest";
import { applyToolCall, createSession } from "./session";
import {
  conceptualProgress,
  goalConfidenceTrajectory,
  questionProgress,
} from "./progress";

describe("questionProgress", () => {
  it("counts each correctly answered lesson problem once", () => {
    const initial = createSession("average", 4);
    const state = {
      ...initial,
      attempts: [
        { problemId: "p1", answer: "wrong", correct: false },
        { problemId: "p1", answer: "3x^2", correct: true },
        { problemId: "p1", answer: "3x^2", correct: true },
        { problemId: "outside", answer: "1", correct: true },
      ],
    };
    expect(questionProgress(state)).toBe(1 / state.content.problems.length);
  });

  it("is zero-safe for lessons without problems", () => {
    const state = createSession("average", 4);
    expect(
      questionProgress({
        ...state,
        content: { ...state.content, problems: [] },
      }),
    ).toBe(0);
  });
});

describe("conceptualProgress", () => {
  it("starts empty despite latent seeded confidence", () => {
    expect(conceptualProgress(createSession("quick", 2))).toBe(0);
  });

  it("uses observed primary goals and excludes secondary goals", () => {
    const initial = createSession("average", 2);
    const resolvedPrimary = applyToolCall(initial, {
      tool: "resolve_goal",
      goalId: "bring-exponent-down",
      evidence: "Teacher checked the coefficient step.",
    });
    const afterSecondary = applyToolCall(resolvedPrimary, {
      tool: "resolve_goal",
      goalId: "why-power-rule",
    });
    expect(conceptualProgress(afterSecondary)).toBe(
      conceptualProgress(resolvedPrimary),
    );
    expect(conceptualProgress(afterSecondary)).toBeGreaterThan(
      questionProgress(afterSecondary),
    );
  });

  it("falls when later confusion re-surfaces a resolved primary goal", () => {
    const resolved = applyToolCall(createSession("average", 2), {
      tool: "resolve_goal",
      goalId: "bring-exponent-down",
    });
    const beforeRegression = conceptualProgress(resolved);
    const regressed = applyToolCall(resolved, {
      tool: "surface_goal",
      goalId: "bring-exponent-down",
      evidence: "A later explanation made the coefficient unclear.",
    });
    expect(conceptualProgress(regressed)).toBeLessThan(beforeRegression);
    expect(goalConfidenceTrajectory(regressed)).toHaveLength(2);
  });

  it("is zero-safe for lessons without primary goals", () => {
    const state = createSession("average", 4);
    expect(
      conceptualProgress({
        ...state,
        content: { ...state.content, goals: [] },
        goalProfile: [],
      }),
    ).toBe(0);
  });
});
