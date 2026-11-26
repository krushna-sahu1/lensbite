"use client";

import { useState, type ReactNode } from "react";
import { nutrientLevel, scoreLevel, type NutrientLevel } from "@/lib/label";
import { scaleEstimate, type FoodEstimate, type MenuPicks, type ProductComparison, type RecipeIdeas } from "@/lib/live-cards";
import { mealTypeForTime } from "@/lib/nutrition";
import { MEAL_TYPES, type LabelNutrients, type MealType } from "@/lib/types";
import { MEAL_META } from "./meal-meta";
import { CheckIcon, ChevronDownIcon, CloseIcon } from "./icons";

const LEVEL_TEXT: Record<NutrientLevel, string> = { good: "text-accent-ink", medium: "text-carbs-ink", bad: "text-danger-ink" };
const LEVEL_BG: Record<NutrientLevel, string> = { good: "bg-accent text-[#0b2a1f]", medium: "bg-carbs text-[#3a2400]", bad: "bg-danger text-white" };

/** Card shell shared by the Live overlays: tap the header to collapse, ✕ to close. */
function CardShell({
  label,
  title,
  subtitle,
  badge,
  onClose,
  children,
}: {
  label: string;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <section
      className="overflow-hidden rounded-3xl bg-surface text-foreground shadow-hero"
      aria-label={label}
    >
      <div className="flex items-start gap-3 p-4">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-expanded={open}>
          {badge}
          <span className="min-w-0 flex-1">
            <span className="text-[11px] font-semibold text-muted">{label}</span>
            <span className="mt-0.5 line-clamp-2 block font-display text-[17px] font-bold leading-snug">{title}</span>
            {subtitle && <span className={`mt-1 block text-sm leading-snug text-foreground/80 ${open ? "" : "line-clamp-1"}`}>{subtitle}</span>}
          </span>
          <ChevronDownIcon width={18} height={18} className={`mt-1 shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="-mr-1 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-track hover:text-foreground"
          aria-label={`Close ${label.toLowerCase()}`}
        >
          <CloseIcon width={18} height={18} />
        </button>
      </div>
      {open && <div className="border-t border-line px-4 pb-4 pt-3 text-sm">{children}</div>}
    </section>
  );
}

const kcal = (n: number) => `${n.toLocaleString()} kcal`;

/** MENU mode: the dishes that fit what's left today, plus a couple to skip. */
export function MenuCard({ menu, onClose }: { menu: MenuPicks; onClose: () => void }) {
  const [top] = menu.picks;
  return (
    <CardShell
      label="Menu picks"
      title={menu.restaurant ? `Best at ${menu.restaurant}` : `Order the ${top.dish}`}
      subtitle={menu.restaurant ? `Top pick: ${top.dish}` : top.why}
      onClose={onClose}
    >
      <ol className="space-y-2.5">
        {menu.picks.map((pick, i) => (
          <li key={i} className="flex gap-3">
            <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-primary text-on-primary" : "bg-track"}`}>
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-semibold leading-snug">{pick.dish}</p>
                <span className="shrink-0 text-xs tabular-nums text-foreground/80">
                  ~{kcal(pick.calories)}
                  {pick.protein_g ? ` · ${pick.protein_g} g P` : ""}
                </span>
              </div>
              <p className="mt-0.5 leading-snug text-foreground/80">{pick.why}</p>
              {pick.tip && <p className="mt-1 text-xs font-semibold text-accent-ink">Tip: {pick.tip}</p>}
            </div>
          </li>
        ))}
      </ol>
      {menu.avoid.length > 0 && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="mb-1.5 text-[11px] font-medium text-muted">Looks healthy, isn&apos;t</p>
          <ul className="space-y-1">
            {menu.avoid.map((a, i) => (
              <li key={i} className="flex gap-1.5 leading-snug">
                <span className="shrink-0 font-bold text-danger-ink" aria-hidden="true">
                  ✕
                </span>
                <span>
                  <span className="font-medium">{a.dish}</span> <span className="text-foreground/80">– {a.why}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </CardShell>
  );
}

/** FRIDGE mode: meals that use what's there. */
export function RecipesCard({ recipes, onClose }: { recipes: RecipeIdeas; onClose: () => void }) {
  const [openIndex, setOpenIndex] = useState(0);
  const [first] = recipes.ideas;
  return (
    <CardShell label="Meal ideas" title={first.title} subtitle={`${recipes.ideas.length} idea${recipes.ideas.length === 1 ? "" : "s"} from what you've got`} onClose={onClose}>
      <ul className="space-y-2">
        {recipes.ideas.map((idea, i) => {
          const expanded = openIndex === i;
          return (
            <li key={i} className="rounded-2xl bg-background ring-1 ring-line">
              <button type="button" onClick={() => setOpenIndex(expanded ? -1 : i)} aria-expanded={expanded} className="flex w-full items-start gap-2 p-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{idea.title}</span>
                  <span className="mt-0.5 block text-xs tabular-nums text-foreground/80">
                    ~{kcal(idea.calories)}
                    {idea.protein_g ? ` · ${idea.protein_g} g protein` : ""}
                    {idea.minutes ? ` · ${idea.minutes} min` : ""}
                  </span>
                </span>
                <ChevronDownIcon width={16} height={16} className={`mt-1 shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
              {expanded && (
                <div className="space-y-2 px-3 pb-3">
                  {idea.uses.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {idea.uses.map((u) => (
                        <li key={u} className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-ink">
                          {u}
                        </li>
                      ))}
                      {idea.missing.map((m) => (
                        <li key={m} className="rounded-full bg-track px-2.5 py-0.5 text-xs text-foreground/80">
                          + {m}
                        </li>
                      ))}
                    </ul>
                  )}
                  {idea.steps.length > 0 && (
                    <ol className="list-decimal space-y-1 pl-5 leading-snug text-foreground/80">
                      {idea.steps.map((step, j) => (
                        <li key={j}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </CardShell>
  );
}

const COMPARE_ROWS: { key: keyof LabelNutrients; label: string; unit: string; better: "lower" | "higher" }[] = [
  { key: "calories", label: "Calories", unit: "kcal", better: "lower" },
  { key: "sugar_g", label: "Sugars", unit: "g", better: "lower" },
  { key: "saturated_fat_g", label: "Sat. fat", unit: "g", better: "lower" },
  { key: "sodium_mg", label: "Sodium", unit: "mg", better: "lower" },
  { key: "protein_g", label: "Protein", unit: "g", better: "higher" },
  { key: "fiber_g", label: "Fiber", unit: "g", better: "higher" },
];

/** COMPARE mode: rated products side by side, per 100 g/ml, best value in each row highlighted. */
export function ComparisonCard({ comparison, onClose }: { comparison: ProductComparison; onClose: () => void }) {
  const { products, winnerIndex } = comparison;
  const winner = winnerIndex === null ? null : products[winnerIndex];
  const units = new Set(products.map((p) => p.unit));
  const unit = units.size === 1 ? [...units][0] : "g/ml";

  return (
    <CardShell
      label="Comparison"
      title={winner ? `${winner.name} wins` : "It depends"}
      subtitle={comparison.verdict}
      onClose={onClose}
    >
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full min-w-[18rem] tabular-nums">
          <thead>
            <tr className="align-bottom">
              <th className="pb-2 pl-1 text-left text-[11px] font-medium text-muted">Per 100 {unit}</th>
              {products.map((p, i) => (
                <th key={i} className="px-1 pb-2 text-right">
                  <span className={`ml-auto mb-1 flex size-9 items-center justify-center rounded-xl text-sm font-bold ${LEVEL_BG[scoreLevel(p.score)]}`}>{p.score}</span>
                  <span className={`line-clamp-2 text-xs font-semibold leading-tight ${i === winnerIndex ? "text-accent-ink" : ""}`}>
                    {i === winnerIndex && "★ "}
                    {p.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map(({ key, label, unit: u, better }) => {
              const values = products.map((p) => p.per100[key]);
              const known = values.filter((v): v is number => v !== undefined);
              if (known.length < 2) return null;
              const best = better === "lower" ? Math.min(...known) : Math.max(...known);
              return (
                <tr key={key} className="border-t border-line">
                  <td className="py-1.5 pl-1 text-foreground/80">{label}</td>
                  {values.map((v, i) => {
                    const level = v === undefined ? undefined : nutrientLevel(key, products[i].per100, products[i].unit);
                    const isBest = v !== undefined && v === best && known.some((k) => k !== best);
                    return (
                      <td key={i} className={`px-1 py-1.5 text-right ${level ? LEVEL_TEXT[level] : ""} ${isBest ? "font-bold" : ""}`}>
                        {v === undefined ? "—" : `${v.toLocaleString()} ${u}`}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">Bold = best in the row. Colors follow UK traffic-light levels.</p>
    </CardShell>
  );
}

const PORTIONS = [0.5, 1, 1.5, 2] as const;
const portionLabel = (p: number) => (p === 0.5 ? "½×" : p === 1.5 ? "1½×" : `${p}×`);

const CONFIDENCE: Record<FoodEstimate["confidence"], { label: string; className: string }> = {
  high: { label: "High confidence", className: "bg-accent-soft text-accent-ink" },
  medium: { label: "Good estimate", className: "bg-track text-muted" },
  low: { label: "Rough guess: check the portion", className: "bg-carbs-soft text-carbs-ink" },
};

/**
 * FOOD mode: the agent's estimate for the plate in view. Adjust the portion,
 * pick the meal, and log it with one tap (or just say "log it").
 */
export function FoodEstimateCard({
  food,
  onLog,
  onClose,
}: {
  food: FoodEstimate;
  onLog: (factor: number, mealType: MealType) => Promise<void>;
  onClose: () => void;
}) {
  const [factor, setFactor] = useState(1);
  const [mealType, setMealType] = useState<MealType>(() => food.mealType ?? mealTypeForTime(new Date()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = scaleEstimate(food, factor);
  const confidence = CONFIDENCE[food.confidence];
  const mealLabel = mealType === "snack" ? "Snacks" : MEAL_META[mealType].label;

  async function log() {
    setBusy(true);
    setError(null);
    try {
      await onLog(factor, mealType);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't log that.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={`Estimate for ${food.name}`} className="rounded-[1.75rem] bg-surface p-4 text-foreground shadow-hero">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold leading-tight">{food.name}</p>
          {food.portion && <p className="mt-0.5 text-[13px] leading-snug text-muted">{food.portion}</p>}
          <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${confidence.className}`}>
            {food.confidence === "high" && <CheckIcon width={12} height={12} strokeWidth={3.4} />}
            {confidence.label}
          </span>
        </div>
        <div className="shrink-0 text-right">
          <p className="num-xl text-[2.25rem]">{shown.calories.toLocaleString()}</p>
          <p className="text-xs text-muted tabular-nums">
            kcal · {shown.caloriesLow.toLocaleString()}–{shown.caloriesHigh.toLocaleString()}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-1 -mt-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-track text-foreground"
          aria-label="Close estimate"
        >
          <CloseIcon width={16} height={16} />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <MacroChip label="Protein" grams={shown.protein_g} className="bg-protein-soft" ink="text-protein-ink" />
        <MacroChip label="Carbs" grams={shown.carbs_g} className="bg-carbs-soft" ink="text-carbs-ink" />
        <MacroChip label="Fat" grams={shown.fat_g} className="bg-fat-soft" ink="text-fat-ink" />
      </div>

      {food.logged ? (
        <p className="mt-4 flex min-h-13 items-center justify-center gap-2 rounded-full bg-accent-soft font-bold text-accent-ink" role="status">
          <span className="flex size-6 animate-[pop_0.4s_ease-out] items-center justify-center rounded-full bg-accent text-white" aria-hidden="true">
            <CheckIcon width={14} height={14} strokeWidth={3.4} />
          </span>
          Added to {food.logged.mealType === "snack" ? "Snacks" : MEAL_META[food.logged.mealType].label} ·{" "}
          {food.logged.calories.toLocaleString()} kcal
        </p>
      ) : (
        <>
          <div role="radiogroup" aria-label="Portion" className="mt-3 grid grid-cols-4 gap-1 rounded-full bg-track p-1">
            {PORTIONS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={factor === p}
                onClick={() => setFactor(p)}
                className={`min-h-10 rounded-full text-sm font-bold transition ${
                  factor === p ? "bg-surface shadow-[0_1px_3px_rgb(20_32_25/0.12)]" : "text-muted"
                }`}
              >
                {portionLabel(p)}
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <label className="relative flex min-h-13 shrink-0 items-center gap-1 rounded-full bg-track pl-4 pr-3 text-sm font-bold">
              <span className="sr-only">Meal</span>
              {mealLabel}
              <ChevronDownIcon width={16} height={16} strokeWidth={2.6} />
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Meal"
              >
                {MEAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === "snack" ? "Snacks" : MEAL_META[t].label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => void log()}
              disabled={busy}
              className="press min-h-13 flex-1 rounded-full bg-primary px-5 text-base font-bold text-on-primary disabled:opacity-60"
            >
              {busy ? "Logging…" : `Log to ${mealLabel}`}
            </button>
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-center text-sm text-danger-ink">
              {error}
            </p>
          ) : (
            <p className="mt-2 text-center text-xs text-muted">Or just say “log it”</p>
          )}
        </>
      )}
    </section>
  );
}

function MacroChip({ label, grams, className, ink }: { label: string; grams: number; className: string; ink: string }) {
  return (
    <div className={`rounded-2xl px-3 py-2 ${className}`}>
      <p className={`text-xs font-bold ${ink}`}>{label}</p>
      <p className="num-md">{Math.round(grams)}g</p>
    </div>
  );
}
