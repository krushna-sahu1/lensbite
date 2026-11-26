"use client";

import { useEffect, useRef } from "react";
import { CheckIcon } from "./icons";

/**
 * Small floating message: "Added to Dinner · Undo", "Meal deleted · Undo", or
 * the result of a settings action. `onDismiss` is called after `duration` ms.
 */
export function Toast({
  message,
  action,
  onDismiss,
  duration = 4000,
  error = false,
  success = false,
}: {
  message: string;
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
  duration?: number;
  /** Shows the message in the "something went wrong" colour. */
  error?: boolean;
  /** Adds a green check: something was just saved. */
  success?: boolean;
}) {
  // Keep the latest callback in a ref, so a re-render doesn't restart the timer.
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => dismiss.current?.(), duration);
    return () => window.clearTimeout(timer);
  }, [message, duration]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto fixed inset-x-4 bottom-[calc(var(--nav-clearance)-0.25rem)] z-40 mx-auto flex max-w-sm items-center gap-3 rounded-2xl py-2 pl-4 pr-2 text-sm shadow-hero animate-[fade-up_0.24s_ease-out] ${
        error ? "bg-danger text-white" : "bg-[#142019] text-white"
      }`}
    >
      {success && !error && (
        <span
          className="flex size-6 shrink-0 animate-[pop_0.4s_ease-out] items-center justify-center rounded-full bg-[#34c77f] text-[#0b2a1f]"
          aria-hidden="true"
        >
          <CheckIcon width={14} height={14} strokeWidth={3.4} />
        </span>
      )}
      <span className="min-h-8 min-w-0 flex-1 py-1.5 font-medium">{message}</span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="press min-h-10 shrink-0 rounded-xl bg-white/12 px-3.5 font-bold text-white hover:bg-white/20"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
