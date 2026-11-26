"use client";

import { CheckIcon } from "@/components/icons";
import { isOnTarget, type DayTotals, type PeriodStats, type Period } from "@/lib/storage";
import { useCountUp } from "@/lib/use-count-up";

/**
 * The period at a glance, framed positively: how many logged days stayed
 * within the goal, the average on those days, and (for a week) one dot per day.
 */
export function PeriodSummary({
  days,
  goal,
  period,
  todayKey,
}: {
  days: DayTotals[];
  goal: number;
  period: Period;
  todayKey: string;
}) {
  const logged = days.filter((d) => d.logged);
  const onTarget = logged.filter((d) => isOnTarget(d, goal)).length;
  const average = logged.length ? Math.round(logged.reduce((sum, d) => sum + d.calories, 0) / logged.length) : 0;
  const diff = goal - average;

  let headline: string;
  let detail: string;
  if (period === "day") {
    const day = days[0];
    headline = day?.logged ? `${day.calories.toLocaleString()} kcal` : "Nothing logged";
    detail = !day?.logged
      ? "Log a meal and this day fills in."
      : day.calories <= goal
        ? `${(goal - day.calories).toLocaleString()} under your ${goal.toLocaleString()} kcal goal.`
        : `${(day.calories - goal).toLocaleString()} over your goal. One day doesn’t make a trend.`;
  } else if (!logged.length) {
    headline = "A fresh start";
    detail = `Nothing logged this ${period} yet.`;
  } else {
    headline = `${onTarget} of ${logged.length} day${logged.length === 1 ? "" : "s"}`;
    detail = `Averaging ${average.toLocaleString()} kcal on logged days, ${Math.abs(diff).toLocaleString()} ${
      diff >= 0 ? "under" : "over"
    } your goal.`;
  }

  return (
    <section aria-label="Summary" className="rounded-3xl bg-primary p-5 text-on-primary">
      <p className="text-[13px] font-bold opacity-75">{period === "day" ? "That day" : "Within your goal"}</p>
      <p className="mt-1 font-display text-[2.5rem] font-bold leading-none tracking-tight">{headline}</p>
      <p className="mt-2 text-[15px] leading-snug opacity-85">{detail}</p>

      {period === "week" && (
        <ul className="mt-4 grid grid-cols-7 gap-1.5 text-center" aria-label="Each day this week">
          {days.map((day) => {
            const over = day.logged && day.calories > goal;
            const future = day.day > todayKey;
            const label = day.date.toLocaleDateString([], { weekday: "narrow" });
            return (
              <li key={day.day} className="flex flex-col items-center gap-1.5">
                <span
                  className={`flex size-8 items-center justify-center rounded-full ${
                    !day.logged
                      ? `border-2 border-dashed ${future ? "border-on-primary/20" : "border-on-primary/45"}`
                      : over
                        ? "border-2 border-over text-over font-display text-sm font-bold"
                        : "bg-accent text-[#0b2a1f]"
                  }`}
                  aria-label={`${day.date.toLocaleDateString([], { weekday: "long" })}: ${
                    !day.logged ? "nothing logged" : over ? "over goal" : "within goal"
                  }`}
                >
                  {day.logged && !over && <CheckIcon width={15} height={15} strokeWidth={3.2} />}
                  {over && "+"}
                </span>
                <span className={`text-[11px] ${day.day === todayKey ? "font-bold" : "font-medium opacity-70"}`} aria-hidden="true">
                  {label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** The headline numbers for the selected period. */
export function StatCards({
  stats,
  days,
  loggedDays,
  previousLabel,
}: {
  stats: PeriodStats;
  /** Number of days in the period. */
  days: number;
  loggedDays: number;
  /** How the previous period is named, e.g. "last week". */
  previousLabel: string;
}) {
  const best = stats.bestDay;
  const change = stats.changePercent;

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <StatCard
        label="Daily average"
        numeric={stats.averageCalories}
        unit="kcal"
        hint={`${stats.totalCalories.toLocaleString()} kcal in total`}
      />
      <StatCard
        label={`Compared with ${previousLabel}`}
        value={change === null ? "—" : `${change > 0 ? "+" : ""}${change}%`}
        hint={
          change === null
            ? "Nothing to compare yet"
            : change < 0
              ? "fewer calories"
              : change > 0
                ? "more calories"
                : "the same"
        }
      />
      <StatCard
        label="Days logged"
        numeric={loggedDays}
        unit={`of ${days}`}
        hint={loggedDays === days ? "Every single day" : "Each one counts"}
      />
      <StatCard
        label="Biggest day"
        value={best ? best.date.toLocaleDateString([], { weekday: "short", day: "numeric" }) : "—"}
        hint={best ? `${best.calories.toLocaleString()} kcal` : "Nothing logged yet"}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  numeric,
  unit,
  hint,
}: {
  label: string;
  value?: string;
  numeric?: number;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="card rounded-[1.25rem] p-4">
      <p className="label-caps truncate">{label}</p>
      <p className="mt-1 flex items-baseline gap-1">
        <span className="num-lg">{numeric !== undefined ? <CountUp value={numeric} /> : value}</span>
        {unit && <span className="text-xs font-semibold text-muted">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 truncate text-xs font-semibold text-muted">{hint}</p>}
    </div>
  );
}

function CountUp({ value }: { value: number }) {
  return <>{Math.round(useCountUp(value)).toLocaleString()}</>;
}
