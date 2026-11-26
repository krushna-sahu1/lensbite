"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cardKey, LIVE_MODE_INFO, LIVE_MODES, type LiveCard, type LiveMode } from "@/lib/live-cards";
import type { LiveSessionController, LiveState } from "@/lib/live-session";
import { CameraIcon, CheckIcon, CompareIcon, FridgeIcon, LabelIcon, MenuBookIcon, MicIcon } from "./icons";
import { ComparisonCard, FoodEstimateCard, MenuCard, RecipesCard } from "./LiveCards";
import { ProductCard } from "./ProductCard";

const MODE_ICONS: Record<LiveMode, typeof CameraIcon> = {
  food: CameraIcon,
  label: LabelIcon,
  menu: MenuBookIcon,
  fridge: FridgeIcon,
  compare: CompareIcon,
};

function Card({ card, controller }: { card: LiveCard; controller: LiveSessionController }) {
  const close = () => controller.dismissCard();
  switch (card.kind) {
    case "food":
      return (
        <FoodEstimateCard
          food={card.food}
          onLog={(factor, mealType) => controller.logFoodCard(factor, mealType)}
          onClose={close}
        />
      );
    case "product":
      return <ProductCard product={card.product} onClose={close} />;
    case "menu":
      return <MenuCard menu={card.menu} onClose={close} />;
    case "recipes":
      return <RecipesCard recipes={card.recipes} onClose={close} />;
    case "comparison":
      return <ComparisonCard comparison={card.comparison} onClose={close} />;
  }
}

const STATUS_LABEL: Record<LiveState["status"], string> = {
  idle: "",
  starting: "Starting camera & mic…",
  connecting: "Connecting…",
  live: "Listening",
  reconnecting: "Reconnecting…",
  ended: "Session ended",
  error: "Something went wrong",
};

/**
 * Full-screen camera you talk to. The camera opens out of the + button,
 * scan corners frame the food, the latest line of the conversation shows as a
 * caption (the full transcript is one tap away), and cards slide up from the
 * bottom like a sheet.
 */
export function LiveView({ controller, state }: { controller: LiveSessionController; state: LiveState }) {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  // Callback ref: hands the <video> element to the controller so it can show the stream.
  const videoRef = useCallback((el: HTMLVideoElement | null) => controller.attachVideo(el), [controller]);
  const hasCamera = !!state.stream?.getVideoTracks().length;
  const busy = state.status === "starting" || state.status === "connecting";
  const over = state.status === "ended" || state.status === "error";
  const live = state.status === "live";

  // The newest spoken line (either side) is the caption.
  const lastLine = [...state.transcript].reverse().find((e) => e.role !== "event");
  const lastEvent = [...state.transcript].reverse().find((e) => e.role === "event");

  // Keep the newest transcript line in view.
  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [state.transcript, showTranscript]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0b0f0d] text-white animate-[iris_0.42s_cubic-bezier(0.22,1,0.36,1)]"
      role="dialog"
      aria-modal="true"
      aria-label="Live session"
    >
      {/* Camera preview */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${hasCamera ? "opacity-100" : "opacity-0"}`}
      />
      {!hasCamera && !over && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <div className="flex size-32 items-center justify-center rounded-full bg-white/5">
            <MicIcon width={40} height={40} className="text-white/60" />
          </div>
        </div>
      )}

      {/* Top: status, End, camera modes */}
      <header className="relative z-10 space-y-3 bg-gradient-to-b from-black/60 to-transparent px-4 pb-6 pt-[max(env(safe-area-inset-top),1rem)]">
        <div className="flex items-start justify-between gap-3">
          {!over && (
            <div className="flex flex-col gap-2">
              <span className="inline-flex h-9 w-fit items-center gap-2 rounded-full bg-black/60 px-3.5 text-sm font-bold">
                <span
                  className={`size-2 rounded-full ${live ? "bg-[#34c77f]" : "animate-pulse bg-[#f5a54a]"}`}
                  aria-hidden="true"
                />
                <span aria-live="polite">{state.modelSpeaking ? "Speaking" : STATUS_LABEL[state.status]}</span>
              </span>
              {state.silenceCountdown !== null && (
                <span className="w-fit rounded-full bg-white px-3 py-1.5 text-xs font-bold text-over-ink">
                  Quiet for a while. Ending in {state.silenceCountdown}s
                </span>
              )}
            </div>
          )}
          {!over && (
            <button
              type="button"
              onClick={() => controller.end()}
              className="press ml-auto h-10 rounded-full bg-black/60 px-4 text-sm font-bold"
            >
              End
            </button>
          )}
        </div>

        {!over && (
          // Mode chips: what the camera is looking at. The agent can switch them too.
          <div role="radiogroup" aria-label="Camera mode" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {LIVE_MODES.map((mode) => {
              const Icon = MODE_ICONS[mode];
              const active = state.mode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => controller.setMode(mode)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition ${
                    active ? "bg-white text-[#142019]" : "bg-black/55 text-white hover:bg-black/70"
                  }`}
                >
                  <Icon width={16} height={16} />
                  {LIVE_MODE_INFO[mode].label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {state.notice && !over && (
        <p className="relative z-10 mx-4 rounded-2xl bg-white px-4 py-2.5 text-sm font-medium text-over-ink">{state.notice}</p>
      )}

      {/* Middle: scan corners while looking; the card when there is one. */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-end px-3 pb-2">
        {!over && !state.card && (
          <div className="pointer-events-none absolute inset-x-10 top-[6%] bottom-[22%]" aria-hidden="true">
            <ScanCorners key={state.mode} />
          </div>
        )}
        {!over && !state.card && state.labelMode && (
          <p className="relative mx-auto mb-3 w-fit rounded-full bg-black/60 px-3.5 py-1.5 text-center text-xs font-semibold">
            Sharp mode: fill the frame with the text and hold steady
          </p>
        )}
        {!over && state.card && (
          <div className="max-h-full overflow-y-auto overscroll-contain animate-[sheet-in_0.32s_cubic-bezier(0.32,0.72,0,1)]">
            <Card key={cardKey(state.card)} card={state.card} controller={controller} />
          </div>
        )}
      </div>

      {/* Caption + controls */}
      {!over && (
        <footer className="relative z-10 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-6">
          {showTranscript ? (
            <div
              ref={transcriptRef}
              className="mask-fade-top mb-4 max-h-[34vh] space-y-2 overflow-y-auto pr-1"
              aria-label="Transcript"
            >
              {state.transcript.map((entry) =>
                entry.role === "event" ? (
                  <p key={entry.id} className="text-center">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#34c77f] px-3 py-1 text-xs font-bold text-[#0b2a1f]">
                      <CheckIcon width={12} height={12} strokeWidth={3.4} />
                      {entry.text}
                    </span>
                  </p>
                ) : (
                  <div key={entry.id} className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}>
                    <p
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
                        entry.role === "user" ? "rounded-br-md bg-white text-[#142019]" : "rounded-bl-md bg-black/65 text-white"
                      } ${entry.final ? "" : "opacity-80"}`}
                    >
                      {entry.text}
                    </p>
                  </div>
                ),
              )}
            </div>
          ) : (
            <div className="mb-4 min-h-12" aria-live="polite">
              {lastEvent && lastEvent.id > (lastLine?.id ?? -1) ? (
                <p className="text-center">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#34c77f] px-3.5 py-1.5 text-sm font-bold text-[#0b2a1f]">
                    <CheckIcon width={14} height={14} strokeWidth={3.4} />
                    {lastEvent.text}
                  </span>
                </p>
              ) : lastLine ? (
                <p className="mx-auto line-clamp-3 max-w-sm rounded-2xl bg-black/60 px-4 py-2.5 text-center text-[15px] leading-snug">
                  {lastLine.role === "user" && <span className="sr-only">You: </span>}
                  {lastLine.text}
                </p>
              ) : live ? (
                <p className="mx-auto max-w-sm text-center text-[15px] font-medium text-white/85">
                  {LIVE_MODE_INFO[state.mode].hint}
                </p>
              ) : null}
            </div>
          )}

          <div className="grid grid-cols-3 items-center">
            <ActivityIndicator speaking={state.modelSpeaking} micLevel={state.micLevel} busy={busy} />
            <button
              type="button"
              onClick={() => controller.end()}
              aria-label="End session"
              className="press flex size-16 items-center justify-self-center rounded-full border-[3px] border-white"
            >
              <span className="m-auto size-6 rounded-md bg-[#f08a24]" />
            </button>
            <button
              type="button"
              onClick={() => setShowTranscript((s) => !s)}
              aria-pressed={showTranscript}
              className="press h-11 justify-self-end rounded-full bg-black/55 px-4 text-sm font-bold"
            >
              {showTranscript ? "Hide" : "Transcript"}
            </button>
          </div>
        </footer>
      )}

      {busy && (
        <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center" aria-hidden="true">
          <div className="size-14 animate-spin rounded-full border-4 border-white/20 border-t-white" />
        </div>
      )}

      {/* Ended / error card */}
      {over && (
        <div className="absolute inset-0 z-20 flex items-end justify-center bg-black/70 p-4 pb-[max(env(safe-area-inset-bottom),1rem)] sm:items-center">
          <div className="w-full max-w-sm rounded-[1.75rem] bg-surface p-6 text-center text-foreground animate-[sheet-in_0.3s_cubic-bezier(0.32,0.72,0,1)]">
            <p className="font-display text-xl font-bold">{STATUS_LABEL[state.status]}</p>
            {state.message && <p className="mt-2 text-sm leading-relaxed text-muted">{state.message}</p>}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => controller.dismiss()}
                className="press min-h-12 flex-1 rounded-full bg-track font-bold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => void controller.start(state.mode)}
                className="press min-h-12 flex-1 rounded-full bg-primary font-bold text-on-primary"
              >
                Go Live again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Four rounded corners that settle in like an autofocus lock. */
function ScanCorners() {
  const corner = "absolute size-11 border-white";
  return (
    <div className="absolute inset-0 animate-[focus-in_0.36s_cubic-bezier(0.22,1,0.36,1)]">
      <span className={`${corner} left-0 top-0 rounded-tl-[1.5rem] border-l-4 border-t-4`} />
      <span className={`${corner} right-0 top-0 rounded-tr-[1.5rem] border-r-4 border-t-4`} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-[1.5rem] border-b-4 border-l-4`} />
      <span className={`${corner} bottom-0 right-0 rounded-br-[1.5rem] border-b-4 border-r-4`} />
    </div>
  );
}

/** Left of the stop button: the waveform while the AI talks, mic level otherwise. */
function ActivityIndicator({ speaking, micLevel, busy }: { speaking: boolean; micLevel: number; busy: boolean }) {
  if (busy) return <div />;
  return (
    <div className="flex flex-col items-start gap-1 text-xs font-semibold text-white/85">
      <span className="flex h-7 items-center gap-[3px]" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => {
          const level = Math.max(0.15, Math.min(1, micLevel * (0.6 + (i % 5) / 5)));
          return (
            <span
              key={i}
              className={`w-[3px] origin-center rounded-full ${speaking ? "bg-[#34c77f]" : "bg-white"}`}
              style={
                speaking
                  ? { height: "100%", animation: `wave ${0.7 + (i % 4) * 0.12}s ease-in-out ${i * 0.06}s infinite` }
                  : { height: `${level * 100}%`, transition: "height 80ms linear" }
              }
            />
          );
        })}
      </span>
      <span className="flex items-center gap-1">
        <MicIcon width={12} height={12} />
        {speaking ? "Speaking" : "Listening"}
      </span>
    </div>
  );
}
