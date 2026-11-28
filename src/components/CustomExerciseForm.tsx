"use client";

import { useState } from "react";
import { createCustomExercise } from "@/lib/customExercises";
import { errorDialog } from "@/lib/dialog";
import { EQUIPMENT } from "@/lib/exercises";
import type { SubMuscle } from "@/lib/game/config";
import { MUSCLE_GROUPS } from "@/lib/game/muscles";
import type { Exercise } from "@/lib/types";
import { ListPicker } from "./ListPicker";
import { PhotoPicker } from "./PhotoPicker";
import { FIELD, PRIMARY, SECONDARY } from "./settingsUi";

/** Create a custom exercise: name, muscle, equipment and an optional photo. */
export function CustomExerciseForm({
  uid,
  initialName = "",
  onCreated,
  onCancel,
}: {
  uid: string;
  initialName?: string;
  onCreated: (exercise: Exercise) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState<SubMuscle>(MUSCLE_GROUPS[0].muscles[0]);
  const [equipment, setEquipment] = useState(EQUIPMENT[0]);
  const [imageData, setImageData] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const { exercise, saved } = createCustomExercise(uid, {
      name: trimmed.slice(0, 80),
      muscle,
      equipment,
      ...(imageData ? { imageData } : {}),
    });
    saved.catch((err) => errorDialog("Couldn't save exercise", err));
    onCreated(exercise);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 text-sm">
      <h2 className="font-rpg-head text-xl font-semibold uppercase">New exercise</h2>
      <PhotoPicker value={imageData} onChange={setImageData} />
      <input
        autoFocus
        placeholder="Exercise name"
        aria-label="Exercise name"
        value={name}
        maxLength={80}
        onChange={(e) => setName(e.target.value)}
        className={FIELD}
      />
      <div className="flex gap-2">
        {/* The app's own lists, not the phone's picker (13.50). Muscles are the 17 sub-muscles, grouped by
            the stat they train (firestore.rules only allows these). */}
        <ListPicker
          label="Muscle"
          value={muscle}
          onChange={(m) => setMuscle(m as SubMuscle)}
          groups={MUSCLE_GROUPS.map((g) => ({ label: g.stat, choices: g.muscles.map((m) => ({ value: m, text: m })) }))}
        />
        <ListPicker label="Equipment" value={equipment} onChange={setEquipment} groups={[{ choices: EQUIPMENT.map((m) => ({ value: m, text: m })) }]} />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={`flex-1 ${SECONDARY}`}>
          Cancel
        </button>
        <button disabled={!name.trim()} className={`flex-1 ${PRIMARY}`}>
          Create exercise
        </button>
      </div>
    </form>
  );
}
