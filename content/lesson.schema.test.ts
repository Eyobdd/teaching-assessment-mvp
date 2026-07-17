import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { lessonSchema, parseLesson } from "./lesson.schema";

async function powerRuleSource() {
  const source = await readFile(
    new URL("./lessons/power-rule.yaml", import.meta.url),
    "utf8",
  );
  return parse(source);
}

describe("lessonSchema", () => {
  it("loads the authored Power Rule lesson", async () => {
    const lesson = parseLesson(await powerRuleSource());
    expect(lesson.id).toBe("power-rule-v1");
    expect(lesson.sections.explain.headline).toBe(
      "What does the power rule do?",
    );
    expect(lesson.problems).toHaveLength(4);
  });

  it("rejects duplicate ids", async () => {
    const lesson = await powerRuleSource();
    lesson.goals[1].id = lesson.goals[0].id;
    const result = lessonSchema.safeParse(lesson);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes("Duplicate goal id"))).toBe(
        true,
      );
    }
  });

  it("rejects broken goal-to-problem references", async () => {
    const lesson = await powerRuleSource();
    lesson.goals[0].relatedProblemIds = ["missing-problem"];
    const result = lessonSchema.safeParse(lesson);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(
        result.error.issues.some((issue) =>
          issue.message.includes("Unknown related problem id"),
        ),
      ).toBe(true);
    }
  });

  it("rejects empty lesson collections", async () => {
    const lesson = await powerRuleSource();
    lesson.problems = [];
    expect(lessonSchema.safeParse(lesson).success).toBe(false);
  });
});
