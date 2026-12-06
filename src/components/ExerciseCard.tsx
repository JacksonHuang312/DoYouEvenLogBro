"use client";

import { ArrowDown, ArrowUp, Check, Plus, Trophy, X } from "lucide-react";
import { memo, useState } from "react";
import { confirmDialog } from "@/lib/dialog";
import * as Draft from "@/lib/draft";
import type { DraftExercise } from "@/lib/draft";
import { DEFAULT_EFFORT_SCALE, effortLong, effortShort, type EffortScale } from "@/lib/effort";
import type { SetType, Unit } from "@/lib/types";
import { findRecords } from "@/lib/records";
import { formatNumber, kgTo, toKg } from "@/lib/units";
import type { RepRange } from "@/lib/game/progression";
import { NumberCell } from "./NumberCell";
import { RepTarget } from "./RepTarget";
import { RestPicker } from "./RestPicker";
import { SetPicker } from "./SetPicker";
import { ExerciseThumb } from "./ui";

const SET_TYPE_STYLE: Record<SetType, string> = {
  normal: "bg-rpg-surface-2 text-rpg-text",
  warmup: "bg-rpg-warn/20 text-rpg-warn",
  drop: "bg-rpg-epic/20 text-rpg-epic",
  failure: "bg-rpg-bad/20 text-rpg-bad",
};

// Set | Previous | Weight | Reps | ✓ | delete. Fits a 360px phone; below that the
// Previous column is hidden (its values still show as input placeholders). The set column is
// wide enough for its effort line ("2.5 RIR").
const GRID =
  "grid grid-cols-[2.5rem_minmax(0,1fr)_4.75rem_3.25rem_2.5rem_1.75rem] max-[359px]:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)_2.5rem_2rem] items-center gap-x-1.5 gap-y-2";
// Editing a saved workout: Set | Weight | Reps | delete (no Previous column or check marks).
const EDIT_GRID = "grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)_1.75rem] items-center gap-x-1.5 gap-y-2";

const TYPE_TITLE = { warmup: "Warm-up set", drop: "Drop set", failure: "Failure set" } as const;

/**
 * One exercise in a workout draft: header, rest timer setting and the set rows. `update` applies
 * a change to the draft it belongs to. With `editing` (a saved workout) every set counts, so the
 * rest timer, Previous column and check marks are hidden.
 *
 * Memoized: an edit only changes that exercise's object, so the other cards skip re-rendering
 * on every keystroke (`update` must be stable, e.g. from useCallback).
 */
export const ExerciseCard = memo(function ExerciseCard({
  exercise: ex,
  unit,
  isFirst,
  isLast,
  update,
  editing = false,
  onRepRange,
  savesToRoutine = false,
  effortScale = DEFAULT_EFFORT_SCALE,
}: {
  exercise: DraftExercise;
  unit: Unit;
  isFirst: boolean;
  isLast: boolean;
  update: (fn: (w: Draft.DraftWorkout) => Draft.DraftWorkout) => void;
  editing?: boolean;
  /** Saves a changed target rep range (null clears it). Without it the target row isn't shown. */
  onRepRange?: (exKey: string, range: RepRange | null) => void;
  /** Whether a changed range is saved to a routine (else it lasts for this workout only). */
  savesToRoutine?: boolean;
  /** How set effort shows: RPE or reps in reserve (Settings). */
  effortScale?: EffortScale;
}) {
  const labels = Draft.setLabels(ex.sets);
  // The set whose type and effort picker is open.
  const [picking, setPicking] = useState<string | null>(null);
  const pickedIndex = ex.sets.findIndex((s) => s.key === picking);
  const picked = pickedIndex >= 0 ? ex.sets[pickedIndex] : null;
  // Trophies on record sets: while logging only once checked off; when editing, every set counts.
  const records = findRecords(
    ex.sets.map((s) => (editing || s.done ? s : { ...s, reps: null })),
    ex.bests,
  );
  const iconBtn = "flex h-11 w-11 items-center justify-center text-rpg-muted active:bg-rpg-surface-2 disabled:opacity-30";

  async function onRemove() {
    const ok = await confirmDialog({
      title: `Remove ${ex.name}?`,
      message: "Its sets in this workout will be removed too.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (ok) update((w) => Draft.removeExercise(w, ex.key));
  }

  return (
    // One exercise per section, ruled off by a hairline like the RPG screens (GAME_DESIGN.md 13.41).
    <section className="border-b border-rpg-line px-5 py-4">
      <div className="mb-2 flex items-center gap-0.5">
        <ExerciseThumb exerciseId={ex.exerciseId} size={40} />
        <h2 className="ml-2 min-w-0 flex-1 truncate font-rpg-body text-base font-semibold normal-case text-rpg-accent">{ex.name}</h2>
        <button aria-label="Move up" disabled={isFirst} className={iconBtn} onClick={() => update((w) => Draft.moveExercise(w, ex.key, -1))}>
          <ArrowUp size={18} />
        </button>
        <button aria-label="Move down" disabled={isLast} className={iconBtn} onClick={() => update((w) => Draft.moveExercise(w, ex.key, 1))}>
          <ArrowDown size={18} />
        </button>
        <button aria-label="Remove exercise" className={iconBtn} onClick={onRemove}>
          <X size={18} />
        </button>
      </div>

      {/* Hevy-style notes under the name (13.53): grows as you type, saved with the workout. */}
      <textarea
        aria-label={`Notes for ${ex.name}`}
        value={ex.note ?? ""}
        onChange={(e) => update((w) => Draft.setNote(w, ex.key, e.target.value))}
        maxLength={Draft.MAX_EXERCISE_NOTE_LENGTH}
        rows={1}
        placeholder="Add notes here..."
        // Pulled out by its padding so the text lines up with the thumbnail, with room when focused.
        className="-mx-2 mb-2 block min-h-11 w-[calc(100%+1rem)] resize-none bg-transparent px-2 py-2.5 text-sm text-rpg-text outline-none field-sizing-content placeholder:text-rpg-muted focus:bg-rpg-surface-2"
      />

      {!editing && (
        <div className="mb-3">
          <RestPicker
            value={ex.restSec}
            exerciseName={ex.name}
            onChange={(sec) => update((w) => Draft.setRest(w, ex.key, sec))}
          />
        </div>
      )}

      {!editing && onRepRange && (
        <RepTarget exercise={ex} unit={unit} savesToRoutine={savesToRoutine} onSave={(range) => onRepRange(ex.key, range)} />
      )}

      <div className={editing ? EDIT_GRID : GRID}>
        <span className="text-center text-[11px] text-rpg-muted">SET</span>
        {!editing && <span className="text-[11px] text-rpg-muted max-[359px]:hidden">PREVIOUS</span>}
        <span className="text-center text-[11px] text-rpg-muted">{unit === "lb" ? "LBS" : "KG"}</span>
        <span className="text-center text-[11px] text-rpg-muted">REPS</span>
        {!editing && (
          <span className="flex justify-center text-rpg-muted">
            <Check size={14} />
          </span>
        )}
        <span />

        {ex.sets.map((set, i) => {
          const prev = ex.previous?.[i];
          const prevWeight = prev?.weightKg != null ? formatNumber(kgTo(unit, prev.weightKg)) : undefined;
          return (
            <div key={set.key} className="contents">
              <button
                aria-label={`Set ${labels[i]}, ${set.type}${set.rpe != null ? `, ${effortLong(set.rpe, effortScale)}` : ""}${records[i] ? ", personal record" : ""}. Tap to change type or effort`}
                aria-haspopup="dialog"
                onClick={() => setPicking(set.key)}
                className={`relative flex h-11 flex-col items-center justify-center font-semibold leading-none ${SET_TYPE_STYLE[set.type]}`}
              >
                {labels[i]}
                {set.rpe != null && (
                  <span className="mt-0.5 whitespace-nowrap text-[9px] font-medium tracking-tight opacity-80">
                    {effortShort(set.rpe, effortScale)}
                  </span>
                )}
                {records[i] && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rpg-legendary text-rpg-bg">
                    <Trophy size={11} strokeWidth={2.5} />
                  </span>
                )}
              </button>
              {!editing && (
                <span className="truncate text-xs text-rpg-muted max-[359px]:hidden">
                  {prev ? `${prevWeight ?? "BW"} × ${prev.reps}` : "-"}
                </span>
              )}
              <NumberCell
                key={unit}
                label="Weight"
                decimal
                value={set.weightKg == null ? null : kgTo(unit, set.weightKg)}
                placeholder={prevWeight}
                onChange={(v) =>
                  update((w) => Draft.updateSet(w, ex.key, set.key, { weightKg: v == null ? null : toKg(unit, v) }))
                }
                className="h-11"
              />
              <NumberCell
                label="Reps"
                value={set.reps}
                placeholder={prev ? String(prev.reps) : undefined}
                onChange={(v) => update((w) => Draft.updateSet(w, ex.key, set.key, { reps: v }))}
                className="h-11"
              />
              {!editing && (
                <button
                  aria-label={set.done ? "Mark set not done" : "Mark set done"}
                  aria-pressed={set.done}
                  onClick={() => update((w) => Draft.toggleDone(w, ex.key, set.key))}
                  className={`flex h-11 items-center justify-center ${
                    set.done ? "bg-rpg-accent text-rpg-on-accent" : "bg-rpg-surface-2 text-rpg-muted"
                  }`}
                >
                  <Check size={18} strokeWidth={3} />
                </button>
              )}
              <button
                aria-label="Delete set"
                onClick={() => update((w) => Draft.removeSet(w, ex.key, set.key))}
                className="flex h-11 items-center justify-center text-rpg-muted active:text-rpg-bad"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>

      {picked && (
        <SetPicker
          open
          title={picked.type === "normal" ? `Set ${labels[pickedIndex]}` : TYPE_TITLE[picked.type]}
          exerciseName={ex.name}
          type={picked.type}
          rpe={picked.rpe ?? null}
          scale={effortScale}
          onType={(type) => update((w) => Draft.setSetType(w, ex.key, picked.key, type))}
          onRpe={(rpe) => update((w) => Draft.setRpe(w, ex.key, picked.key, rpe))}
          onClose={() => setPicking(null)}
        />
      )}

      <button
        onClick={() => update((w) => Draft.addSet(w, ex.key))}
        className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 border border-rpg-line-strong text-[13px] text-rpg-text-2"
      >
        <Plus size={16} /> Add Set
      </button>
    </section>
  );
});
