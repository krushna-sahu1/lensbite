"use client";

import { useState, useSyncExternalStore } from "react";
import { BowlIcon, CheckIcon, GoogleIcon, LogoMark } from "@/components/icons";
import { Ring } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

const noSubscribe = () => () => {};

/** Set just before the Google round trip; the callback route reads and clears it. */
const NEXT_COOKIE = "lensbite-next";

function rememberNext(next: string | null) {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return;
  document.cookie = `${NEXT_COOKIE}=${encodeURIComponent(next)}; Path=/; Max-Age=600; SameSite=Lax`;
}

/** A query parameter of the current URL (null while server rendering). */
function useQueryParam(name: string): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}

export default function LoginPage() {
  const callbackError = useQueryParam("error");
  const next = useQueryParam("next");
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signInWithGoogle() {
    setSigningIn(true);
    setError(null);
    // Carry the page the user was trying to reach through the OAuth round trip.
    rememberNext(next);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    // On success the browser is already navigating to Google; only failures land here.
    if (error) {
      setError(error.message);
      setSigningIn(false);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden px-5 pb-[max(env(safe-area-inset-bottom),2rem)] pt-[max(env(safe-area-inset-top),2.5rem)]">
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#0f3b2c] text-[#34c77f]" aria-hidden="true">
          <LogoMark width={24} height={24} strokeWidth={2.2} />
        </span>
        <span className="font-display text-[22px] font-bold">LensBite</span>
      </div>

      {/* A peek at the app: what you get after signing in. */}
      <div className="relative mt-8 h-64 shrink-0" aria-hidden="true">
        <div className="card absolute left-1 top-2 flex w-[15rem] -rotate-3 items-center justify-between p-4 animate-[fade-up_0.5s_ease-out]">
          <span>
            <span className="num-xl block text-[2.125rem]">1,240</span>
            <span className="text-[13px] font-semibold text-muted">Calories left</span>
          </span>
          <Ring value={0.41} size={64} stroke={9} color="var(--accent)" track="var(--track)" />
        </div>
        <div className="card absolute right-0 top-[6.5rem] flex w-[15.5rem] rotate-2 items-center gap-3 p-3.5 animate-[fade-up_0.6s_ease-out]">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-carbs-soft text-carbs-ink">
            <BowlIcon width={24} height={24} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-bold">Paneer tikka bowl</span>
            <span className="block text-[13px] text-muted">640 kcal · P 24g</span>
          </span>
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-white">
            <CheckIcon width={14} height={14} strokeWidth={3.4} />
          </span>
        </div>
        <p className="absolute bottom-0 left-4 max-w-[15rem] rounded-[1.25rem] rounded-bl-md bg-primary px-4 py-3 text-sm leading-snug text-on-primary shadow-hero animate-[fade-up_0.7s_ease-out]">
          “Logged. You’ve got 1,240 left, and dinner’s wide open.”
        </p>
      </div>

      <div className="mt-8">
        <h1 className="font-display text-[2.25rem] font-bold leading-[1.08] tracking-tight">
          Point your camera.
          <br />
          Know what you eat.
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-muted">
          Ask out loud and get calories and macros back. LensBite logs the meal when you say so. No searching, no weighing.
        </p>
      </div>

      <div className="mt-auto pt-8">
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          disabled={signingIn}
          aria-busy={signingIn}
          className="press flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-primary px-5 text-base font-bold text-on-primary disabled:opacity-60"
        >
          {signingIn ? (
            <>
              <span
                className="size-5 animate-spin rounded-full border-2 border-on-primary/40 border-t-on-primary"
                aria-hidden="true"
              />
              Signing in…
            </>
          ) : (
            <>
              <span className="flex size-7 items-center justify-center rounded-full bg-white" aria-hidden="true">
                <GoogleIcon width={16} height={16} />
              </span>
              Continue with Google
            </>
          )}
        </button>
        <p className="mt-3 text-center text-xs text-muted">Google only signs you in. Nothing is ever posted.</p>

        {(error || callbackError) && (
          <p role="alert" className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-center text-sm text-danger-ink">
            {error || callbackError}
          </p>
        )}
      </div>
    </main>
  );
}
