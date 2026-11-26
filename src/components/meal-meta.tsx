import type { MealType } from "@/lib/types";
import { AppleIcon, BowlIcon, CoffeeIcon, DinnerIcon } from "./icons";

type MealMeta = {
  /** Group heading, plural where it reads better. */
  label: string;
  icon: typeof CoffeeIcon;
  /** Soft tile behind the icon. */
  badge: string;
  /** Solid colour used for dots and small accents. */
  dot: string;
  /** Suggested share of the daily calorie goal, as [low, high] fractions. */
  share: [number, number];
};

/** Shared meal-type icons, labels, colours and suggested sizes for the food log. */
export const MEAL_META: Record<MealType, MealMeta> = {
  breakfast: {
    label: "Breakfast",
    icon: CoffeeIcon,
    badge: "bg-carbs-soft text-carbs-ink",
    dot: "bg-carbs",
    share: [0.2, 0.27],
  },
  lunch: {
    label: "Lunch",
    icon: BowlIcon,
    badge: "bg-accent-soft text-accent-ink",
    dot: "bg-accent",
    share: [0.27, 0.34],
  },
  dinner: {
    label: "Dinner",
    icon: DinnerIcon,
    badge: "bg-fat-soft text-fat-ink",
    dot: "bg-fat",
    share: [0.27, 0.34],
  },
  snack: {
    label: "Snacks",
    icon: AppleIcon,
    badge: "bg-protein-soft text-protein-ink",
    dot: "bg-protein",
    share: [0.05, 0.12],
  },
};

/** "Suggested 550–700 kcal": a meal's share of the day's goal, rounded to 50. */
export function suggestedRange(type: MealType, goal: number): [number, number] {
  const [low, high] = MEAL_META[type].share;
  const round = (n: number) => Math.max(50, Math.round(n / 50) * 50);
  return [round(goal * low), round(goal * high)];
}
