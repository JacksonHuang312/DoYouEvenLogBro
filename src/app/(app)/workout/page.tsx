"use client";

import { effortScaleOf } from "@/lib/effort";
import { ChevronDown, ChevronLeft, ClipboardList, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useProfile } from "@/components/AuthProvider";
import { ExerciseCard } from "@/components/ExerciseCard";
import { ExercisePicker } from "@/components/ExercisePicker";
import { RestTimer } from "@/components/RestTimer";
import { Spinner } from "@/components/Spinner";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { PRIMARY, SECTION, SECTION_HEAD } from "@/components/settingsUi";
import { OverflowMenu } from "@/components/ui";
import { WorkoutDetailsForm } from "@/components/WorkoutDetailsForm";
import { useWorkout } from "@/components/WorkoutProvider";
import { alertDialog, confirmDialog, errorDialog } from "@/lib/dialog";
import { draftBests, toWorkout } from "@/lib/draft";
import { withRecords } from "@/lib/records";
import { formatClock } from "@/lib/format";
import { deleteRoutine, useRoutines } from "@/lib/routines";
import { workoutPath } from "@/lib/social";
import type { Routine } from "@/lib/types";

export default function WorkoutPage() {
  const { draft } = useWorkout();
  return draft ? <ActiveWorkout /> : <WorkoutHome />;
}

function WorkoutHome() {
  const profile = useProfile();
  const { start, startRoutine } = useWorkout();
  const routines = useRoutines(profile.uid);
  const [expanded, setExpanded] = useState(true);

  return (
    <RpgScreen>
      <TabHeader title="Workout" />
      <div className="border-b border-rpg-line px-5 py-4">
        <button onClick={start} className={`flex w-full items-center justify-center gap-2 ${PRIMARY}`}>
          <Plus size={18} /> Start Empty Workout
        </button>
      </div>

      <section className={SECTION}>
        <h2 className={SECTION_HEAD}>Routines</h2>
        <Link href="/routines/new" className="flex min-h-12 items-center gap-3 px-5 text-sm">
          <ClipboardList size={18} className="text-rpg-muted" aria-hidden /> New Routine
        </Link>
        <button
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="flex min-h-12 w-full items-center gap-2 border-t border-rpg-line-soft px-5 text-sm text-rpg-muted"
        >
          <ChevronDown size={16} className={expanded ? "" : "-rotate-90"} aria-hidden />
          My Routines ({routines?.length ?? 0})
        </button>
      </section>

      {expanded && (
        <div>
          {!routines && <Spinner />}
          {routines?.length === 0 && (
            <p className="px-5 py-6 text-center text-sm text-rpg-muted">Save the workouts you repeat as routines to start them in one tap.</p>
          )}
          {routines?.map((r) => (
            <RoutineCard key={r.id} routine={r} uid={profile.uid} onStart={() => startRoutine(r)} />
          ))}
        </div>
      )}
    </RpgScreen>
  );
}

function RoutineCard({ routine, uid, onStart }: { routine: Routine; uid: string; onStart: () => void }) {
  async function onDelete() {
    if (
      !(await confirmDialog({
        title: `Delete "${routine.name}"?`,
        message: "Workouts you've already logged from it are kept.",
        confirmLabel: "Delete",
        destructive: true,
      }))
    )
      return;
    deleteRoutine(uid, routine.id).catch((e) => errorDialog("Couldn't delete routine", e));
  }

  return (
    <section className="border-b border-rpg-line px-5 py-4">
      <div className="flex items-start gap-2">
        <h3 className="flex-1 font-rpg-head text-xl font-semibold uppercase leading-tight">{routine.name}</h3>
        <OverflowMenu label="Routine options">
          {(close) => (
            <>
              <Link href={`/routines/${routine.id}`} className="block px-4 py-3">
                Edit routine
              </Link>
              <button
                onClick={() => {
                  close();
                  void onDelete();
                }}
                className="w-full px-4 py-3 text-left text-rpg-bad"
              >
                Delete routine
              </button>
            </>
          )}
        </OverflowMenu>
      </div>
      <p className="mb-3 mt-1 line-clamp-2 text-xs text-rpg-muted">{routine.exercises.map((e) => e.name).join(", ")}</p>
      <button onClick={onStart} className={`w-full ${PRIMARY}`}>
        Start Routine
      </button>
    </section>
  );
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{formatClock(now - since)}</span>;
}

function ActiveWorkout() {
  const profile = useProfile();
  const { draft, update, discard, addExercises, setRepRange } = useWorkout();
  const [picking, setPicking] = useState(false);
  // Set once Finish passes its checks: shows the save screen with this duration pre-filled.
  const [saveDuration, setSaveDuration] = useState<number | null>(null);
  if (!draft) return null;

  async function onFinish() {
    const sets = draft!.exercises.flatMap((e) => e.sets);
    if (!sets.some((s) => s.done)) {
      await alertDialog({
        title: "No completed sets",
        message: "Tap the check mark on at least one set before finishing.",
      });
      return;
    }
    if (
      sets.some((s) => !s.done) &&
      !(await confirmDialog({
        title: "Finish workout?",
        message: "Unchecked sets won't be saved.",
        confirmLabel: "Finish",
      }))
    ) {
      return;
    }
    setSaveDuration(Math.max(1, Math.round((Date.now() - draft!.startedAt) / 60_000)));
    window.scrollTo(0, 0);
  }

  async function onDiscard() {
    const ok = await confirmDialog({
      title: "Discard workout?",
      message: "This can't be undone.",
      confirmLabel: "Discard",
      destructive: true,
    });
    if (ok) discard();
  }

  if (saveDuration != null) {
    return (
      <SaveWorkout
        durationMin={saveDuration}
        setDurationMin={setSaveDuration}
        onBack={() => setSaveDuration(null)}
        onDiscard={onDiscard}
      />
    );
  }

  return (
    <RpgScreen>
      {/* The RPG header, kept on screen: the timer as its small line, the workout's name as the title. */}
      <div className="sticky top-0 z-10 flex items-end gap-3 border-b border-rpg-line bg-rpg-bg px-5 pb-3 pt-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs text-rpg-muted">
            <Elapsed since={draft.startedAt} />
          </div>
          {/* The size sits on a wrapper: on touch screens fields are max(16px, 1em) of their parent (globals.css). */}
          <div className="font-rpg-head text-[28px] font-bold uppercase leading-tight">
            <input
              aria-label="Workout name"
              value={draft.name}
              onChange={(e) => update((w) => ({ ...w, name: e.target.value }))}
              maxLength={100}
              className="-my-[5px] w-full bg-transparent py-[5px] uppercase outline-none"
            />
          </div>
        </div>
        <button onClick={onFinish} className={PRIMARY}>
          Finish
        </button>
      </div>

      {draft.exercises.map((ex, i) => (
        <ExerciseCard
          key={ex.key}
          exercise={ex}
          unit={profile.unit}
          effortScale={effortScaleOf(profile)}
          isFirst={i === 0}
          isLast={i === draft.exercises.length - 1}
          update={update}
          onRepRange={setRepRange}
          savesToRoutine={!!draft.routineId}
        />
      ))}

      <div className="flex flex-col gap-2 px-5 py-4">
        <button onClick={() => setPicking(true)} className={`flex w-full items-center justify-center gap-2 ${PRIMARY}`}>
          <Plus size={18} /> Add Exercise
        </button>
        <button onClick={onDiscard} className="min-h-11 w-full border border-rpg-line-strong text-[13px] text-rpg-bad">
          Discard Workout
        </button>
      </div>

      <RestTimer />
      {/* Room to scroll the last set above the floating rest timer. */}
      {draft.restEndsAt != null && <div aria-hidden className="h-20" />}
      {picking && (
        <ExercisePicker
          uid={profile.uid}
          onClose={() => setPicking(false)}
          onAdd={(list) => {
            addExercises(list);
            setPicking(false);
          }}
        />
      )}
    </RpgScreen>
  );
}

/** Hevy's "Save Workout" step: title, time, photo and notes, then save. Back returns to logging. */
function SaveWorkout({
  durationMin,
  setDurationMin,
  onBack,
  onDiscard,
}: {
  durationMin: number;
  setDurationMin: (min: number) => void;
  onBack: () => void;
  onDiscard: () => void;
}) {
  const profile = useProfile();
  const { draft, update, finish } = useWorkout();
  const router = useRouter();
  if (!draft) return null;

  async function onSave() {
    if (durationMin < 1) {
      await alertDialog({ title: "Check the duration", message: "A workout has to last at least a minute." });
      return;
    }
    const id = finish(draft!.startedAt + durationMin * 60_000);
    if (!id) return;
    // The saved workout's page is fetched from the server; offline that fetch fails and the browser
    // falls back to a full page load (the dinosaur page). /train is part of the app shell and already
    // loaded, and its "Rewards pending" bar shows the claim is waiting.
    router.push(navigator.onLine ? workoutPath(profile.uid, id) : "/train");
  }

  return (
    <RpgScreen>
      <div className="sticky top-0 z-10 flex items-end gap-3 border-b border-rpg-line bg-rpg-bg px-5 pb-3 pt-3">
        <div className="min-w-0 flex-1">
          <button onClick={onBack} className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-xs text-rpg-accent">
            <ChevronLeft size={14} aria-hidden />
            Back to workout
          </button>
          <h1 className="font-rpg-head text-[28px] font-bold uppercase leading-tight">Save Workout</h1>
        </div>
        <button onClick={onSave} className={PRIMARY}>
          Save
        </button>
      </div>

      <WorkoutDetailsForm
        draft={draft}
        update={update}
        durationMin={durationMin}
        setDurationMin={setDurationMin}
        preview={withRecords(toWorkout(draft), draftBests(draft))}
        unit={profile.unit}
      />

      <div className="px-5 py-6">
        <button onClick={onDiscard} className="min-h-11 w-full border border-rpg-line-strong text-[13px] text-rpg-bad">
          Discard Workout
        </button>
      </div>
    </RpgScreen>
  );
}
