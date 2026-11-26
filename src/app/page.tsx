"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DaySheet } from "@/components/insights/DaySheet";
import { ChevronRightIcon, FlameSolidIcon, TargetIcon } from "@/components/icons";
import { useLiveSessionContext } from "@/components/LiveSessionProvider";
import { useLogFood } from "@/components/LogFoodProvider";
import { MealEditor, type MealEditorTarget } from "@/components/MealEditor";
import { MealList } from "@/components/MealList";
import { CalorieHero } from "@/components/today/CalorieHero";
import { CoachCard } from "@/components/today/CoachCard";
import { MacroTiles } from "@/components/today/MacroTiles";
import { WeekStrip } from "@/components/today/WeekStrip";
import { Toast } from "@/components/Toast";
import { Skeleton } from "@/components/ui";
import { WeightSummary } from "@/components/weight/WeightSummary";
import { useProfile } from "@/lib/body";
import { coachTip } from "@/lib/coach";
import { localDateKey, mealsOnDay, mealTypeForTime, sumNutrients } from "@/lib/nutrition";
import {
  aggregateByDay,
  isOnTarget,
  loggingStreak,
  refresh,
  SIGNED_OUT_MESSAGE,
  trailingRange,
  useMealsInRange,
  useStore,
  type DayTotals,
} from "@/lib/storage";
import { useNow } from "@/lib/use-now";

/** How far back the logging streak looks. */
const STREAK_DAYS = 60;

export default function Home() {
  const { meals, goals, loaded, error, day, revision } = useStore();
  const now = useNow(); // null while server-rendering
  const { controller } = useLiveSessionContext();
  const { openLogFood } = useLogFood();
  const { profile, available: profileAvailable, loaded: profileLoaded } = useProfile();
  const showOnboarding = loaded && profileLoaded && profileAvailable && !profile?.completedAt;

  const [editing, setEditing] = useState<MealEditorTarget | null>(null);
  const [selectedDay, setSelectedDay] = useState<DayTotals | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const today = useMemo(() => (now ? mealsOnDay(meals, now) : []), [meals, now]);
  const totals = useMemo(() => sumNutrients(today), [today]);
  const todayKey = now ? localDateKey(now) : "";

  // Recent days: the week strip, the streak and the coach's "your week" line.
  const historyRange = useMemo(() => (now ? trailingRange(now, STREAK_DAYS) : null), [now]);
  const history = useMealsInRange(historyRange?.from ?? "", historyRange?.to ?? "", revision);
  const days = useMemo(
    () => (historyRange ? aggregateByDay(history.meals, historyRange) : []),
    [history.meals, historyRange],
  );
  const week = days.slice(-7);
  const streak = todayKey ? loggingStreak(days, todayKey) : 0;
  const recent = useMemo(() => {
    const earlier = days.slice(-8, -1).filter((d) => d.logged);
    return { logged: earlier.length, onTarget: earlier.filter((d) => isOnTarget(d, goals.calories)).length };
  }, [days, goals.calories]);

  const tip = now ? coachTip({ totals, goals, mealCount: today.length, now, recent }) : null;
  const nextMeal = now ? (mealTypeForTime(now) === "snack" ? "snack" : mealTypeForTime(now)) : "meal";

  // The store holds one day of meals. After midnight, load the new day.
  useEffect(() => {
    if (loaded && todayKey && todayKey !== day) void refresh().catch(() => {});
  }, [loaded, todayKey, day]);

  return (
    <>
      <main className="mx-auto w-full max-w-md space-y-4 px-4 pb-nav pt-[max(env(safe-area-inset-top),1.5rem)]">
        <header className="flex items-center justify-between gap-3 px-1">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-muted">
              {now?.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" }) ?? " "}
            </p>
            <h1 className="page-title">{now ? greeting(now) : "Welcome back"}</h1>
          </div>
          {streak > 0 && (
            <span
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-surface pl-2.5 pr-3.5 shadow-card"
              aria-label={`${streak} day logging streak`}
              title={`${streak} day logging streak`}
            >
              <FlameSolidIcon width={20} height={20} className="text-protein" />
              <span className="num-md" aria-hidden="true">
                {streak}
              </span>
            </span>
          )}
        </header>

        {error && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">
            {error}{" "}
            {error === SIGNED_OUT_MESSAGE ? (
              <Link href="/login" className="font-bold underline">
                Sign in
              </Link>
            ) : (
              <button type="button" onClick={() => void refresh().catch(() => {})} className="font-bold underline">
                Retry
              </button>
            )}
          </p>
        )}

        {week.length === 7 ? (
          <WeekStrip days={week} goal={goals.calories} todayKey={todayKey} onSelectDay={setSelectedDay} />
        ) : (
          <Skeleton className="h-[4.5rem] rounded-2xl" />
        )}

        {showOnboarding && (
          <Link href="/onboarding" className="press card flex items-center gap-3 p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink" aria-hidden="true">
              <TargetIcon width={22} height={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[17px] font-bold">Make your goals yours</span>
              <span className="block text-sm text-muted">
                {goals.calories.toLocaleString()} kcal is a starting point. Takes a minute.
              </span>
            </span>
            <ChevronRightIcon width={20} height={20} className="shrink-0 text-muted" />
          </Link>
        )}

        {loaded ? (
          <>
            <CalorieHero
              eaten={totals.calories}
              goal={goals.calories}
              hasMeals={today.length > 0}
              nextMeal={nextMeal}
              // start() must run directly in the tap handler so mobile browsers allow audio.
              onScan={() => void controller.start("food")}
            />
            {today.length > 0 && <MacroTiles totals={totals} goals={goals} />}
            {tip && (
              <CoachCard
                tip={tip}
                onPlan={() => void controller.start("fridge")}
                onMenu={() => void controller.start("menu")}
              />
            )}
          </>
        ) : (
          <div className="space-y-3" aria-label="Loading today">
            <Skeleton className="h-52 rounded-3xl" />
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28 rounded-[1.25rem]" />
              ))}
            </div>
          </div>
        )}

        <section aria-labelledby="meals-heading" className="pt-2">
          <h2 id="meals-heading" className="section-title mb-3 px-1">
            Meals
          </h2>
          {loaded ? (
            <MealList
              meals={today}
              goal={goals.calories}
              onEdit={(meal) => setEditing({ mode: "edit", meal })}
              onAdd={(type) => openLogFood(type)}
            />
          ) : (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-20 rounded-3xl" />
              ))}
            </div>
          )}
        </section>

        <WeightSummary variant="card" />
      </main>

      <DaySheet
        day={selectedDay}
        goal={goals.calories}
        onClose={() => setSelectedDay(null)}
        onEditMeal={(meal) => {
          setSelectedDay(null);
          setEditing({ mode: "edit", meal });
        }}
        onAddMeal={(d) => {
          setSelectedDay(null);
          if (d.day === todayKey) return openLogFood();
          // An earlier day: midday, which the time field lets you change.
          setEditing({ mode: "add", at: new Date(d.date.getFullYear(), d.date.getMonth(), d.date.getDate(), 12) });
        }}
      />
      <MealEditor target={editing} onClose={() => setEditing(null)} onSaved={setSaved} />
      {saved && <Toast message={saved} success onDismiss={() => setSaved(null)} />}
    </>
  );
}

/** "Good morning" and friends, based on the local time. */
function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 5) return "Still up?";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
