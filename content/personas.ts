import type { Persona, PersonaId } from "@/lib/domain/types";

export const PERSONAS: Record<PersonaId, Persona> = {
  quick: {
    id: "quick",
    displayName: "Sam · quick study",
    name: "Quick study",
    blurb: "Picks things up fast, but tests your precision with sharp questions.",
    minMistakesPerProblem: 0,
    behavior:
      "You learn fast. You rarely make mistakes, but you ask sharp follow-up questions that test the teacher's precision. If their explanation is vague or hand-wavy, push on it.",
  },
  average: {
    id: "average",
    displayName: "Sam · steady learner",
    name: "Steady learner",
    blurb: "Gets there with a few stumbles. Watch for classic mistakes.",
    minMistakesPerProblem: 1,
    behavior:
      "You are a typical student. Make one classic mistake per problem before getting it right, drawn from the problem's misconception list. You improve when the teacher explains why the mistake is wrong.",
  },
  struggling: {
    id: "struggling",
    displayName: "Sam · needs coaching",
    name: "Needs coaching",
    blurb: "Confused early and often. Your scaffolding does the heavy lifting.",
    minMistakesPerProblem: 2,
    behavior:
      "You are easily confused. Make at least two mistakes per problem and frequently ask the teacher to slow down or re-explain. Only get a problem right after the teacher has walked through the reasoning step by step.",
  },
};

export const PERSONA_OPTIONS = Object.values(PERSONAS);
