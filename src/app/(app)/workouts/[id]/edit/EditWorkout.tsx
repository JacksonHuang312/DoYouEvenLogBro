"use client";

import { effortScaleOf } from "@/lib/effort";
import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useProfile } from "@/components/AuthProvider";
import { ExerciseCard } from "@/components/ExerciseCard";
import { ExercisePicker } from "@/components/ExercisePicker";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { PRIMARY, SECONDARY, SECTION_HEAD } from "@/components/settingsUi";
import { Spinner } from "@/components/Spinner";
import { WorkoutDetailsForm } from "@/components/WorkoutDetailsForm";
import { alertDialog, errorDialog } from "@/lib/dialog";
import * as Draft from "@/lib/draft";
import type { DraftWorkout } from "@/lib/draft";
import { flushGameQueue, queueClaim, queueRecompute } from "@/lib/gameSync";
import { loadExerciseHistory, withRecords } from "@/lib/records";
import { workoutPath } from "@/lib/social";
import { getWorkout, getWorkoutPhoto, saveWorkout } from "@/lib/workouts";

type Loaded =
  | { status: "ok"; original: { photo: string | null } }
  | { status: "missing" };

/** Edit a saved workout: details, photo, and every exercise and set. Only your own workouts. */
export function EditWorkout() {
  const { id } = useParams<{ id: string }>();
  const profile = useProfile();
  const router = useRouter();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<DraftWorkout | null>(null);
  const [durationMin, setDurationMin] = useState(0);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    getWorkout(profile.uid, id)
      .then(async (workout) => {
        if (!workout) return setLoaded({ status: "missing" });
        const photo = workout.hasPhoto ? await getWorkoutPhoto(profile.uid, id) : null;
        setDraft(Draft.draftFromWorkout(workout, photo));
        setDurationMin(Math.max(1, Math.round((workout.endedAt - workout.startedAt) / 60_000)));
        setLoaded({ status: "ok", original: { photo } });
      })
      .catch(() => setLoaded({ status: "missing" }));
  }, [profile.uid, id]);

  const update = useCallback((fn: (w: DraftWorkout) => DraftWorkout) => setDraft((w) => (w ? fn(w) : w)), []);

  // Records are re-judged on save against your history from before this workout, so load the
  // bests for each exercise (including ones added while editing). Each loads once.
  const requested = useRef(new Set<string>());
  const startedAt = draft?.startedAt;
  const missing = draft?.exercises.filter((e) => !e.bests).map((e) => e.exerciseId).join(",") ?? "";
  useEffect(() => {
    if (startedAt == null || !missing) return;
    for (const exerciseId of new Set(missing.split(","))) {
      if (requested.current.has(exerciseId)) continue;
      requested.current.add(exerciseId);
      loadExerciseHistory(profile.uid, exerciseId, { before: startedAt, excludeId: id })
        .then(({ bests }) => update((w) => Draft.setBests(w, exerciseId, bests)))
        .catch((err) => {
          // Without history nothing is a record, but saving shouldn't be blocked by it.
          console.warn("Couldn't load exercise history", err);
          update((w) => Draft.setBests(w, exerciseId, { maxWeightKg: null, repsAtWeight: {} }));
        });
    }
  }, [missing, startedAt, profile.uid, id, update]);

  if (!loaded) return <Spinner />;
  if (loaded.status === "missing" || !draft) {
    return (
      <div className="py-10 text-center text-sm text-rpg-muted">
        Workout not found.{" "}
        <Link href="/profile" className="text-rpg-accent">
          Back to your profile
        </Link>
      </div>
    );
  }

  const back = workoutPath(profile.uid, id);
  const originalPhoto = loaded.original.photo;

  const recordsReady = draft.exercises.every((e) => e.bests);

  async function onSave() {
    const workout = withRecords(
      Draft.toWorkout(draft!, draft!.startedAt + durationMin * 60_000, { requireDone: false }),
      Draft.draftBests(draft!),
    );
    if (workout.exercises.length === 0) {
      await alertDialog({ title: "Nothing to save", message: "Add at least one set with reps." });
      return;
    }
    if (durationMin < 1) {
      await alertDialog({ title: "Check the duration", message: "A workout has to last at least a minute." });
      return;
    }
    // Only touch the photo if it changed: undefined leaves it, a new one replaces it, null deletes it.
    const current = draft!.photo ?? null;
    const photo = current === originalPhoto ? undefined : current;
    // Not awaited: offline, the write is queued and only settles once the server acks.
    saveWorkout(profile.uid, workout, photo).catch((e) => errorDialog("Couldn't save workout", e));
    // Rebuild stats from the edited history, and claim it if it now counts and never was.
    queueClaim(profile.uid, workout.id);
    queueRecompute(profile.uid);
    void flushGameQueue(profile.uid);
    router.replace(back);
  }

  return (
    <RpgScreen>
      {/* The RPG header, kept on screen: cancel as its small line, Save on the right. */}
      <div className="sticky top-0 z-10 flex items-end gap-3 border-b border-rpg-line bg-rpg-bg px-5 pb-3 pt-3">
        <div className="min-w-0 flex-1">
          <Link href={back} aria-label="Cancel editing" className="-my-3 inline-flex min-h-11 items-center gap-1 text-xs text-rpg-muted">
            <X size={14} aria-hidden />
            Cancel
          </Link>
          <h1 className="font-rpg-head text-[28px] font-bold uppercase leading-tight">Edit Workout</h1>
        </div>
        <button onClick={onSave} disabled={!recordsReady} className={PRIMARY}>
          {recordsReady ? "Save" : "Loading..."}
        </button>
      </div>

      <WorkoutDetailsForm
        draft={draft}
        update={update}
        durationMin={durationMin}
        setDurationMin={setDurationMin}
        preview={withRecords(Draft.toWorkout(draft, undefined, { requireDone: false }), Draft.draftBests(draft))}
        unit={profile.unit}
      />

      <h2 className={`${SECTION_HEAD} mt-4 border-t border-rpg-line`}>Exercises</h2>
      {draft.exercises.map((ex, i) => (
        <ExerciseCard
          key={ex.key}
          exercise={ex}
          unit={profile.unit}
          effortScale={effortScaleOf(profile)}
          isFirst={i === 0}
          isLast={i === draft.exercises.length - 1}
          update={update}
          editing
        />
      ))}

      <div className="px-5 py-4">
        <button onClick={() => setPicking(true)} className={`flex w-full items-center justify-center gap-2 ${SECONDARY}`}>
          <Plus size={18} /> Add Exercise
        </button>
      </div>

      {picking && (
        <ExercisePicker
          uid={profile.uid}
          onClose={() => setPicking(false)}
          onAdd={(list) => {
            update((w) => Draft.addExercises(w, list));
            setPicking(false);
          }}
        />
      )}
    </RpgScreen>
  );
}
