"use client";

import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import { EQUIPMENT, MUSCLES, searchExercises, useExercises } from "@/lib/exercises";
import type { Exercise } from "@/lib/types";
import { CustomExerciseForm } from "./CustomExerciseForm";
import { ListPicker } from "./ListPicker";
import { FIELD } from "./settingsUi";
import { ExerciseThumb } from "./ui";

/** One filter (the app's own list sheet, 13.40): "All …" first, then every option. */
function FilterPicker({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const choices = [{ value: "", text: allLabel }, ...options.map((o) => ({ value: o, text: o }))];
  return <ListPicker label={label} value={value} onChange={onChange} groups={[{ choices }]} />;
}

/** Search box plus muscle/equipment filters, shared by the picker and the Exercises tab. */
export function useExerciseSearch() {
  const all = useExercises();
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState("");
  const [equipment, setEquipment] = useState("");

  // The list (750+ rows) re-renders from a deferred copy, so typing in the box never waits for it.
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => searchExercises(all, deferredQuery, muscle, equipment),
    [all, deferredQuery, muscle, equipment],
  );

  const filters = (
    <div className="flex flex-col gap-2">
      <input
        type="search"
        placeholder="Search exercises"
        aria-label="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={FIELD}
      />
      <div className="flex gap-2">
        <FilterPicker label="Muscle" allLabel="All muscles" options={MUSCLES} value={muscle} onChange={setMuscle} />
        <FilterPicker label="Equipment" allLabel="All equipment" options={EQUIPMENT} value={equipment} onChange={setEquipment} />
      </div>
    </div>
  );

  return { results, filters, query };
}

/**
 * For each row of a long exercise list: off-screen rows skip layout and paint until scrolled
 * near (the intrinsic size is a row's height, so the scrollbar stays right).
 */
export const LIST_ROW = "[content-visibility:auto] [contain-intrinsic-size:auto_4.25rem]";

export function ExerciseMeta({ exercise }: { exercise: Exercise }) {
  return (
    <span className="block text-[11px] capitalize text-rpg-muted">
      {exercise.muscle} · {exercise.equipment}
      {exercise.custom && " · custom"}
    </span>
  );
}

/** Full-screen multi-select picker. Exercises are added in the order they were tapped. */
export function ExercisePicker({
  uid,
  onAdd,
  onClose,
}: {
  uid: string;
  onAdd: (list: Exercise[]) => void;
  onClose: () => void;
}) {
  const { results, filters, query } = useExerciseSearch();
  const [selected, setSelected] = useState<Exercise[]>([]);
  const [creating, setCreating] = useState(false);

  // Stable, so memoized rows only re-render when their own selection changes.
  const toggle = useCallback(
    (ex: Exercise) =>
      setSelected((s) => (s.some((x) => x.id === ex.id) ? s.filter((x) => x.id !== ex.id) : [...s, ex])),
    [],
  );

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-rpg-bg font-rpg-body text-rpg-text">
      <div className="mx-auto flex w-full max-w-[28rem] flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-rpg-line px-3 pt-[env(safe-area-inset-top)]">
          <button onClick={onClose} className="min-h-11 px-2 text-[13px] text-rpg-muted">
            Cancel
          </button>
          <h2 className="font-rpg-head text-xl font-semibold uppercase">Add exercises</h2>
          <button onClick={() => setCreating((c) => !c)} className="min-h-11 px-2 text-[13px] font-medium text-rpg-accent">
            {creating ? "Close" : "Create"}
          </button>
        </div>
        {creating ? (
          <div className="border-b border-rpg-line px-5 py-3">
            <CustomExerciseForm
              uid={uid}
              initialName={query}
              onCancel={() => setCreating(false)}
              onCreated={(ex) => {
                // Pre-select the new exercise so it's one tap to add.
                setSelected((s) => [...s, ex]);
                setCreating(false);
              }}
            />
          </div>
        ) : (
          <div className="border-b border-rpg-line px-5 py-3">{filters}</div>
        )}
        <ul className="flex-1 divide-y divide-rpg-line-soft overflow-y-auto pb-24">
          {results.map((ex) => (
            <PickerRow key={ex.id} exercise={ex} order={selected.findIndex((x) => x.id === ex.id)} onToggle={toggle} />
          ))}
          {results.length === 0 && (
            <li className="space-y-3 px-5 py-8 text-center text-sm text-rpg-muted">
              <p>No matches</p>
              {!creating && (
                <button onClick={() => setCreating(true)} className="min-h-11 border border-rpg-line-strong px-4 text-[13px] text-rpg-accent">
                  Create &quot;{query.trim() || "custom exercise"}&quot;
                </button>
              )}
            </li>
          )}
        </ul>
      </div>
      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[28rem] border-t border-rpg-line bg-rpg-bg px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button onClick={() => onAdd(selected)} className="min-h-12 w-full bg-rpg-text text-[13px] font-semibold text-rpg-bg">
            Add {selected.length} exercise{selected.length > 1 && "s"}
          </button>
        </div>
      )}
    </div>
  );
}

/** One selectable exercise; `order` is its position in the selection, or -1. */
const PickerRow = memo(function PickerRow({
  exercise: ex,
  order,
  onToggle,
}: {
  exercise: Exercise;
  order: number;
  onToggle: (ex: Exercise) => void;
}) {
  return (
    <li className={LIST_ROW}>
      <button
        onClick={() => onToggle(ex)}
        className={`flex w-full items-center gap-3 px-5 py-2.5 text-left text-sm ${order >= 0 ? "bg-rpg-accent/15" : ""}`}
      >
        <ExerciseThumb exerciseId={ex.id} />
        <span className="flex-1">
          <span className="block">{ex.name}</span>
          <ExerciseMeta exercise={ex} />
        </span>
        {order >= 0 && (
          <span className="flex h-6 w-6 items-center justify-center bg-rpg-accent text-xs font-semibold text-rpg-on-accent">
            {order + 1}
          </span>
        )}
      </button>
    </li>
  );
});
