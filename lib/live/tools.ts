import { Type, type FunctionDeclaration } from "@google/genai";
import type { StudentToolCall } from "@/lib/domain/types";

export const STUDENT_TOOLS: FunctionDeclaration[] = [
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
      "After the teacher's high-level explanation, declare whether you understood it. If not, include your specific confusion. Do not declare understood while any surfaced goals are still open.",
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
      "Record a free-form topic you still need the teacher to explain. Prefer surface_goal when the gap matches a known goal id.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING },
      },
      required: ["topic"],
    },
  },
  {
    name: "surface_goal",
    description:
      "Mark a learning goal as discovered/confused. Call this when a primary or secondary goal comes up and you do not securely understand it, or when the teacher's explanation exposes a gap. This blocks lesson progress until resolve_goal is called.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        goalId: {
          type: Type.STRING,
          description: "Exact goal id from the goal list",
        },
        confusion: {
          type: Type.STRING,
          description: "Optional short confused question to ask out loud",
        },
        evidence: {
          type: Type.STRING,
          description:
            "Optional short observation showing what the teacher said or what remains unclear",
        },
      },
      required: ["goalId"],
    },
  },
  {
    name: "resolve_goal",
    description:
      "Mark a goal as addressed after the teacher has clearly explained it and you now understand. Call this for both previously surfaced goals and goals the teacher proactively covered before you named them.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        goalId: {
          type: Type.STRING,
          description: "Exact goal id from the goal list",
        },
        evidence: {
          type: Type.STRING,
          description:
            "Optional short observation showing why you now understand the goal",
        },
      },
      required: ["goalId"],
    },
  },
];

export function parseToolCall(
  name: string | undefined,
  args: Record<string, unknown> | undefined,
): StudentToolCall | null {
  const a = args ?? {};
  switch (name) {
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
    case "surface_goal":
      if (typeof a.goalId === "string") {
        return {
          tool: "surface_goal",
          goalId: a.goalId,
          confusion: typeof a.confusion === "string" ? a.confusion : undefined,
          evidence: typeof a.evidence === "string" ? a.evidence : undefined,
        };
      }
      return null;
    case "resolve_goal":
      if (typeof a.goalId === "string") {
        return {
          tool: "resolve_goal",
          goalId: a.goalId,
          evidence: typeof a.evidence === "string" ? a.evidence : undefined,
        };
      }
      return null;
    default:
      return null;
  }
}
