"use client";

import { useEffect, useState } from "react";
import { adjustRest, stopRest } from "@/lib/draft";
import { formatClock } from "@/lib/format";
import { useWorkout } from "./WorkoutProvider";

function beep() {
  try {
    navigator.vibrate?.([200, 100, 200]);
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.frequency.value = 880;
    osc.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
    osc.onended = () => ctx.close();
  } catch {
    // Audio or vibration unavailable; the timer still clears.
  }
}

/** Floating rest countdown, derived from an end timestamp so it can't drift in background tabs. */
export function RestTimer() {
  const { draft, update } = useWorkout();
  const endsAt = draft?.restEndsAt ?? null;
  const total = draft?.restTotalSec ?? 0;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt == null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) {
        clearInterval(id);
        beep();
        update(stopRest);
      }
    }, 250);
    return () => clearInterval(id);
  }, [endsAt, update]);

  if (endsAt == null) return null;
  const remaining = Math.min(Math.max(0, endsAt - now), total * 1000);
  const pct = total ? (remaining / (total * 1000)) * 100 : 0;
  const btn = "min-h-11 min-w-11 border border-rpg-line-strong px-2 text-[13px] text-rpg-text-2";

  return (
    // Phones: just above the 4rem tab bar, which itself sits above the iPhone home bar.
    // Desktop: no tab bar, so near the bottom, centered in the area right of the sidebar.
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] z-10 mx-auto max-w-[28rem] px-3 font-rpg-body lg:bottom-6 lg:left-64">
      <div className="overflow-hidden border border-rpg-line-strong bg-rpg-surface text-rpg-text">
        <div className="h-1 bg-rpg-accent" style={{ width: `${pct}%` }} />
        <div className="flex items-center gap-2 px-3 py-2">
          <span className="text-[11px] uppercase text-rpg-muted">Rest</span>
          <span className="flex-1 font-rpg-head text-3xl font-semibold tabular-nums">{formatClock(remaining)}</span>
          <button className={btn} onClick={() => update((w) => adjustRest(w, -15))}>
            -15
          </button>
          <button className={btn} onClick={() => update((w) => adjustRest(w, 15))}>
            +15
          </button>
          <button
            className="min-h-11 bg-rpg-text px-3 text-[13px] font-semibold text-rpg-bg"
            onClick={() => update(stopRest)}
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}
