import { z } from "zod";
import type { WorksheetContent } from "@/lib/domain/types";

const nonEmpty = z.string().trim().min(1);
const id = nonEmpty.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
  message: "Use lowercase kebab-case ids",
});

const sectionSchema = z
  .object({
    headline: nonEmpty.optional(),
    prompt: nonEmpty,
  })
  .strict();

export const lessonSchema = z
  .object({
    id,
    title: nonEmpty,
    subject: nonEmpty,
    lobby: z
      .object({
        summary: nonEmpty,
        durationMinutes: z.number().int().positive(),
      })
      .strict(),
    sections: z
      .object({
        explain: sectionSchema.extend({ headline: nonEmpty }),
        practice: sectionSchema,
        reflect: sectionSchema.extend({ headline: nonEmpty }),
      })
      .strict(),
    goals: z
      .array(
        z
          .object({
            id,
            tier: z.enum(["primary", "secondary"]),
            label: nonEmpty,
            description: nonEmpty,
            relatedProblemIds: z.array(id).min(1).optional(),
          })
          .strict(),
      )
      .min(1),
    problems: z
      .array(
        z
          .object({
            id,
            prompt: nonEmpty,
            answer: nonEmpty,
            misconceptions: z.array(nonEmpty).min(1),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .superRefine((lesson, context) => {
    const goalIds = new Set<string>();
    for (const [index, goal] of lesson.goals.entries()) {
      if (goalIds.has(goal.id)) {
        context.addIssue({
          code: "custom",
          message: `Duplicate goal id: ${goal.id}`,
          path: ["goals", index, "id"],
        });
      }
      goalIds.add(goal.id);
    }

    const problemIds = new Set<string>();
    for (const [index, problem] of lesson.problems.entries()) {
      if (problemIds.has(problem.id)) {
        context.addIssue({
          code: "custom",
          message: `Duplicate problem id: ${problem.id}`,
          path: ["problems", index, "id"],
        });
      }
      problemIds.add(problem.id);
    }

    for (const [goalIndex, goal] of lesson.goals.entries()) {
      for (const [problemIndex, problemId] of (
        goal.relatedProblemIds ?? []
      ).entries()) {
        if (!problemIds.has(problemId)) {
          context.addIssue({
            code: "custom",
            message: `Unknown related problem id: ${problemId}`,
            path: [
              "goals",
              goalIndex,
              "relatedProblemIds",
              problemIndex,
            ],
          });
        }
      }
    }
  });

export function parseLesson(input: unknown): WorksheetContent {
  return lessonSchema.parse(input) satisfies WorksheetContent;
}
