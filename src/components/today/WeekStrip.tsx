"use client";

import type { DayTotals } from "@/lib/storage";

/**
 * The last seven days as rings: green for a day within the goal, amber for a
 * bigger day, dashed for a day with nothing logged, and today filled in.
 * Tapping a day opens its meals.
 */
export function WeekStrip({
  days,
  goal,
  todayKey,
  onSelectDay,
}: {
  days: DayTotals[];
  goal: number;
  todayKey: string;
  onSelectDay: (day: DayTotals) => void;
}) {
  return (
    <nav aria-label="Last 7 days" className="grid grid-cols-7 gap-1">
      {days.map((day) => {
        const today = day.day === todayKey;
        const over = day.logged && goal > 0 && day.calories > goal;
        const status = !day.logged ? "nothing logged" : over ? "over goal" : "within goal";
        const ring = today
          ? "bg-primary text-on-primary"
          : !day.logged
            ? "border-[2.5px] border-dashed border-line text-muted"
            : over
              ? "border-[3px] border-over"
              : "border-[3px] border-accent";
        return (
          <button
            key={day.day}
            type="button"
            onClick={() => onSelectDay(day)}
            aria-current={today ? "date" : undefined}
            aria-label={`${day.date.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}: ${
              day.logged ? `${day.calories.toLocaleString()} kcal, ${status}` : status
            }`}
            className="press flex flex-col items-center gap-1.5 rounded-2xl py-1"
          >
            <span className={`text-xs ${today ? "font-bold text-foreground" : "font-semibold text-muted"}`}>
              {today ? "Today" : day.date.toLocaleDateString([], { weekday: "short" })}
            </span>
            <span className={`flex size-10 items-center justify-center rounded-full font-display text-[15px] font-bold ${ring}`}>
              {day.date.getDate()}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
