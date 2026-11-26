/**
 * The coach card on Today: one kind, concrete next step worked out from what's
 * left of the day's goals. Plain rules, no AI call. Pure; see coach.test.ts.
 *
 * Tone rules from the design: never shame (going over is "a bigger day"), name
 * a specific food rather than a vague goal, and celebrate wins.
 */
import type { Goals, Nutrients } from "./types";

export type CoachTone = "tip" | "win" | "kind";

export interface CoachTip {
  tone: CoachTone;
  title: string;
  body: string;
  /** Offer to open the camera on the fridge or a menu to plan the next meal. */
  suggestPlan: boolean;
}

export interface CoachInput {
  totals: Nutrients;
  goals: Goals;
  mealCount: number;
  now: Date;
  /** Earlier days this week or so: logged days, and how many stayed within the goal. */
  recent: { logged: number; onTarget: number };
}

/** "lunch", "dinner" or "your next meal", from the time of day. */
export function nextMealName(now: Date): string {
  const hour = now.getHours();
  if (hour < 11) return "lunch";
  if (hour < 17) return "dinner";
  return "your next meal";
}

export function coachTip({ totals, goals, mealCount, now, recent }: CoachInput): CoachTip | null {
  if (mealCount === 0 || goals.calories <= 0) return null;

  const kcalLeft = Math.round(goals.calories - totals.calories);
  const proteinLeft = Math.round(goals.protein_g - totals.protein_g);

  if (kcalLeft < 0) {
    return {
      tone: "kind",
      title: "One bigger day doesn’t undo a good week.",
      body:
        recent.logged > 0
          ? `You stayed within your goal on ${recent.onTarget} of your last ${recent.logged} logged days. Tomorrow starts fresh.`
          : "Logging it honestly is what counts. Tomorrow starts fresh.",
      suggestPlan: false,
    };
  }

  if (goals.protein_g > 0 && proteinLeft <= 0) {
    return {
      tone: "win",
      title: "Protein goal reached",
      body: `${kcalLeft.toLocaleString()} kcal left for the rest of today. Nicely done.`,
      suggestPlan: false,
    };
  }

  if (proteinLeft >= 15 && kcalLeft >= 150) {
    const meal = nextMealName(now);
    return {
      tone: "tip",
      title: `${proteinLeft} g of protein to go.`,
      body:
        proteinLeft >= 35
          ? `Chicken, paneer, tofu or eggs at ${meal} would cover most of it.`
          : "Greek yogurt, dal or a glass of milk would close the gap.",
      suggestPlan: true,
    };
  }

  if (kcalLeft < 150) {
    return {
      tone: "tip",
      title: "Nearly there",
      body: `${kcalLeft} kcal left. Fruit or a cup of tea fits nicely.`,
      suggestPlan: false,
    };
  }

  return {
    tone: "tip",
    title: `${kcalLeft.toLocaleString()} kcal left`,
    body: "Your macros are on track. Keep it going.",
    suggestPlan: true,
  };
}
