"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";
import { useFocusTrap } from "./use-focus-trap";

/**
 * Bottom sheet. Opens over the current screen, traps keyboard focus, closes on
 * Escape or a tap outside, and respects the phone's safe area at the bottom.
 */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  headerAction,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Optional control next to the close button (e.g. the meal picker). */
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useFocusTrap(panelRef, open, onClose);

  // Stop the page behind the sheet from scrolling while it's open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-[var(--scrim)] animate-[fade-in_0.2s_ease-out]" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative z-10 max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[1.75rem] bg-surface pb-[max(env(safe-area-inset-bottom),1rem)] shadow-hero outline-none animate-[sheet-in_0.3s_cubic-bezier(0.32,0.72,0,1)] sm:rounded-[1.75rem]"
      >
        <div className="sticky top-0 z-10 bg-surface px-5 pb-3 pt-2.5">
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-track" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
              {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
            </div>
            {headerAction}
            <button
              type="button"
              onClick={onClose}
              className="press -mr-1 flex size-11 shrink-0 items-center justify-center rounded-full bg-track text-foreground"
              aria-label="Close"
            >
              <CloseIcon />
            </button>
          </div>
        </div>
        <div className="px-5 pb-2">{children}</div>
      </div>
    </div>
  );
}
