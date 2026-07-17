import type {
  GoalMastery,
  GoalProfileEntry,
  LearningGoal,
  PersonaId,
} from "./types";

/** Tiny deterministic PRNG so the same seed always yields the same mastery profile. */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pickMastery(
  rand: () => number,
  weights: Record<GoalMastery, number>,
): GoalMastery {
  const total = weights.secure + weights.fragile + weights.misconception;
  let roll = rand() * total;
  if (roll < weights.secure) return "secure";
  roll -= weights.secure;
  if (roll < weights.fragile) return "fragile";
  return "misconception";
}

const PERSONA_WEIGHTS: Record<
  PersonaId,
  { primary: Record<GoalMastery, number>; secondary: Record<GoalMastery, number> }
> = {
  quick: {
    primary: { secure: 0.7, fragile: 0.25, misconception: 0.05 },
    secondary: { secure: 0.55, fragile: 0.35, misconception: 0.1 },
  },
  average: {
    primary: { secure: 0.25, fragile: 0.5, misconception: 0.25 },
    secondary: { secure: 0.2, fragile: 0.4, misconception: 0.4 },
  },
  struggling: {
    primary: { secure: 0.05, fragile: 0.35, misconception: 0.6 },
    secondary: { secure: 0.05, fragile: 0.3, misconception: 0.65 },
  },
};

export const MASTERY_INITIAL_CONFIDENCE: Record<GoalMastery, number> = {
  secure: 0.85,
  fragile: 0.4,
  misconception: 0.15,
};

export function seedGoalProfile(
  goals: LearningGoal[],
  persona: PersonaId,
  seed: number,
): GoalProfileEntry[] {
  const rand = mulberry32(seed);
  const weights = PERSONA_WEIGHTS[persona];
  return goals.map((goal) => {
    const mastery = pickMastery(
      rand,
      goal.tier === "primary" ? weights.primary : weights.secondary,
    );
    return {
      goalId: goal.id,
      mastery,
      interaction: "unobserved",
      confidence: MASTERY_INITIAL_CONFIDENCE[mastery],
    };
  });
}

export function findGoal(
  goals: LearningGoal[],
  goalId: string,
): LearningGoal | undefined {
  return goals.find((goal) => goal.id === goalId);
}

export function findGoalEntry(
  profile: GoalProfileEntry[],
  goalId: string,
): GoalProfileEntry | undefined {
  return profile.find((entry) => entry.goalId === goalId);
}
