import { withRepRange, type RepRange } from "./game/progression";
import { isValidRpe } from "./effort";
import type { ExerciseBests } from "./records";
import type { Exercise, LoggedExercise, LoggedSet, Routine, SetType, Workout } from "./types";

/** The in-progress workout. Lives in localStorage until finished, then becomes a Workout. */
export interface DraftWorkout {
  id: string;
  name: string;
  startedAt: number;
  exercises: DraftExercise[];
  /** Rest timer end time. Stored as a timestamp so it stays accurate in background tabs. */
  restEndsAt: number | null;
  restTotalSec: number;
  /** The exercise whose set started the running rest timer, so turning its rest off can stop it. */
  restKey?: string | null;
  /** Set on the save screen (or when editing). Optional so drafts saved before these existed still load. */
  description?: string;
  /** JPEG data URL of the workout photo, or null for none. */
  photo?: string | null;
  /** The routine this workout was started from, so a changed rep range can be saved back to it. */
  routineId?: string;
}

export interface DraftExercise {
  key: string;
  exerciseId: string;
  name: string;
  restSec: number;
  sets: DraftSet[];
  /** Sets from the last time this exercise was logged, shown in the "Previous" column. */
  previous: LoggedSet[] | null;
  /** Target rep range and weight step (GAME_DESIGN.md 9.2), copied from the routine; both ends or neither. */
  repMin?: number;
  repMax?: number;
  stepKg?: number;
  /** Your bests before this workout, for spotting records. Undefined until history loads. */
  bests?: ExerciseBests;
  /** Notes for this exercise in this workout, shown under its name (13.53). */
  note?: string;
}

export interface DraftSet {
  key: string;
  type: SetType;
  weightKg: number | null;
  reps: number | null;
  done: boolean;
  /** RPE in half steps, or null/missing when not given (src/lib/effort.ts). */
  rpe?: number | null;
}

/** New exercises start with the rest timer off; it's opt-in per exercise. */
export const DEFAULT_REST_SEC = 0;
export const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
export const SET_TYPES: SetType[] = ["normal", "warmup", "drop", "failure"];

const newKey = () => crypto.randomUUID();

function defaultName(now: Date) {
  const h = now.getHours();
  const part = h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening";
  return `${part} Workout`;
}

export function newDraft(): DraftWorkout {
  return {
    id: crypto.randomUUID(),
    name: defaultName(new Date()),
    startedAt: Date.now(),
    exercises: [],
    restEndsAt: null,
    restTotalSec: 0,
  };
}

/** A new draft pre-filled with a routine's exercises and empty sets. */
export function draftFromRoutine(routine: Routine, keys: string[]): DraftWorkout {
  return {
    ...newDraft(),
    name: routine.name,
    routineId: routine.id,
    exercises: routine.exercises.map((e, i) => ({
      key: keys[i],
      exerciseId: e.exerciseId,
      name: e.name,
      restSec: e.restSec,
      sets: Array.from({ length: Math.max(1, e.sets) }, () => newSet()),
      previous: null,
      ...(e.repMin != null && e.repMax != null ? { repMin: e.repMin, repMax: e.repMax } : {}),
      ...(e.repMin != null && e.repMax != null && e.stepKg != null ? { stepKg: e.stepKg } : {}),
    })),
  };
}

function newSet(prev?: DraftSet): DraftSet {
  return {
    key: newKey(),
    type: "normal",
    weightKg: prev?.weightKg ?? null,
    reps: prev?.reps ?? null,
    done: false,
  };
}

function mapExercise(
  w: DraftWorkout,
  exKey: string,
  fn: (e: DraftExercise) => DraftExercise,
): DraftWorkout {
  return { ...w, exercises: w.exercises.map((e) => (e.key === exKey ? fn(e) : e)) };
}

function mapSet(
  w: DraftWorkout,
  exKey: string,
  setKey: string,
  fn: (s: DraftSet) => DraftSet,
): DraftWorkout {
  return mapExercise(w, exKey, (e) => ({
    ...e,
    sets: e.sets.map((s) => (s.key === setKey ? fn(s) : s)),
  }));
}

export function addExercises(
  w: DraftWorkout,
  list: Exercise[],
  keys = list.map(newKey),
): DraftWorkout {
  const added = list.map<DraftExercise>((ex, i) => ({
    key: keys[i],
    exerciseId: ex.id,
    name: ex.name,
    restSec: DEFAULT_REST_SEC,
    sets: [newSet()],
    previous: null,
  }));
  return { ...w, exercises: [...w.exercises, ...added] };
}

export function removeExercise(w: DraftWorkout, exKey: string): DraftWorkout {
  const next = { ...w, exercises: w.exercises.filter((e) => e.key !== exKey) };
  // Removing the exercise whose rest is counting down also stops the timer.
  return w.restKey === exKey ? stopRest(next) : next;
}

export function moveExercise(w: DraftWorkout, exKey: string, dir: -1 | 1): DraftWorkout {
  const i = w.exercises.findIndex((e) => e.key === exKey);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= w.exercises.length) return w;
  const exercises = [...w.exercises];
  [exercises[i], exercises[j]] = [exercises[j], exercises[i]];
  return { ...w, exercises };
}

/** Fills in an exercise's history once it loads: the Previous column and its bests. */
export function setHistory(
  w: DraftWorkout,
  exKey: string,
  previous: LoggedSet[] | null,
  bests: ExerciseBests,
): DraftWorkout {
  return mapExercise(w, exKey, (e) => ({ ...e, previous: previous ?? e.previous, bests }));
}

/** Sets the bests on every not-yet-loaded copy of an exercise (edit mode loads per exercise). */
export function setBests(w: DraftWorkout, exerciseId: string, bests: ExerciseBests): DraftWorkout {
  return {
    ...w,
    exercises: w.exercises.map((e) => (e.exerciseId === exerciseId && !e.bests ? { ...e, bests } : e)),
  };
}

/** exerciseId -> loaded bests, the shape withRecords() takes. */
export function draftBests(w: DraftWorkout): Record<string, ExerciseBests | undefined> {
  const bests: Record<string, ExerciseBests | undefined> = {};
  for (const e of w.exercises) bests[e.exerciseId] ??= e.bests;
  return bests;
}

/**
 * Sets an exercise's rest time. Turning it off while that exercise's rest is counting down
 * stops the timer (drafts from before restKey existed stop it for any exercise).
 */
export function setRest(w: DraftWorkout, exKey: string, restSec: number): DraftWorkout {
  const next = mapExercise(w, exKey, (e) => ({ ...e, restSec }));
  const timerIsThisExercise = w.restKey == null || w.restKey === exKey;
  return restSec === 0 && w.restEndsAt != null && timerIsThisExercise ? stopRest(next) : next;
}

/** Sets an exercise's target rep range, or clears it with null (which also clears its step). */
export function setRepRange(w: DraftWorkout, exKey: string, range: RepRange | null): DraftWorkout {
  return mapExercise(w, exKey, (e) => withRepRange(e, range ?? { repMin: null, repMax: null }));
}

export function addSet(w: DraftWorkout, exKey: string): DraftWorkout {
  return mapExercise(w, exKey, (e) => ({ ...e, sets: [...e.sets, newSet(e.sets.at(-1))] }));
}

export function removeSet(w: DraftWorkout, exKey: string, setKey: string): DraftWorkout {
  return mapExercise(w, exKey, (e) => ({ ...e, sets: e.sets.filter((s) => s.key !== setKey) }));
}

export function updateSet(
  w: DraftWorkout,
  exKey: string,
  setKey: string,
  patch: Partial<Omit<DraftSet, "key">>,
): DraftWorkout {
  return mapSet(w, exKey, setKey, (s) => ({ ...s, ...patch }));
}

export function setSetType(w: DraftWorkout, exKey: string, setKey: string, type: SetType): DraftWorkout {
  return mapSet(w, exKey, setKey, (s) => ({ ...s, type }));
}

/** Sets or clears (null) a set's RPE. Values outside the picker's are ignored. */
export function setRpe(w: DraftWorkout, exKey: string, setKey: string, rpe: number | null): DraftWorkout {
  if (rpe != null && !isValidRpe(rpe)) return w;
  return mapSet(w, exKey, setKey, (s) => ({ ...s, rpe }));
}

/** Sets an exercise's notes for this workout. Longer text is cut to MAX_EXERCISE_NOTE_LENGTH. */
export function setNote(w: DraftWorkout, exKey: string, note: string): DraftWorkout {
  return mapExercise(w, exKey, (e) => ({ ...e, note: note.slice(0, MAX_EXERCISE_NOTE_LENGTH) }));
}

/** Toggles a set's done state. Completing a set starts that exercise's rest timer. */
export function toggleDone(w: DraftWorkout, exKey: string, setKey: string): DraftWorkout {
  const ex = w.exercises.find((e) => e.key === exKey);
  const set = ex?.sets.find((s) => s.key === setKey);
  if (!ex || !set) return w;

  const done = !set.done;
  // Ticking an empty set fills it from the "Previous" placeholder values, like Hevy.
  const prev = done ? ex.previous?.[ex.sets.indexOf(set)] : undefined;
  const next = mapSet(w, exKey, setKey, (s) => ({
    ...s,
    done,
    reps: s.reps ?? prev?.reps ?? null,
    weightKg: s.weightKg ?? prev?.weightKg ?? null,
  }));
  if (done && ex.restSec > 0) {
    return startRest(next, ex.restSec, exKey);
  }
  return next;
}

export function startRest(w: DraftWorkout, seconds: number, exKey: string | null = null): DraftWorkout {
  return { ...w, restEndsAt: Date.now() + seconds * 1000, restTotalSec: seconds, restKey: exKey };
}

export function adjustRest(w: DraftWorkout, deltaSec: number): DraftWorkout {
  if (w.restEndsAt == null) return w;
  const restEndsAt = Math.max(Date.now(), w.restEndsAt + deltaSec * 1000);
  return { ...w, restEndsAt, restTotalSec: Math.max(0, w.restTotalSec + deltaSec) };
}

export function stopRest(w: DraftWorkout): DraftWorkout {
  return { ...w, restEndsAt: null, restTotalSec: 0, restKey: null };
}

/** Labels like Hevy: normal sets are numbered, other types get a letter. */
export function setLabels(sets: { type: SetType }[]): string[] {
  let n = 0;
  return sets.map((s) => {
    if (s.type === "warmup") return "W";
    if (s.type === "drop") return "D";
    n += 1;
    return s.type === "failure" ? "F" : String(n);
  });
}

/** Must match the limit in firestore.rules. */
export const MAX_DESCRIPTION_LENGTH = 1000;

/** The longest exercise note. firestore.rules can't check list items, so the client enforces it. */
export const MAX_EXERCISE_NOTE_LENGTH = 500;

/** A saved workout as an editable draft. Every set counts as done; there's no rest timer. */
export function draftFromWorkout(workout: Workout, photo: string | null): DraftWorkout {
  return {
    id: workout.id,
    name: workout.name,
    startedAt: workout.startedAt,
    exercises: workout.exercises.map((e) => ({
      key: newKey(),
      exerciseId: e.exerciseId,
      name: e.name,
      restSec: 0,
      sets: e.sets.map((s) => ({ key: newKey(), type: s.type, weightKg: s.weightKg, reps: s.reps, done: true, rpe: s.rpe ?? null })),
      previous: null,
      ...(e.note ? { note: e.note } : {}),
    })),
    restEndsAt: null,
    restTotalSec: 0,
    description: workout.description ?? "",
    photo,
  };
}

/**
 * Converts the draft into a stored Workout, keeping sets with reps. While logging, sets also
 * have to be checked off; when editing a saved workout (`requireDone: false`) every set counts.
 */
export function toWorkout(w: DraftWorkout, endedAt = Date.now(), { requireDone = true } = {}): Workout {
  const exercises = w.exercises
    .map<LoggedExercise>((e) => ({
      exerciseId: e.exerciseId,
      name: e.name,
      // Like the description, a blank note is left out rather than saved empty.
      ...(e.note?.trim() ? { note: e.note.trim().slice(0, MAX_EXERCISE_NOTE_LENGTH) } : {}),
      sets: e.sets
        .filter((s) => (s.done || !requireDone) && s.reps != null && s.reps > 0)
        // RPE is left out when blank: Firestore refuses undefined.
        .map<LoggedSet>((s) => ({ type: s.type, weightKg: s.weightKg, reps: s.reps!, ...(isValidRpe(s.rpe) ? { rpe: s.rpe } : {}) })),
    }))
    .filter((e) => e.sets.length > 0);

  const allSets = exercises.flatMap((e) => e.sets);
  const description = w.description?.trim().slice(0, MAX_DESCRIPTION_LENGTH);
  return {
    id: w.id,
    name: w.name.trim().slice(0, 100) || defaultName(new Date(w.startedAt)),
    startedAt: w.startedAt,
    endedAt,
    exercises,
    exerciseIds: [...new Set(exercises.map((e) => e.exerciseId))],
    volumeKg: allSets.reduce((sum, s) => sum + (s.weightKg ?? 0) * s.reps, 0),
    setCount: allSets.length,
    // Firestore rejects undefined fields, so optional ones are left out instead.
    ...(description ? { description } : {}),
    ...(w.photo ? { hasPhoto: true } : {}),
  };
}
