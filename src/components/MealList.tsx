"use client";

import { useRef, useState } from "react";
import { Toast } from "@/components/Toast";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { MEAL_META, suggestedRange } from "@/components/meal-meta";
import { deleteMeal, restoreMeal } from "@/lib/storage";
import { MEAL_TYPES, type Meal, type MealType } from "@/lib/types";

/** How far the row has to travel before the swipe counts as a delete. */
const DELETE_THRESHOLD = 96;

/**
 * Today's meals as four slots: Breakfast, Lunch, Dinner, Snacks. A slot with
 * food lists it; an empty slot shows a suggested size and a dark +, an open
 * loop that invites finishing the day. Tap a food to edit it, swipe it left
 * (or use its delete button) to remove it, then Undo from the toast.
 */
export function MealList({
  meals,
  goal,
  onEdit,
  onAdd,
}: {
  meals: Meal[];
  goal: number;
  onEdit?: (meal: Meal) => void;
  onAdd: (mealType: MealType) => void;
}) {
  const [toast, setToast] = useState<{ message: string; error?: boolean; action?: { label: string; onClick: () => void } } | null>(
    null,
  );

  async function remove(meal: Meal) {
    try {
      await deleteMeal(meal.id);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Couldn't delete that meal.", error: true });
      return;
    }
    setToast({
      message: `Removed ${meal.name}`,
      action: {
        label: "Undo",
        onClick: () => {
          void restoreMeal(meal).catch((err: unknown) => {
            setToast({
              message: err instanceof Error ? err.message : "Couldn't bring that meal back.",
              error: true,
            });
          });
          setToast(null);
        },
      },
    });
  }

  return (
    <>
      <div className="space-y-3">
        {MEAL_TYPES.map((type) => {
          const group = meals.filter((meal) => meal.mealType === type);
          return (
            <MealSlot
              key={type}
              type={type}
              meals={group}
              goal={goal}
              onAdd={() => onAdd(type)}
              onEdit={onEdit}
              onDelete={(meal) => void remove(meal)}
            />
          );
        })}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          error={toast.error}
          action={toast.action}
          duration={toast.action ? 6000 : 4000}
          onDismiss={() => setToast(null)}
        />
      )}
    </>
  );
}

function MealSlot({
  type,
  meals,
  goal,
  onAdd,
  onEdit,
  onDelete,
}: {
  type: MealType;
  meals: Meal[];
  goal: number;
  onAdd: () => void;
  onEdit?: (meal: Meal) => void;
  onDelete: (meal: Meal) => void;
}) {
  const meta = MEAL_META[type];
  const Icon = meta.icon;
  const kcal = meals.reduce((sum, meal) => sum + meal.calories, 0);
  const [low, high] = suggestedRange(type, goal);
  const empty = meals.length === 0;
  const name = type === "snack" ? "a snack" : meta.label.toLowerCase();

  return (
    <section aria-labelledby={`slot-${type}`} className="card overflow-hidden">
      <div className="flex items-center gap-3 p-4">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${meta.badge}`} aria-hidden="true">
          <Icon width={22} height={22} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id={`slot-${type}`} className="font-display text-[17px] font-bold leading-tight">
            {meta.label}
          </h3>
          <p className="text-[13px] text-muted tabular-nums">
            {empty
              ? `Suggested ${low.toLocaleString()}–${high.toLocaleString()} kcal`
              : `${kcal.toLocaleString()} kcal · ${meals.length} item${meals.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add ${name}`}
          className={`press flex size-11 shrink-0 items-center justify-center rounded-full ${
            empty ? "bg-primary text-on-primary" : "bg-background text-foreground"
          }`}
        >
          <PlusIcon width={20} height={20} strokeWidth={2.6} />
        </button>
      </div>

      {!empty && (
        <ul className="border-t border-line">
          {[...meals].reverse().map((meal) => (
            <MealRow
              key={meal.id}
              meal={meal}
              onDelete={() => onDelete(meal)}
              onEdit={onEdit ? () => onEdit(meal) : undefined}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** A pointer that moves further than this is a swipe, not a tap. */
const TAP_SLOP = 8;

/**
 * One food. Tap it to edit. Swipe it left to delete; the delete button does the
 * same thing for anyone not using a touch screen.
 */
function MealRow({ meal, onDelete, onEdit }: { meal: Meal; onDelete: () => void; onEdit?: () => void }) {
  const [offset, setOffset] = useState(0);
  /** True once the current press has moved far enough to be a swipe, so the click that follows is ignored. */
  const swiped = useRef(false);
  const startX = useRef<number | null>(null);
  const startOffset = useRef(0);
  /** The offset as it is right now, so a fast swipe can't read a stale value. */
  const liveOffset = useRef(0);

  function apply(next: number) {
    liveOffset.current = next;
    setOffset(next);
  }

  function onPointerDown(event: React.PointerEvent<HTMLLIElement>) {
    startX.current = event.clientX;
    startOffset.current = liveOffset.current;
    swiped.current = false;
  }

  function onPointerMove(event: React.PointerEvent<HTMLLIElement>) {
    if (startX.current === null) return;
    const delta = event.clientX - startX.current;
    if (!swiped.current && Math.abs(delta) > TAP_SLOP) {
      swiped.current = true;
      // Capture only once it's a swipe, so plain taps still reach the buttons inside the row.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    // Only swiping left does anything.
    if (delta > 0 && startOffset.current === 0) return;
    apply(Math.max(-140, Math.min(0, startOffset.current + delta)));
  }

  function onPointerUp() {
    if (startX.current === null) return;
    startX.current = null;
    const current = liveOffset.current;
    if (current <= -DELETE_THRESHOLD) {
      apply(0);
      onDelete();
      return;
    }
    // Snap back, or stay open just enough to show the delete hint.
    apply(current < -24 ? -DELETE_THRESHOLD : 0);
  }

  return (
    <li
      className="relative touch-pan-y overflow-hidden border-b border-line animate-[fade-up_0.28s_ease-out] last:border-b-0"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* Revealed by the swipe. */}
      <div
        className="absolute inset-y-0 right-0 flex w-28 items-center justify-center gap-1.5 bg-danger text-sm font-bold text-white"
        aria-hidden="true"
      >
        <TrashIcon width={16} height={16} />
        Delete
      </div>

      <div
        className="relative flex items-center gap-2 bg-surface py-2.5 pl-4 pr-1.5 transition-transform duration-200 ease-out"
        style={{ transform: `translateX(${offset}px)` }}
      >
        <button
          type="button"
          disabled={!onEdit}
          onClick={() => {
            if (swiped.current) return;
            // A tap on a row that's swiped open just closes it.
            if (liveOffset.current !== 0) return apply(0);
            onEdit?.();
          }}
          aria-label={onEdit ? `Edit ${meal.name}, ${meal.calories} kcal` : undefined}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl text-left outline-offset-2 disabled:cursor-default"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">{meal.name}</span>
            <span className="block text-xs text-muted tabular-nums">
              P {Math.round(meal.protein_g)}g · C {Math.round(meal.carbs_g)}g · F {Math.round(meal.fat_g)}g ·{" "}
              {new Date(meal.loggedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
            </span>
            {meal.notes && <span className="mt-0.5 block truncate text-xs text-muted">{meal.notes}</span>}
          </span>
          <span className="num-md shrink-0">{meal.calories.toLocaleString()}</span>
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger-ink"
          aria-label={`Delete ${meal.name}`}
        >
          <TrashIcon width={17} height={17} />
        </button>
      </div>
    </li>
  );
}
