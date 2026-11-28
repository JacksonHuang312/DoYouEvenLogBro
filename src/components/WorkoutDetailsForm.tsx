"use client";

/* eslint-disable @next/next/no-img-element -- inline data-URL photo; next/image adds nothing here */
import { ImagePlus, Trophy } from "lucide-react";
import { useRef, useState } from "react";
import { errorDialog } from "@/lib/dialog";
import { type DraftWorkout, MAX_DESCRIPTION_LENGTH } from "@/lib/draft";
import { formatShortDuration } from "@/lib/format";
import { photoToJpeg } from "@/lib/image";
import type { Unit, Workout } from "@/lib/types";
import { formatVolume } from "./WorkoutSummary";

/** "2026-10-12T18:05" in local time, the format <input type="datetime-local"> uses. */
function toLocalInput(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const MAX_DURATION_MIN = 24 * 60;

/**
 * The Hevy-style "Save Workout" fields, shared by finishing a workout and editing a saved one:
 * photo, title, description, start time and duration, plus a summary of what will be saved.
 */
export function WorkoutDetailsForm({
  draft,
  update,
  durationMin,
  setDurationMin,
  preview,
  unit,
}: {
  draft: DraftWorkout;
  update: (fn: (w: DraftWorkout) => DraftWorkout) => void;
  durationMin: number;
  setDurationMin: (min: number) => void;
  /** What will be saved, for the summary row. */
  preview: Workout;
  unit: Unit;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // Latest allowed start time; read once so rendering stays pure.
  const [now] = useState(() => Date.now());

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // so picking the same file again still fires onChange
    if (!file) return;
    setBusy(true);
    try {
      const photo = await photoToJpeg(file);
      update((w) => ({ ...w, photo }));
    } catch (err) {
      await errorDialog("Couldn't use that photo", err);
    } finally {
      setBusy(false);
    }
  }

  const field = "min-h-11 w-full border border-rpg-line-strong bg-rpg-bg px-3 py-2.5 text-sm text-rpg-text outline-none focus:border-rpg-accent";

  return (
    <div className="space-y-5 px-5 pt-4">
      {/* The size sits on a wrapper: on touch screens fields are max(16px, 1em) of their parent (globals.css). */}
      <div className="font-rpg-head text-2xl font-semibold uppercase">
        <input
          aria-label="Workout title"
          value={draft.name}
          onChange={(e) => update((w) => ({ ...w, name: e.target.value }))}
          maxLength={100}
          placeholder="Workout title"
          className="w-full bg-transparent py-1.5 uppercase outline-none placeholder:text-rpg-muted"
        />
      </div>

      <dl className={`grid border-y border-rpg-line-soft py-3 ${preview.recordCount ? "grid-cols-4" : "grid-cols-3"}`}>
        <div>
          <dt className="text-[11px] text-rpg-muted">Duration</dt>
          <dd className="text-sm font-semibold tabular-nums">{formatShortDuration(durationMin * 60_000)}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-rpg-muted">Volume</dt>
          <dd className="text-sm font-semibold tabular-nums">{formatVolume(unit, preview.volumeKg)}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-rpg-muted">Sets</dt>
          <dd className="text-sm font-semibold tabular-nums">{preview.setCount}</dd>
        </div>
        {preview.recordCount ? (
          <div>
            <dt className="text-[11px] text-rpg-muted">Records</dt>
            <dd className="flex items-center gap-1 text-sm font-semibold tabular-nums">
              <Trophy size={15} className="text-rpg-legendary" />
              {preview.recordCount}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
        <label className="block">
          <span className="mb-1 block text-[11px] text-rpg-muted">Started</span>
          <input
            type="datetime-local"
            value={toLocalInput(draft.startedAt)}
            max={toLocalInput(now)}
            onChange={(e) => {
              const t = new Date(e.target.value).getTime();
              if (!Number.isNaN(t)) update((w) => ({ ...w, startedAt: t }));
            }}
            className={`${field} [color-scheme:dark]`}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] text-rpg-muted">Minutes</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_DURATION_MIN}
            value={durationMin || ""}
            onChange={(e) => setDurationMin(Math.min(MAX_DURATION_MIN, Math.max(0, Math.round(Number(e.target.value)))))}
            className={`${field} tabular-nums`}
          />
        </label>
      </div>

      {draft.photo ? (
        <figure className="relative overflow-hidden bg-rpg-surface">
          <img src={draft.photo} alt="Workout photo" className="max-h-96 w-full object-contain" />
          <div className="absolute bottom-2 right-2 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="min-h-11 border border-rpg-line-strong bg-rpg-bg px-3 text-[13px]"
            >
              {busy ? "Processing..." : "Change"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => update((w) => ({ ...w, photo: null }))}
              className="min-h-11 border border-rpg-line-strong bg-rpg-bg px-3 text-[13px] text-rpg-bad"
            >
              Remove
            </button>
          </div>
        </figure>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 border border-dashed border-rpg-line-strong py-8 text-rpg-muted"
        >
          <ImagePlus size={28} />
          <span className="text-[13px]">{busy ? "Processing..." : "Add a photo"}</span>
        </button>
      )}
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

      <label className="block">
        <span className="mb-1 block text-[11px] text-rpg-muted">Description</span>
        <textarea
          value={draft.description ?? ""}
          onChange={(e) => update((w) => ({ ...w, description: e.target.value }))}
          maxLength={MAX_DESCRIPTION_LENGTH}
          rows={3}
          placeholder="How did it go? Leave some notes here..."
          className={`${field} resize-none field-sizing-content min-h-24 placeholder:text-rpg-muted`}
        />
      </label>
    </div>
  );
}
