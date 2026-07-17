import type { Persona, PersonaId, WorksheetContent } from "@/lib/domain/types";

export const POWER_RULE: WorksheetContent = {
  id: "power-rule-v1",
  title: "The Power Rule",
  subject: "Calculus I",
  problems: [
    {
      id: "p1",
      prompt: "d/dx of x^3",
      answer: "3x^2",
      misconceptions: [
        "keeps the exponent the same (3x^3)",
        "drops the coefficient entirely (x^2)",
      ],
    },
    {
      id: "p2",
      prompt: "d/dx of 5x^4",
      answer: "20x^3",
      misconceptions: [
        "forgets to multiply by the old exponent (5x^3)",
        "multiplies exponents instead (5x^12)",
      ],
    },
    {
      id: "p3",
      prompt: "d/dx of x",
      answer: "1",
      misconceptions: [
        "answers 0, treating x like a constant",
        "answers x, thinking nothing changes",
      ],
    },
    {
      id: "p4",
      prompt: "d/dx of 7",
      answer: "0",
      misconceptions: [
        "answers 7, differentiating a constant to itself",
        "invents 7x from nowhere",
      ],
    },
  ],
};

export const PERSONAS: Record<PersonaId, Persona> = {
  quick: {
    id: "quick",
    displayName: "Sam · quick study",
    minMistakesPerProblem: 0,
    behavior:
      "You learn fast. You rarely make mistakes, but you ask sharp follow-up questions that test the teacher's precision. If their explanation is vague or hand-wavy, push on it.",
  },
  average: {
    id: "average",
    displayName: "Sam · steady learner",
    minMistakesPerProblem: 1,
    behavior:
      "You are a typical student. Make one classic mistake per problem before getting it right, drawn from the problem's misconception list. You improve when the teacher explains why the mistake is wrong.",
  },
  struggling: {
    id: "struggling",
    displayName: "Sam · needs coaching",
    minMistakesPerProblem: 2,
    behavior:
      "You are easily confused. Make at least two mistakes per problem and frequently ask the teacher to slow down or re-explain. Only get a problem right after the teacher has walked through the reasoning step by step.",
  },
};
