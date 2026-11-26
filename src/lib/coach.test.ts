import { describe, expect, it } from "vitest";
import { coachTip, nextMealName } from "./coach";
import { aggregateByDay, loggingStreak, trailingRange } from "./periods";
import type { Goals, Meal, Nutrients } from "./types";

const goals: Goals = { calories: 2000, protein_g: 120, carbs_g: 220, fat_g: 70, fiber_g: 30 };
const totals = (n: Partial<Nutrients>): Nutrients => ({ calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0, ...n });
const afternoon = new Date(2026, 10, 27, 14, 0);
const recent = { logged: 5, onTarget: 4 };

describe("coach tip", () => {
  it("stays quiet before anything is logged", () => {
    expect(coachTip({ totals: totals({}), goals, mealCount: 0, now: afternoon, recent })).toBeNull();
  });

  it("is kind, not red, when the day goes over", () => {
    const tip = coachTip({ totals: totals({ calories: 2300, protein_g: 130 }), goals, mealCount: 3, now: afternoon, recent });
    expect(tip?.tone).toBe("kind");
    expect(tip?.body).toContain("4 of your last 5");
  });

  it("celebrates a reached protein goal", () => {
    const tip = coachTip({ totals: totals({ calories: 1500, protein_g: 125 }), goals, mealCount: 3, now: afternoon, recent });
    expect(tip).toMatchObject({ tone: "win", title: "Protein goal reached" });
    expect(tip?.body).toContain("500 kcal left");
  });

  it("names a concrete food for the protein still to go", () => {
    const tip = coachTip({ totals: totals({ calories: 900, protein_g: 40 }), goals, mealCount: 2, now: afternoon, recent });
    expect(tip?.title).toBe("80 g of protein to go.");
    expect(tip?.body).toContain("at dinner");
    expect(tip?.suggestPlan).toBe(true);
  });

  it("nudges gently near the goal", () => {
    const tip = coachTip({ totals: totals({ calories: 1920, protein_g: 110 }), goals, mealCount: 4, now: afternoon, recent });
    expect(tip?.title).toBe("Nearly there");
  });

  it("names the next meal from the time of day", () => {
    expect(nextMealName(new Date(2026, 10, 27, 8))).toBe("lunch");
    expect(nextMealName(new Date(2026, 10, 27, 13))).toBe("dinner");
    expect(nextMealName(new Date(2026, 10, 27, 20))).toBe("your next meal");
  });
});

function mealOn(day: number, calories = 500): Meal {
  return {
    id: `m${day}-${calories}`,
    loggedAt: new Date(2026, 10, day, 12).toISOString(),
    name: "Food",
    mealType: "lunch",
    calories,
    protein_g: 20,
    carbs_g: 50,
    fat_g: 15,
    fiber_g: 5,
  };
}

describe("logging streak", () => {
  const range = trailingRange(afternoon, 10); // 18–27 Nov

  it("counts logged days back from today, whatever was eaten", () => {
    const days = aggregateByDay([mealOn(24), mealOn(25, 3500), mealOn(26), mealOn(27)], range);
    expect(loggingStreak(days, "2026-11-27")).toBe(4);
  });

  it("doesn't break before today's first log", () => {
    const days = aggregateByDay([mealOn(25), mealOn(26)], range);
    expect(loggingStreak(days, "2026-11-27")).toBe(2);
  });

  it("stops at a day with nothing logged", () => {
    const days = aggregateByDay([mealOn(23), mealOn(25), mealOn(26), mealOn(27)], range);
    expect(loggingStreak(days, "2026-11-27")).toBe(3);
  });

  it("is zero when today isn't in range", () => {
    expect(loggingStreak(aggregateByDay([], range), "2026-12-01")).toBe(0);
  });
});
