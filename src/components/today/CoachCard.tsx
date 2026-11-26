"use client";

import { CheckIcon, FlameSolidIcon, LeafIcon } from "@/components/icons";
import type { CoachTip } from "@/lib/coach";

const TONES = {
  tip: { card: "bg-accent-soft", badge: "bg-primary text-on-primary", text: "text-foreground", icon: LeafIcon },
  win: { card: "bg-protein-soft", badge: "bg-protein text-white", text: "text-foreground", icon: CheckIcon },
  kind: { card: "bg-over-soft", badge: "bg-over text-white", text: "text-foreground", icon: FlameSolidIcon },
} as const;

/**
 * One concrete next step from what's left today (see lib/coach.ts), with
 * shortcuts that open the camera on the fridge or a menu to plan it.
 */
export function CoachCard({
  tip,
  onPlan,
  onMenu,
}: {
  tip: CoachTip;
  /** Opens Live in fridge mode. Must run straight from the tap. */
  onPlan: () => void;
  /** Opens Live in menu mode. Must run straight from the tap. */
  onMenu: () => void;
}) {
  const tone = TONES[tip.tone];
  const Icon = tone.icon;
  return (
    <section aria-label="Coach" className={`rounded-3xl p-4 ${tone.card}`}>
      <div className="flex items-start gap-3">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${tone.badge} ${
            tip.tone === "win" ? "animate-[pop_0.5s_ease-out]" : ""
          }`}
          aria-hidden="true"
        >
          <Icon width={18} height={18} strokeWidth={2.4} />
        </span>
        <p className={`min-w-0 flex-1 pt-1 text-[15px] leading-snug ${tone.text}`}>
          <b className="font-bold">{tip.title}</b> {tip.body}
        </p>
      </div>
      {tip.suggestPlan && (
        <div className="mt-3 flex flex-wrap gap-2 pl-12">
          <button
            type="button"
            onClick={onPlan}
            className="press min-h-10 rounded-full bg-primary px-4 text-sm font-bold text-on-primary"
          >
            Plan from my fridge
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="press min-h-10 rounded-full border border-accent/40 px-4 text-sm font-bold text-foreground"
          >
            Scan a menu
          </button>
        </div>
      )}
    </section>
  );
}
