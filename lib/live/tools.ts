import { Type, type FunctionDeclaration } from "@google/genai";
import type { StudentToolCall } from "@/lib/domain/types";

export const STUDENT_TOOLS: FunctionDeclaration[] = [
  {
    name: "set_phase",
    description:
      "Move the session to the next phase. Phases in order: briefing, comprehension, worksheet, wrap_up. The worksheet is locked until you have declared understanding.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        phase: {
          type: Type.STRING,
          enum: ["briefing", "comprehension", "worksheet", "wrap_up"],
        },
      },
      required: ["phase"],
    },
  },
  {
    name: "write_attempt",
    description:
      "Write your answer for the current worksheet problem on the shared worksheet. Call this every time you commit to an answer out loud, including wrong ones.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        problemId: { type: Type.STRING, description: "e.g. p1" },
        answer: { type: Type.STRING, description: "e.g. 3x^2" },
      },
      required: ["problemId", "answer"],
    },
  },
  {
    name: "declare_understanding",
    description:
      "After the teacher's high-level explanation, declare whether you understood it. If not, include your specific confusion.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        understood: { type: Type.BOOLEAN },
        confusion: {
          type: Type.STRING,
          description: "Your confused question, required when understood is false",
        },
      },
      required: ["understood"],
    },
  },
  {
    name: "request_hint_topic",
    description:
      "Record a topic you still need the teacher to explain (e.g. 'coefficients'). Use when you notice a gap in what they've taught.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING },
      },
      required: ["topic"],
    },
  },
];

export function parseToolCall(
  name: string | undefined,
  args: Record<string, unknown> | undefined,
): StudentToolCall | null {
  const a = args ?? {};
  switch (name) {
    case "set_phase":
      if (
        a.phase === "briefing" ||
        a.phase === "comprehension" ||
        a.phase === "worksheet" ||
        a.phase === "wrap_up"
      ) {
        return { tool: "set_phase", phase: a.phase };
      }
      return null;
    case "write_attempt":
      if (typeof a.problemId === "string" && typeof a.answer === "string") {
        return { tool: "write_attempt", problemId: a.problemId, answer: a.answer };
      }
      return null;
    case "declare_understanding":
      if (typeof a.understood === "boolean") {
        return {
          tool: "declare_understanding",
          understood: a.understood,
          confusion: typeof a.confusion === "string" ? a.confusion : undefined,
        };
      }
      return null;
    case "request_hint_topic":
      if (typeof a.topic === "string") {
        return { tool: "request_hint_topic", topic: a.topic };
      }
      return null;
    default:
      return null;
  }
}
