"use client";

import { ChevronLeft, Minus, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useProfile } from "@/components/AuthProvider";
import { errorDialog } from "@/lib/dialog";
import { DEFAULT_REST_SEC } from "@/lib/draft";
import { rangeOf, repRangeProblem, stepKgFor, withRepRange } from "@/lib/game/progression";
import { PROGRESSION } from "@/lib/game/config";
import { saveRoutine } from "@/lib/routines";
import { formatNumber, kgTo, toKg } from "@/lib/units";
import type { Routine, RoutineExercise } from "@/lib/types";
import { ExercisePicker } from "./ExercisePicker";
import { RestPicker } from "./RestPicker";
import { NumberCell } from "./NumberCell";
import { RpgScreen } from "./rpg/RpgScreen";
import { PRIMARY } from "./settingsUi";
import { ExerciseThumb } from "./ui";

const MAX_SETS = 20;

/** A 44px square − / + button for the set count. */
const STEPPER = "flex h-11 w-11 items-center justify-center border border-rpg-line-strong text-rpg-text-2 disabled:opacity-30";

/** Create or edit a routine, in the RPG layout (GAME_DESIGN.md 13.42): one hairline section per exercise. */
export function RoutineEditor({ uid, initial, isNew }: { uid: string; initial: Routine; isNew: boolean }) {
  const router = useRouter();
  const { unit } = useProfile();
  const [name, setName] = useState(initial.name);
  const [exercises, setExercises] = useState<RoutineExercise[]>(initial.exercises);
  const [picking, setPicking] = useState(false);

  const problems = exercises.map((e) => repRangeProblem(e.repMin, e.repMax));
  const canSave = name.trim().length > 0 && exercises.length > 0 && problems.every((p) => p == null);
  const patch = (i: number, p: Partial<RoutineExercise>) =>
    setExercises((list) => list.map((e, j) => (j === i ? { ...e, ...p } : e)));

  function onSave() {
    if (!canSave) return;
    // Not awaited: the routines listener shows it immediately, even offline.
    saveRoutine(uid, { ...initial, name: name.trim().slice(0, 100), exercises }).catch((e: Error) =>
      errorDialog("Couldn't save routine", e),
    );
    router.push("/workout");
  }

  return (
    <RpgScreen>
      {/* The RPG header, kept on screen: Cancel as its small line, Save on the right. */}
      <div className="sticky top-0 z-10 flex items-end gap-3 border-b border-rpg-line bg-rpg-bg px-5 pb-3 pt-3">
        <div className="min-w-0 flex-1">
          <button onClick={() => router.back()} className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-xs text-rpg-accent">
            <ChevronLeft size={14} aria-hidden />
            Cancel
          </button>
          <h1 className="font-rpg-head text-[28px] font-bold uppercase leading-tight">{isNew ? "Create Routine" : "Edit Routine"}</h1>
        </div>
        <button onClick={onSave} disabled={!canSave} className={PRIMARY}>
          Save
        </button>
      </div>

      {/* The size sits on a wrapper: on touch screens fields are max(16px, 1em) of their parent (globals.css). */}
      <div className="border-b border-rpg-line px-5 py-3 font-rpg-head text-2xl font-semibold uppercase">
        <input
          aria-label="Routine title"
          placeholder="Routine title"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-transparent py-1.5 uppercase outline-none placeholder:text-rpg-muted"
        />
      </div>

      {exercises.map((ex, i) => (
        <section key={`${ex.exerciseId}-${i}`} className="border-b border-rpg-line px-5 py-4 text-sm">
          <div className="flex items-center gap-3">
            <ExerciseThumb exerciseId={ex.exerciseId} size={40} />
            <h2 className="min-w-0 flex-1 font-rpg-body text-base font-semibold normal-case text-rpg-accent">{ex.name}</h2>
            <button
              aria-label={`Remove ${ex.name}`}
              onClick={() => setExercises((list) => list.filter((_, j) => j !== i))}
              className="flex h-11 w-11 items-center justify-center text-rpg-muted"
            >
              <X size={18} />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-rpg-muted">Sets</span>
              <button aria-label="Fewer sets" disabled={ex.sets <= 1} onClick={() => patch(i, { sets: ex.sets - 1 })} className={STEPPER}>
                <Minus size={16} />
              </button>
              <span className="w-6 text-center font-semibold tabular-nums">{ex.sets}</span>
              <button aria-label="More sets" disabled={ex.sets >= MAX_SETS} onClick={() => patch(i, { sets: ex.sets + 1 })} className={STEPPER}>
                <Plus size={16} />
              </button>
            </div>
            <RestPicker value={ex.restSec} exerciseName={ex.name} onChange={(sec) => patch(i, { restSec: sec })} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-rpg-muted">Target reps</span>
            <div className="flex items-center gap-2">
              <div className="w-14">
                <NumberCell
                  className="min-h-11"
                  label={`Minimum reps for ${ex.name}`}
                  placeholder="min"
                  value={ex.repMin ?? null}
                  onChange={(n) => setExercises((list) => list.map((e, j) => (j === i ? withRepRange(e, { repMin: n }) : e)))}
                />
              </div>
              <span className="text-rpg-muted">to</span>
              <div className="w-14">
                <NumberCell
                  className="min-h-11"
                  label={`Maximum reps for ${ex.name}`}
                  placeholder="max"
                  value={ex.repMax ?? null}
                  onChange={(n) => setExercises((list) => list.map((e, j) => (j === i ? withRepRange(e, { repMax: n }) : e)))}
                />
              </div>
            </div>
            {rangeOf(ex) && (
              <div className="flex items-center gap-2">
                <span className="text-rpg-muted">Add</span>
                <div className="w-16">
                  <NumberCell
                    className="min-h-11"
                    decimal
                    label={`Weight step for ${ex.name}`}
                    placeholder={formatNumber(PROGRESSION.defaultStep[unit])}
                    value={ex.stepKg == null ? null : Math.round(kgTo(unit, ex.stepKg) * 100) / 100}
                    onChange={(n) =>
                      setExercises((list) =>
                        list.map((e, j) => (j === i ? withRepRange(e, { stepKg: n != null && n > 0 ? toKg(unit, n) : null }) : e)),
                      )
                    }
                  />
                </div>
                <span className="text-rpg-muted">{unit}</span>
              </div>
            )}
          </div>
          {problems[i] && (
            <p role="alert" className="mt-2 text-[13px] text-rpg-bad">
              {problems[i]}
            </p>
          )}
          {rangeOf(ex) && (
            <p className="mt-2 text-xs text-rpg-muted">
              Target {ex.repMin}-{ex.repMax} reps, adding {formatNumber(kgTo(unit, stepKgFor(unit, ex.stepKg)))} {unit} at a time.
            </p>
          )}
        </section>
      ))}

      <div className="px-5 py-4">
        <button onClick={() => setPicking(true)} className={`flex w-full items-center justify-center gap-2 ${PRIMARY}`}>
          <Plus size={18} /> Add Exercise
        </button>
      </div>

      {picking && (
        <ExercisePicker
          uid={uid}
          onClose={() => setPicking(false)}
          onAdd={(list) => {
            setExercises((cur) => [
              ...cur,
              ...list.map((e) => ({ exerciseId: e.id, name: e.name, sets: 3, restSec: DEFAULT_REST_SEC })),
            ]);
            setPicking(false);
          }}
        />
      )}
    </RpgScreen>
  );
}
