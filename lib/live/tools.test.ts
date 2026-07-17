import { describe, expect, it } from "vitest";
import { parseToolCall } from "./tools";

describe("parseToolCall (model boundary)", () => {
  it("parses each student tool into a domain call", () => {
    expect(
      parseToolCall("write_attempt", { problemId: "p1", answer: "3x^2" }),
    ).toEqual({ tool: "write_attempt", problemId: "p1", answer: "3x^2" });
    expect(
      parseToolCall("declare_understanding", { understood: false, confusion: "why?" }),
    ).toEqual({ tool: "declare_understanding", understood: false, confusion: "why?" });
    expect(parseToolCall("request_hint_topic", { topic: "exponents" })).toEqual({
      tool: "request_hint_topic",
      topic: "exponents",
    });
    expect(
      parseToolCall("surface_goal", {
        goalId: "bring-exponent-down",
        confusion: "where does the 3 come from?",
        evidence: "The explanation skipped the coefficient step.",
      }),
    ).toEqual({
      tool: "surface_goal",
      goalId: "bring-exponent-down",
      confusion: "where does the 3 come from?",
      evidence: "The explanation skipped the coefficient step.",
    });
    expect(
      parseToolCall("resolve_goal", {
        goalId: "reduce-exponent",
        evidence: "The teacher used x cubed as a concrete example.",
      }),
    ).toEqual({
      tool: "resolve_goal",
      goalId: "reduce-exponent",
      evidence: "The teacher used x cubed as a concrete example.",
    });
  });

  it("keeps legacy goal calls valid when evidence is omitted", () => {
    expect(parseToolCall("surface_goal", { goalId: "bring-exponent-down" })).toEqual({
      tool: "surface_goal",
      goalId: "bring-exponent-down",
      confusion: undefined,
      evidence: undefined,
    });
    expect(parseToolCall("resolve_goal", { goalId: "reduce-exponent" })).toEqual({
      tool: "resolve_goal",
      goalId: "reduce-exponent",
      evidence: undefined,
    });
  });

  it("rejects unknown tools and malformed arguments", () => {
    expect(parseToolCall("rm_rf", {})).toBeNull();
    expect(parseToolCall("write_attempt", { problemId: "p1" })).toBeNull();
    expect(parseToolCall("declare_understanding", {})).toBeNull();
  });
});
