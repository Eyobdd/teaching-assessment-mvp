import { describe, expect, it } from "vitest";
import {
  advanceProblem,
  applyToolCall,
  canAdvanceProblem,
  createSession,
  GOAL_CONFIDENCE_DELTA,
  openWorksheet,
  studentUnderstands,
} from "./session";
import type { SessionState, StudentToolCall } from "./types";

function apply(state: SessionState, ...calls: StudentToolCall[]): SessionState {
  return calls.reduce((s, c) => applyToolCall(s, c), state);
}

function inWorksheetPhase(): SessionState {
  return openWorksheet(
    apply(
      createSession("average"),
      { tool: "declare_understanding", understood: true },
    ),
  );
}

describe("session lifecycle", () => {
  it("starts in briefing with the chosen persona and the power-rule worksheet", () => {
    const s = createSession("struggling");
    expect(s.phase).toBe("briefing");
    expect(s.persona).toBe("struggling");
    expect(s.content.problems.length).toBeGreaterThanOrEqual(3);
  });

  it("never moves phases backward when a teacher command is repeated", () => {
    const s = openWorksheet(inWorksheetPhase());
    expect(s.phase).toBe("worksheet");
  });
});

describe("comprehension check", () => {
  it("records confusion when the student does not understand", () => {
    const s = apply(
      createSession("average"),
      {
        tool: "declare_understanding",
        understood: false,
        confusion: "Why does the exponent drop by one?",
      },
    );
    expect(s.confusions).toContain("Why does the exponent drop by one?");
    expect(s.phase).toBe("briefing");
  });

  it("blocks the worksheet until the student declares understanding", () => {
    const s = openWorksheet(createSession("average"));
    expect(s.phase).toBe("comprehension");
  });

  it("uses the student's latest comprehension signal", () => {
    const s = apply(
      createSession("average"),
      { tool: "declare_understanding", understood: true },
      {
        tool: "declare_understanding",
        understood: false,
        confusion: "I lost the exponent step.",
      },
    );

    expect(studentUnderstands(s)).toBe(false);
    expect(openWorksheet(s).phase).toBe("comprehension");
  });

  it("lets the teacher open the worksheet after Sam understands", () => {
    const s = apply(createSession("average"), {
      tool: "declare_understanding",
      understood: true,
    });

    expect(s.phase).toBe("briefing");
    expect(openWorksheet(s).phase).toBe("worksheet");
  });
});

describe("worksheet attempts", () => {
  it("records a correct attempt without moving to the next problem", () => {
    const s0 = inWorksheetPhase();
    const p0 = s0.content.problems[0];
    const s = apply(s0, {
      tool: "write_attempt",
      problemId: p0.id,
      answer: p0.answer,
    });
    expect(s.attempts).toEqual([
      { problemId: p0.id, answer: p0.answer, correct: true },
    ]);
    expect(s.currentProblemIndex).toBe(0);
    expect(canAdvanceProblem(s)).toBe(true);
  });

  it("moves to the next problem only after teacher confirmation", () => {
    const s0 = inWorksheetPhase();
    const p0 = s0.content.problems[0];
    const answered = apply(s0, {
      tool: "write_attempt",
      problemId: p0.id,
      answer: p0.answer,
    });

    const advanced = advanceProblem(answered);
    expect(advanced.currentProblemIndex).toBe(1);
    expect(advanced.phase).toBe("worksheet");
  });

  it("keeps the current problem after a wrong attempt", () => {
    const s0 = inWorksheetPhase();
    const p0 = s0.content.problems[0];
    const s = apply(s0, {
      tool: "write_attempt",
      problemId: p0.id,
      answer: "definitely wrong",
    });
    expect(s.attempts[0].correct).toBe(false);
    expect(s.currentProblemIndex).toBe(0);
    expect(canAdvanceProblem(s)).toBe(false);
    expect(advanceProblem(s).currentProblemIndex).toBe(0);
  });

  it("accepts formatting variations of a correct answer", () => {
    const s0 = inWorksheetPhase();
    const p0 = s0.content.problems[0]; // answer "3x^2"
    for (const variant of ["3x^2", "3 x^2", "3*x^2", "3X^2", "3x²"]) {
      const s = apply(s0, {
        tool: "write_attempt",
        problemId: p0.id,
        answer: variant,
      });
      expect(s.attempts[0].correct, `variant: ${variant}`).toBe(true);
    }
  });

  it("ignores attempts outside the worksheet phase", () => {
    const s = apply(createSession("average"), {
      tool: "write_attempt",
      problemId: "p1",
      answer: "3x^2",
    });
    expect(s.attempts).toHaveLength(0);
    expect(s.events.at(-1)?.kind).toBe("rejected");
  });

  it("wraps up only after the teacher confirms the solved last problem", () => {
    let s = inWorksheetPhase();
    for (const [index, p] of s.content.problems.entries()) {
      s = apply(s, { tool: "write_attempt", problemId: p.id, answer: p.answer });
      expect(s.phase).toBe("worksheet");
      if (index < s.content.problems.length - 1) {
        s = advanceProblem(s);
      }
    }

    expect(s.phase).toBe("worksheet");
    expect(advanceProblem(s).phase).toBe("wrap_up");
  });
});

describe("hints", () => {
  it("collects topics the student still needs taught", () => {
    const s = apply(
      inWorksheetPhase(),
      { tool: "request_hint_topic", topic: "coefficients" },
      { tool: "request_hint_topic", topic: "negative exponents" },
    );
    expect(s.hintTopics).toEqual(["coefficients", "negative exponents"]);
  });
});

describe("learning goals", () => {
  it("seeds a deterministic mastery profile for the persona", () => {
    const a = createSession("average", 42);
    const b = createSession("average", 42);
    expect(a.goalProfile).toEqual(b.goalProfile);
    expect(a.goalProfile).toHaveLength(a.content.goals.length);
    expect(a.goalProfile.every((entry) => entry.interaction === "unobserved")).toBe(
      true,
    );
    expect(a.goalProfile.every((entry) => entry.confidence >= 0)).toBe(true);
  });

  it("blocks advancement while a goal is surfaced and unblocks after resolve", () => {
    const s0 = inWorksheetPhase();
    const p0 = s0.content.problems[0];
    const answered = apply(s0, {
      tool: "write_attempt",
      problemId: p0.id,
      answer: p0.answer,
    });
    expect(canAdvanceProblem(answered)).toBe(true);

    const surfaced = apply(answered, {
      tool: "surface_goal",
      goalId: "why-power-rule",
      confusion: "Why does that work?",
    });
    expect(canAdvanceProblem(surfaced)).toBe(false);
    expect(advanceProblem(surfaced).currentProblemIndex).toBe(0);

    const resolved = apply(surfaced, {
      tool: "resolve_goal",
      goalId: "why-power-rule",
    });
    expect(canAdvanceProblem(resolved)).toBe(true);
    expect(advanceProblem(resolved).currentProblemIndex).toBe(1);
  });

  it("lets teachers resolve an unobserved goal they checked proactively", () => {
    const s = apply(createSession("average", 7), {
      tool: "resolve_goal",
      goalId: "what-is-a-derivative",
    });
    const entry = s.goalProfile.find(
      (item) => item.goalId === "what-is-a-derivative",
    );
    expect(entry?.interaction).toBe("resolved");
    expect(s.events.at(-1)?.kind).toBe("goal_confidence_changed");
  });

  it("rejects declaring understanding while a goal is still surfaced", () => {
    const s = apply(
      createSession("average", 9),
      {
        tool: "surface_goal",
        goalId: "bring-exponent-down",
        confusion: "Where does the 3 go?",
      },
      { tool: "declare_understanding", understood: true },
    );
    expect(s.events.at(-1)?.kind).toBe("rejected");
    expect(studentUnderstands(s)).toBe(false);
  });

  it("records typed evidence and clamps confidence changes", () => {
    const initial = createSession("average", 7);
    const before = initial.goalProfile.find(
      (entry) => entry.goalId === "bring-exponent-down",
    )!;
    const surfaced = apply(initial, {
      tool: "surface_goal",
      goalId: before.goalId,
      evidence: "The teacher skipped why the exponent becomes a coefficient.",
    });
    const afterSurface = surfaced.goalProfile.find(
      (entry) => entry.goalId === before.goalId,
    )!;
    expect(afterSurface.confidence).toBe(
      Math.max(0, before.confidence + GOAL_CONFIDENCE_DELTA.surfaced),
    );
    expect(surfaced.events.at(-1)).toMatchObject({
      kind: "goal_confidence_changed",
      data: {
        goalId: before.goalId,
        from: before.confidence,
        to: afterSurface.confidence,
        evidence: "The teacher skipped why the exponent becomes a coefficient.",
        phase: "briefing",
      },
    });

    const resolved = apply(surfaced, {
      tool: "resolve_goal",
      goalId: before.goalId,
      evidence: "The teacher connected the exponent to repeated multiplication.",
    });
    expect(
      resolved.goalProfile.find((entry) => entry.goalId === before.goalId)
        ?.confidence,
    ).toBeCloseTo(
      Math.min(1, afterSurface.confidence + GOAL_CONFIDENCE_DELTA.resolved),
    );
  });

  it("re-surfaces a resolved goal, lowers confidence, and restores blocking", () => {
    const initial = inWorksheetPhase();
    const resolved = apply(initial, {
      tool: "resolve_goal",
      goalId: "bring-exponent-down",
    });
    const resolvedConfidence = resolved.goalProfile.find(
      (entry) => entry.goalId === "bring-exponent-down",
    )!.confidence;

    const regressed = apply(resolved, {
      tool: "surface_goal",
      goalId: "bring-exponent-down",
      confusion: "I thought the exponent stayed on the x.",
    });
    const entry = regressed.goalProfile.find(
      (item) => item.goalId === "bring-exponent-down",
    )!;
    expect(entry.interaction).toBe("surfaced");
    expect(entry.confidence).toBeLessThan(resolvedConfidence);
    expect(canAdvanceProblem(regressed)).toBe(false);
    expect(regressed.events.at(-1)?.data?.problemId).toBe("p1");
  });

  it("does not repeatedly change confidence for duplicate goal calls", () => {
    const once = apply(createSession("average", 12), {
      tool: "surface_goal",
      goalId: "reduce-exponent",
    });
    const confidence = once.goalProfile.find(
      (entry) => entry.goalId === "reduce-exponent",
    )!.confidence;
    const twice = apply(once, {
      tool: "surface_goal",
      goalId: "reduce-exponent",
    });

    expect(
      twice.goalProfile.find((entry) => entry.goalId === "reduce-exponent")
        ?.confidence,
    ).toBe(confidence);
    expect(twice.events.at(-1)?.kind).toBe("rejected");
  });
});
