"use client";

import { CheckIcon } from "@/components/icons";
import { Ring } from "@/components/ui";
import type { Goals, Nutrients } from "@/lib/types";

type MacroKey = "protein_g" | "carbs_g" | "fat_g" | "fiber_g";

const MACROS: { key: MacroKey; label: string; fill: string; soft: string; ink: string; /** More is good. */ floor: boolean }[] = [
  { key: "protein_g", label: "Protein", fill: "var(--protein)", soft: "var(--protein-soft)", ink: "text-protein-ink", floor: true },
  { key: "carbs_g", label: "Carbs", fill: "var(--carbs)", soft: "var(--carbs-soft)", ink: "text-carbs-ink", floor: false },
  { key: "fat_g", label: "Fat", fill: "var(--fat)", soft: "var(--fat-soft)", ink: "text-fat-ink", floor: false },
  { key: "fiber_g", label: "Fiber", fill: "var(--fiber)", soft: "var(--fiber-soft)", ink: "text-fiber-ink", floor: true },
];

/**
 * What's left of each nutrient today, as four small rings. Reaching protein or
 * fiber is a win (a check); going past carbs or fat is shown gently in amber.
 */
export function MacroTiles({ totals, goals }: { totals: Nutrients; goals: Goals }) {
  return (
    <section aria-label="Nutrients left today" className="grid grid-cols-4 gap-2">
      {MACROS.map((m) => {
        const eaten = totals[m.key];
        const goal = goals[m.key];
        const left = Math.round(goal - eaten);
        const done = goal > 0 && left <= 0;
        const over = done && !m.floor;
        const value = goal > 0 ? eaten / goal : 0;
        return (
          <div key={m.key} className="card flex flex-col items-center gap-1.5 rounded-[1.25rem] px-1 py-3 text-center">
            <Ring value={value} size={48} stroke={6} color={over ? "var(--over)" : m.fill} track={m.soft}>
              {done && !over && <CheckIcon width={18} height={18} strokeWidth={3} className={m.ink} />}
            </Ring>
            <p className="num-md text-[17px]">{done ? (over ? `+${Math.abs(left)}g` : `${Math.round(eaten)}g`) : `${left}g`}</p>
            <p className={`text-[11px] font-bold leading-tight ${over ? "text-over-ink" : m.ink}`}>
              {done ? (over ? `${m.label} over` : `${m.label} done`) : `${m.label} left`}
            </p>
            <span className="sr-only">
              {Math.round(eaten)} of {goal} grams of {m.label.toLowerCase()} eaten.
            </span>
          </div>
        );
      })}
    </section>
  );
}
