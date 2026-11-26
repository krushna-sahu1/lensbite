"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Elevated white panel. The default surface for grouped content. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card p-5 ${className}`}>{children}</section>;
}

/** Section heading used above cards and inside Settings. */
export function SectionTitle({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 px-1">
      <div className="min-w-0">
        <h2 className="section-title">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** Loading placeholder. `className` sets the shape (e.g. "h-4 w-24"). */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} aria-hidden="true" />;
}

/** Shown when there is genuinely nothing to display (not while loading). */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-3xl bg-surface-2 px-6 py-10 text-center">
      {icon && (
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-ink">
          {icon}
        </div>
      )}
      <p className="font-display text-lg font-bold">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/**
 * Segmented control (Day | Week | Month). A radio group, so arrow keys and
 * screen readers behave the way they do for native radios.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`flex gap-1 rounded-full bg-track p-1 ${className}`}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={`min-h-10 flex-1 rounded-full px-3 text-sm font-semibold transition ${
              active ? "bg-surface text-foreground shadow-[0_1px_3px_rgb(20_32_25/0.12)]" : "text-muted hover:text-foreground"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** Small rounded label used for meal types and statuses. */
export function Pill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      {children}
    </span>
  );
}

/** Primary call to action: forest pill, 48px+ tall. */
export function PrimaryButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      {...props}
      className={`press min-h-12 rounded-full bg-primary px-6 font-semibold text-on-primary disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

/** Secondary call to action on a soft green tint. */
export function SecondaryButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      {...props}
      className={`press min-h-12 rounded-full bg-accent-soft px-6 font-semibold text-accent-ink disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Progress ring. `value` is 0–1 (clamped for drawing). The track and arc colours
 * are CSS colours, usually `var(--…)` tokens.
 */
export function Ring({
  value,
  size,
  stroke,
  color,
  track,
  children,
  className = "",
}: {
  value: number;
  size: number;
  stroke: number;
  color: string;
  track: string;
  children?: ReactNode;
  className?: string;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const target = Math.max(0, Math.min(1, value));
  // Sweep from empty to the value once mounted, then between values.
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setProgress(target));
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} style={{ stroke: track }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          style={{
            stroke: color,
            opacity: progress > 0 ? 1 : 0,
            transition: "stroke-dashoffset 800ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        />
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>}
    </div>
  );
}
