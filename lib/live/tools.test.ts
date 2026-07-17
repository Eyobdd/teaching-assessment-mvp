import { describe, expect, it } from "vitest";
import { parseToolCall } from "./tools";

describe("parseToolCall (model boundary)", () => {
  it("parses each student tool into a domain call", () => {
    expect(parseToolCall("set_phase", { phase: "worksheet" })).toEqual({
      tool: "set_phase",
      phase: "worksheet",
    });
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
  });

  it("rejects unknown tools and malformed arguments", () => {
    expect(parseToolCall("rm_rf", {})).toBeNull();
    expect(parseToolCall("set_phase", { phase: "recess" })).toBeNull();
    expect(parseToolCall("write_attempt", { problemId: "p1" })).toBeNull();
    expect(parseToolCall("declare_understanding", {})).toBeNull();
  });
});
