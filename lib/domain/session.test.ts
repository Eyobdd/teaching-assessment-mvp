import { describe, expect, it } from "vitest";
import {
  advanceProblem,
  applyToolCall,
  canAdvanceProblem,
  createSession,
  openWorksheet,
  studentUnderstands,
} from "./session";
import type { SessionState, StudentToolCall } from "./types";

function apply(state: SessionState, ...calls: StudentToolCall[]): SessionState {
  return calls.reduce((s, c) => applyToolCall(s, c), state);
}

function inWorksheetPhase(): SessionState {
  return apply(
    createSession("average"),
    { tool: "set_phase", phase: "comprehension" },
    { tool: "declare_understanding", understood: true },
    { tool: "set_phase", phase: "worksheet" },
  );
}

describe("session lifecycle", () => {
  it("starts in briefing with the chosen persona and the power-rule worksheet", () => {
    const s = createSession("struggling");
    expect(s.phase).toBe("briefing");
    expect(s.persona).toBe("struggling");
    expect(s.content.problems.length).toBeGreaterThanOrEqual(3);
  });

  it("advances phases forward", () => {
    const s = apply(createSession("average"), {
      tool: "set_phase",
      phase: "comprehension",
    });
    expect(s.phase).toBe("comprehension");
  });

  it("never moves phases backward", () => {
    const s = apply(
      inWorksheetPhase(),
      { tool: "set_phase", phase: "briefing" },
    );
    expect(s.phase).toBe("worksheet");
  });
});

describe("comprehension check", () => {
  it("records confusion when the student does not understand", () => {
    const s = apply(
      createSession("average"),
      { tool: "set_phase", phase: "comprehension" },
      {
        tool: "declare_understanding",
        understood: false,
        confusion: "Why does the exponent drop by one?",
      },
    );
    expect(s.confusions).toContain("Why does the exponent drop by one?");
    expect(s.phase).toBe("comprehension");
  });

  it("blocks the worksheet until the student declares understanding", () => {
    const s = apply(
      createSession("average"),
      { tool: "set_phase", phase: "comprehension" },
      { tool: "set_phase", phase: "worksheet" },
    );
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
