"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { AddFoodSheet } from "@/components/add/AddFoodSheet";
import { BarcodeScanner } from "@/components/add/BarcodeScanner";
import { useLiveSessionContext } from "@/components/LiveSessionProvider";
import { MEAL_META } from "@/components/meal-meta";
import { MealEditor, type MealEditorTarget } from "@/components/MealEditor";
import { Toast } from "@/components/Toast";
import { deleteMeal } from "@/lib/storage";
import type { Meal, MealType } from "@/lib/types";

type LogFoodContextValue = {
  /** Open the "Log food" sheet, optionally for a specific meal. */
  openLogFood: (mealType?: MealType | null) => void;
};

const LogFoodContext = createContext<LogFoodContextValue | null>(null);

type ToastState = { message: string; undo?: Meal[]; error?: boolean; success?: boolean };

/**
 * Owns every way of logging food outside a Live session, so the centre + in
 * the tab bar and each meal's + on Today open the same sheet from any page:
 * the Log food sheet, the barcode scanner, the manual form, and the
 * "Added to Dinner · Undo" toast that follows.
 */
export function LogFoodProvider({ children }: { children: ReactNode }) {
  const { controller } = useLiveSessionContext();
  const [sheet, setSheet] = useState<{ open: boolean; mealType: MealType | null }>({ open: false, mealType: null });
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState<MealEditorTarget | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const openLogFood = useCallback((mealType: MealType | null = null) => setSheet({ open: true, mealType }), []);
  const close = () => setSheet((s) => ({ ...s, open: false }));

  function onLogged(logged: Meal[]) {
    if (!logged.length) return;
    const kcal = logged.reduce((sum, m) => sum + m.calories, 0);
    const types = new Set(logged.map((m) => m.mealType));
    const where = types.size === 1 ? ` to ${MEAL_META[logged[0].mealType].label}` : "";
    setToast({
      message:
        logged.length === 1
          ? `Added${where} · ${kcal.toLocaleString()} kcal`
          : `Added ${logged.length} items${where} · ${kcal.toLocaleString()} kcal`,
      undo: logged,
      success: true,
    });
  }

  async function undo(meals: Meal[]) {
    setToast(null);
    try {
      for (const meal of meals) await deleteMeal(meal.id);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : "Couldn't undo that.", error: true });
    }
  }

  const value = useMemo(() => ({ openLogFood }), [openLogFood]);

  return (
    <LogFoodContext.Provider value={value}>
      {children}
      <AddFoodSheet
        open={sheet.open}
        mealType={sheet.mealType}
        onMealTypeChange={(mealType) => setSheet((s) => ({ ...s, mealType }))}
        onClose={close}
        onLogged={onLogged}
        onLive={() => {
          close();
          // start() must run directly in the tap handler so mobile browsers allow audio.
          void controller.start("food");
        }}
        onBarcode={() => {
          close();
          setScanning(true);
        }}
        onManual={(mealType) => {
          close();
          setManual({ mode: "add", at: new Date(), mealType: mealType ?? undefined });
        }}
      />
      <BarcodeScanner open={scanning} onClose={() => setScanning(false)} onLogged={onLogged} />
      <MealEditor target={manual} onClose={() => setManual(null)} onSaved={(message) => setToast({ message, success: true })} />
      {toast && (
        <Toast
          message={toast.message}
          error={toast.error}
          success={toast.success}
          duration={toast.undo ? 6000 : 4000}
          action={toast.undo ? { label: "Undo", onClick: () => void undo(toast.undo!) } : undefined}
          onDismiss={() => setToast(null)}
        />
      )}
    </LogFoodContext.Provider>
  );
}

export function useLogFood(): LogFoodContextValue {
  const value = useContext(LogFoodContext);
  if (!value) throw new Error("useLogFood must be used inside LogFoodProvider");
  return value;
}
