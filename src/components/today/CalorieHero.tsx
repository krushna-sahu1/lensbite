"use client";

import { CameraIcon, FlameSolidIcon } from "@/components/icons";
import { Ring } from "@/components/ui";
import { useCountUp } from "@/lib/use-count-up";

/**
 * The one number that matters, first: calories left today, with a ring that
 * fills towards the goal. Over the goal it turns amber and says "over", never
 * red. An empty day is an invitation rather than a dead grey ring.
 */
export function CalorieHero({
  eaten,
  goal,
  hasMeals,
  nextMeal,
  onScan,
}: {
  eaten: number;
  goal: number;
  hasMeals: boolean;
  /** "breakfast", "lunch"…: what the empty-day button invites you to show. */
  nextMeal: string;
  /** Opens the camera. Must run straight from the tap. */
  onScan: () => void;
}) {
  const over = eaten > goal;
  const left = Math.round(Math.abs(goal - eaten));
  const shown = Math.round(useCountUp(left));
  const pct = goal > 0 ? eaten / goal : 0;

  if (!hasMeals) {
    return (
      <section aria-label="Calories today" className="card flex flex-col items-center gap-4 p-6 text-center">
        <Ring value={0} size={148} stroke={13} color="var(--accent)" track="var(--accent-soft)">
          <span className="num-xl text-[2.125rem]">{shown.toLocaleString()}</span>
          <span className="mt-1 text-xs font-semibold text-muted">to enjoy today</span>
        </Ring>
        <p className="max-w-[17rem] text-[15px] leading-relaxed text-muted">
          A fresh day. Show LensBite your {nextMeal} and it counts everything for you.
        </p>
        <button
          type="button"
          onClick={onScan}
          className="press inline-flex min-h-13 w-full items-center justify-center gap-2.5 rounded-full bg-primary px-6 text-base font-bold text-on-primary"
        >
          <CameraIcon width={20} height={20} />
          Show me your {nextMeal}
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Calories today" className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="num-hero" aria-hidden="true">
            {shown.toLocaleString()}
          </p>
          <p className={`mt-1.5 text-[15px] font-semibold ${over ? "text-over-ink" : "text-muted"}`} aria-hidden="true">
            {over ? "Calories over" : "Calories left"}
          </p>
        </div>
        <Ring
          value={over ? 1 : pct}
          size={116}
          stroke={12}
          color={over ? "var(--over)" : "var(--accent)"}
          track={over ? "var(--over-soft)" : "var(--track)"}
        >
          <FlameSolidIcon width={24} height={24} className={over ? "text-over" : "text-protein"} />
          <span className="mt-0.5 font-display text-[13px] font-bold">{Math.round(pct * 100)}%</span>
        </Ring>
      </div>

      <div className="mt-4 grid grid-cols-2 rounded-2xl bg-background px-4 py-3">
        <div>
          <p className="label-caps">Eaten</p>
          <p className="num-md">
            {Math.round(eaten).toLocaleString()} <span className="text-[13px] font-medium text-muted">kcal</span>
          </p>
        </div>
        <div className="border-l border-line pl-4">
          <p className="label-caps">Daily goal</p>
          <p className="num-md">
            {goal.toLocaleString()} <span className="text-[13px] font-medium text-muted">kcal</span>
          </p>
        </div>
      </div>

      {/* The same numbers, for screen readers. */}
      <p className="sr-only">
        {over
          ? `${left.toLocaleString()} calories over your ${goal.toLocaleString()} calorie goal.`
          : `${left.toLocaleString()} calories left of ${goal.toLocaleString()}. ${Math.round(eaten).toLocaleString()} eaten.`}
      </p>
    </section>
  );
}
