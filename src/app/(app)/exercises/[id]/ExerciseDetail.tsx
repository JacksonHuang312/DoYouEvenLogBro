"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useProfile } from "@/components/AuthProvider";
import { ExerciseMeta } from "@/components/ExercisePicker";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { SECTION, SECTION_HEAD } from "@/components/settingsUi";
import { Spinner } from "@/components/Spinner";
import { ExerciseThumb } from "@/components/ui";
import { ExerciseNote, formatSet, SetList } from "@/components/WorkoutSummary";
import { PhotoPicker } from "@/components/PhotoPicker";
import { deleteCustomExercise, setCustomExerciseImage } from "@/lib/customExercises";
import { confirmDialog, errorDialog } from "@/lib/dialog";
import { useExercises } from "@/lib/exercises";
import { formatDate } from "@/lib/format";
import { workoutPath } from "@/lib/social";
import type { LoggedSet, Workout } from "@/lib/types";
import { listWorkoutsWithExercise } from "@/lib/workouts";

export function ExerciseDetail() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const profile = useProfile();
  const router = useRouter();
  const exercise = useExercises().find((e) => e.id === id);
  const [history, setHistory] = useState<Workout[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listWorkoutsWithExercise(profile.uid, id)
      .then(setHistory)
      .catch((e: Error) => setError(e.message));
  }, [profile.uid, id]);

  const sessions = (history ?? []).map((w) => ({
    workout: w,
    sets: w.exercises.filter((e) => e.exerciseId === id).flatMap((e) => e.sets),
    // That workout's notes for this exercise (13.53); one per copy if it was logged twice.
    notes: w.exercises.filter((e) => e.exerciseId === id && e.note).map((e) => e.note!),
  }));
  const heaviest = sessions
    .flatMap((s) => s.sets)
    .reduce<LoggedSet | null>(
      (best, s) => ((s.weightKg ?? 0) > (best?.weightKg ?? -1) ? s : best),
      null,
    );

  async function onDelete() {
    if (
      !(await confirmDialog({
        title: "Delete exercise?",
        message: "Past workouts keep their sets.",
        confirmLabel: "Delete",
        destructive: true,
      }))
    )
      return;
    deleteCustomExercise(profile.uid, id).catch((e) => errorDialog("Couldn't delete exercise", e));
    router.replace("/exercises");
  }

  const name = exercise?.name ?? sessions[0]?.workout.exercises.find((e) => e.exerciseId === id)?.name ?? "Exercise";

  return (
    <RpgScreen>
      <TabHeader
        kicker={
          <Link href="/exercises" className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-rpg-accent">
            <ChevronLeft size={14} aria-hidden />
            Exercises
          </Link>
        }
        title="Exercise"
      />

      <section className={`${SECTION} flex flex-col gap-3 px-5 py-4`}>
        {exercise?.custom ? (
          <PhotoPicker
            value={exercise.imageData ?? null}
            onChange={(imageData) =>
              setCustomExerciseImage(profile.uid, id, imageData).catch((e) => errorDialog("Couldn't update photo", e))
            }
          />
        ) : (
          <ExerciseThumb exerciseId={id} size={88} />
        )}
        <div>
          {/* Exercise names keep their own case (13.35). */}
          <h2 className="text-lg font-semibold normal-case leading-snug">{name}</h2>
          {exercise && <ExerciseMeta exercise={exercise} />}
        </div>
        {heaviest && (
          <div className="border-t border-rpg-line-soft pt-3">
            <div className="text-[11px] text-rpg-muted">Heaviest set</div>
            <div className="font-rpg-head text-2xl font-semibold">{formatSet(profile.unit, heaviest)}</div>
          </div>
        )}
      </section>

      <section className={SECTION}>
        <h2 className={SECTION_HEAD}>History</h2>
        {error && <p className="px-5 pb-4 text-[13px] text-rpg-bad">{error}</p>}
        {!history && !error && <Spinner />}
        {history?.length === 0 && <p className="px-5 pb-4 text-sm text-rpg-muted">Not logged yet.</p>}
        <div className="divide-y divide-rpg-line-soft">
          {sessions.map(({ workout, sets, notes }) => (
            <Link key={workout.id} href={workoutPath(profile.uid, workout.id)} className="block px-5 py-3 text-sm">
              <div className="mb-2 text-xs text-rpg-muted">
                {workout.name} · {formatDate(workout.startedAt)}
              </div>
              {notes.map((note, i) => (
                <ExerciseNote key={i} note={note} className="mb-2" />
              ))}
              <SetList sets={sets} unit={profile.unit} />
            </Link>
          ))}
        </div>
      </section>

      {exercise?.custom && (
        <div className="px-5 py-6">
          <button onClick={onDelete} className="min-h-11 w-full border border-rpg-line-strong text-[13px] text-rpg-bad">
            Delete custom exercise
          </button>
        </div>
      )}
    </RpgScreen>
  );
}
