"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowRightIcon,
  BarcodeIcon,
  CameraIcon,
  ChevronDownIcon,
  CloseIcon,
  ImageIcon,
  PenIcon,
} from "@/components/icons";
import { MEAL_META } from "@/components/meal-meta";
import { Sheet } from "@/components/Sheet";
import { ANALYZE_TEXT_MAX, type AnalyzeResult, type AnalyzedItem } from "@/lib/analyze";
import { analyzeFood } from "@/lib/api";
import { encodePhoto, type EncodedImage } from "@/lib/image";
import { useLibrary, type QuickFood } from "@/lib/library";
import { mealTypeForTime } from "@/lib/nutrition";
import { addMeal } from "@/lib/storage";
import { MEAL_TYPES, type Meal, type MealType } from "@/lib/types";
import { AnalyzeResults } from "./AnalyzeResults";
import { QuickFoodList } from "./QuickFoodList";

/**
 * The "Log food" hub, opened from the centre + and from each meal's +. Talk to
 * the camera (Live), snap a photo or describe the meal for an AI estimate, scan
 * a barcode, type it in, or re-log a recent/saved/yesterday food in one tap.
 */
interface AddFoodProps {
  onClose: () => void;
  /** Meals that were just logged, for the "Added · Undo" toast. */
  onLogged: (meals: Meal[]) => void;
  onBarcode: () => void;
  onManual: (mealType: MealType | null) => void;
  /** Start a Live session. Must run straight from the tap (mobile audio rules). */
  onLive: () => void;
  /** The meal it was opened for (a meal card's +), or null to go by the time of day. */
  mealType: MealType | null;
  onMealTypeChange: (mealType: MealType) => void;
}

export function AddFoodSheet({ open, ...props }: AddFoodProps & { open: boolean }) {
  return (
    <Sheet
      open={open}
      onClose={props.onClose}
      title="Log food"
      headerAction={<MealPicker value={props.mealType} onChange={props.onMealTypeChange} />}
    >
      {/* Mounted only while open, so every opening starts fresh. */}
      {open && <AddFoodBody {...props} />}
    </Sheet>
  );
}

const mealName = (type: MealType) => (type === "snack" ? "Snack" : MEAL_META[type].label);

/** The meal chip in the sheet header: a native select, styled as a pill. */
function MealPicker({ value, onChange }: { value: MealType | null; onChange: (value: MealType) => void }) {
  const shown = value ?? mealTypeForTime(new Date());
  return (
    <label
      className={`relative inline-flex h-11 shrink-0 items-center gap-1 rounded-full pl-3.5 pr-3 text-sm font-bold ${MEAL_META[shown].badge}`}
    >
      <span className="sr-only">Log to</span>
      {mealName(shown)}
      <ChevronDownIcon width={16} height={16} strokeWidth={2.6} />
      <select
        value={shown}
        onChange={(e) => onChange(e.target.value as MealType)}
        className="absolute inset-0 cursor-pointer opacity-0"
        aria-label="Log to which meal"
      >
        {MEAL_TYPES.map((type) => (
          <option key={type} value={type}>
            {mealName(type)}
          </option>
        ))}
      </select>
    </label>
  );
}

function AddFoodBody({ onClose, onLogged, onBarcode, onManual, onLive, mealType }: AddFoodProps) {
  const library = useLibrary(true);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<EncodedImage | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [busy, setBusy] = useState<"photo" | "analyze" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Free the preview image when it's replaced or the sheet closes.
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.previewUrl);
  }, [photo]);

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    setBusy("photo");
    setError(null);
    try {
      setPhoto(await encodePhoto(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function analyze(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() && !photo) return setError("Describe what you ate, or add a photo.");
    setBusy("analyze");
    setError(null);
    try {
      setResult(
        await analyzeFood({
          text: text.trim() || undefined,
          image: photo ? { data: photo.data, mimeType: photo.mimeType } : undefined,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function logItems(items: AnalyzedItem[], type: MealType) {
    const logged: Meal[] = [];
    try {
      for (const item of items) {
        const { meal } = await addMeal({
          name: item.name,
          mealType: type,
          calories: item.calories,
          protein_g: item.protein_g,
          carbs_g: item.carbs_g,
          fat_g: item.fat_g,
          fiber_g: item.fiber_g,
          notes: `${item.portion}; AI estimate ${item.caloriesLow}–${item.caloriesHigh} kcal`.slice(0, 2000),
        });
        logged.push(meal);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      if (logged.length) onLogged(logged);
      return;
    }
    onLogged(logged);
    onClose();
  }

  async function logQuick(foods: QuickFood[], keepType = false) {
    const now = new Date();
    const logged: Meal[] = [];
    for (const food of foods) {
      const { meal } = await addMeal({
        name: food.name,
        mealType: keepType && food.mealType ? food.mealType : (mealType ?? mealTypeForTime(now)),
        calories: food.calories,
        protein_g: food.protein_g,
        carbs_g: food.carbs_g,
        fat_g: food.fat_g,
        fiber_g: food.fiber_g,
        notes: food.notes,
      });
      logged.push(meal);
    }
    onLogged(logged);
  }

  if (result) {
    return (
      <AnalyzeResults
        result={result}
        initialMealType={mealType ?? undefined}
        onBack={() => setResult(null)}
        onLog={logItems}
      />
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={onLive}
        className="press flex w-full items-center gap-3.5 rounded-3xl bg-primary p-4 text-left text-on-primary"
      >
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-[#0b2a1f]" aria-hidden="true">
          <CameraIcon width={28} height={28} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-bold">Talk to your camera</span>
          <span className="mt-0.5 block text-sm leading-snug opacity-80">
            Point at your plate and ask. It answers out loud and logs it when you say so.
          </span>
        </span>
      </button>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        // Opens the camera directly on phones; desktop browsers show a file picker.
        capture="environment"
        className="hidden"
        onChange={(e) => void pickPhoto(e.target.files?.[0])}
      />
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        <Tile
          label={busy === "photo" ? "Preparing…" : photo ? "Retake photo" : "Snap a photo"}
          tone="text-protein-ink"
          icon={<ImageIcon width={24} height={24} />}
          disabled={busy !== null}
          onClick={() => fileInput.current?.click()}
        />
        <Tile label="Scan barcode" tone="text-fat-ink" icon={<BarcodeIcon width={24} height={24} />} onClick={onBarcode} />
        <Tile
          label="Enter manually"
          tone="text-fiber-ink"
          icon={<PenIcon width={24} height={24} />}
          onClick={() => onManual(mealType)}
        />
      </div>

      <form onSubmit={analyze} className="mt-4">
        <label className="mb-1.5 block px-1 text-sm font-bold text-muted" htmlFor="describe-food">
          {photo ? "Add a few words about the photo (optional)" : "Or just describe it"}
        </label>
        <div className="rounded-3xl bg-background transition focus-within:ring-2 focus-within:ring-accent-ink">
          <textarea
            id="describe-food"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={ANALYZE_TEXT_MAX}
            rows={2}
            placeholder="2 rotis, paneer bhurji and a small salad"
            className="block w-full resize-none rounded-3xl bg-transparent px-4 pt-3.5 text-[15px] outline-none placeholder:text-muted"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void analyze(e);
            }}
          />
          <div className="flex items-end gap-2 px-2 pb-2">
            {photo && (
              <div className="relative mb-1 ml-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
                <img src={photo.previewUrl} alt="Photo to analyze" className="h-16 w-16 rounded-2xl object-cover" />
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  aria-label="Remove photo"
                  className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full bg-primary text-on-primary shadow"
                >
                  <CloseIcon width={14} height={14} />
                </button>
              </div>
            )}
            <button
              type="submit"
              disabled={busy !== null || (!text.trim() && !photo)}
              className="press ml-auto inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-on-primary disabled:opacity-40"
            >
              {busy === "analyze" ? (
                <>
                  <span
                    className="size-4 animate-spin rounded-full border-2 border-on-primary/30 border-t-on-primary"
                    aria-hidden="true"
                  />
                  Estimating…
                </>
              ) : (
                <>
                  Estimate
                  <ArrowRightIcon width={16} height={16} strokeWidth={2.6} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">
          {error}
        </p>
      )}

      <div className="mt-5">
        <QuickFoodList library={library} onLog={logQuick} onError={setError} />
      </div>
    </>
  );
}

function Tile({
  label,
  icon,
  tone,
  onClick,
  disabled,
}: {
  label: string;
  icon: ReactNode;
  tone: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl bg-background px-2 text-center text-sm font-bold disabled:opacity-50"
    >
      <span className={tone} aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  );
}
