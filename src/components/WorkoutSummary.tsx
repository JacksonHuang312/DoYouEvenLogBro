"use client";

/* eslint-disable @next/next/no-img-element -- inline data-URL photo; next/image adds nothing here */
import { Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setLabels } from "@/lib/draft";
import { effortScaleOf, effortShort, type EffortScale } from "@/lib/effort";
import { profilePath } from "@/lib/follows";
import { formatRelativeDay, formatShortDuration } from "@/lib/format";
import { useComments, workoutPath } from "@/lib/social";
import type { LoggedSet, Unit, UserProfile, Workout } from "@/lib/types";
import { formatWeight, kgTo } from "@/lib/units";
import { getWorkoutPhoto } from "@/lib/workouts";
import { useAuth } from "./AuthProvider";
import { CommentThread } from "./Comments";
import { SocialBar } from "./SocialBar";
import { Avatar, ExerciseThumb, OverflowMenu } from "./ui";

/** "100 kg × 5", plus " @8" or " · 2 RIR" when the set has an effort and a scale is given. */
export function formatSet(unit: Unit, set: LoggedSet, scale?: EffortScale) {
  const base = `${formatWeight(unit, set.weightKg)} × ${set.reps}`;
  if (!scale || set.rpe == null) return base;
  return scale === "rir" ? `${base} · ${effortShort(set.rpe, scale)}` : `${base} ${effortShort(set.rpe, scale)}`;
}

export function formatVolume(unit: Unit, kg: number) {
  return `${Math.round(kgTo(unit, kg)).toLocaleString()} ${unit === "lb" ? "lbs" : "kg"}`;
}

/** One of a workout's numbers: a small label over the value, as on the RPG screens. */
function PostStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] text-rpg-muted">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}

export function WorkoutStats({ workout, unit }: { workout: Workout; unit: Unit }) {
  return (
    <div className="flex gap-10">
      <PostStat label="Time" value={formatShortDuration(workout.endedAt - workout.startedAt)} />
      <PostStat label="Volume" value={formatVolume(unit, workout.volumeKg)} />
      {workout.recordCount ? (
        <PostStat
          label="Records"
          value={
            <span className="flex items-center gap-1.5">
              <Trophy size={15} className="text-rpg-legendary" />
              {workout.recordCount}
            </span>
          }
        />
      ) : null}
    </div>
  );
}

const RECORD_LABEL = { weight: "Heaviest weight", reps: "Most reps" } as const;

const PREVIEW_EXERCISES = 3;

/**
 * The workout's photo, loaded from its own doc only when the workout has one. The loaded photo
 * is tagged with its workout id, so a reused component never flashes another workout's photo.
 */
export function WorkoutPhoto({ ownerUid, workout }: { ownerUid: string; workout: Workout }) {
  const [loaded, setLoaded] = useState<{ id: string; photo: string | null } | null>(null);

  useEffect(() => {
    if (!workout.hasPhoto) return;
    getWorkoutPhoto(ownerUid, workout.id)
      .then((photo) => setLoaded({ id: workout.id, photo }))
      .catch(() => setLoaded({ id: workout.id, photo: null }));
  }, [ownerUid, workout.id, workout.hasPhoto]);

  if (!workout.hasPhoto) return null;
  const photo = loaded?.id === workout.id ? loaded.photo : undefined;
  if (photo === null) return null;
  return (
    <div className="overflow-hidden bg-rpg-surface-2">
      {photo ? (
        <img src={photo} alt={`Photo from ${workout.name}`} className="max-h-[32rem] w-full object-cover" />
      ) : (
        // Placeholder while it loads, so the post doesn't jump.
        <div className="aspect-[4/3] w-full animate-pulse" />
      )}
    </div>
  );
}

/** The workout's notes, keeping the line breaks they were written with. */
export function WorkoutDescription({ workout }: { workout: Workout }) {
  if (!workout.description) return null;
  return <p className="whitespace-pre-line break-words text-body">{workout.description}</p>;
}

/** An exercise's notes from that workout (13.53), read-only under its name. Nothing when empty. */
export function ExerciseNote({ note, className = "" }: { note?: string; className?: string }) {
  if (!note) return null;
  return <p className={`whitespace-pre-line break-words text-sm text-rpg-muted ${className}`}>{note}</p>;
}

/** A workout shown like a Hevy feed post: author, title, stats, exercise preview. `profile` is the author. */
export function WorkoutPost({
  workout,
  profile,
  onDelete,
}: {
  workout: Workout;
  profile: UserProfile;
  onDelete?: () => void;
}) {
  const hidden = workout.exercises.length - PREVIEW_EXERCISES;
  const comments = useComments(profile.uid, workout.id);
  const commentBox = useRef<HTMLTextAreaElement>(null);
  // Weights in the viewer's unit, whoever logged them.
  const unit = useAuth().profile?.unit ?? profile.unit;

  return (
    // Full-width posts split by hairlines, like the RPG screens' sections (GAME_DESIGN.md 13.39).
    <article className="border-b border-rpg-line px-5 pb-2 pt-4 text-sm">
      <div className="mb-3 flex items-center gap-3">
        <Link href={profilePath(profile.uid)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
          <Avatar photoURL={profile.photoURL} name={profile.username} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{profile.username}</div>
            <div className="text-[11px] text-rpg-muted">{formatRelativeDay(workout.startedAt)}</div>
          </div>
        </Link>
        {onDelete && (
          <OverflowMenu label="Workout options">
            {(close) => (
              <>
                <Link href={`/workouts/${workout.id}/edit`} className="block px-4 py-3">
                  Edit workout
                </Link>
                <button
                  onClick={() => {
                    close();
                    onDelete();
                  }}
                  className="w-full px-4 py-3 text-left text-rpg-bad"
                >
                  Delete workout
                </button>
              </>
            )}
          </OverflowMenu>
        )}
      </div>

      <Link href={workoutPath(profile.uid, workout.id)} data-press="none" className="block">
        <h2 className="mb-3 font-rpg-head text-xl font-semibold uppercase leading-tight">{workout.name}</h2>
        {workout.description && (
          <div className="mb-3 line-clamp-3">
            <WorkoutDescription workout={workout} />
          </div>
        )}
        <div className="border-b border-rpg-line-soft pb-3">
          <WorkoutStats workout={workout} unit={unit} />
        </div>
        {workout.hasPhoto && (
          <div className="pt-4">
            <WorkoutPhoto ownerUid={profile.uid} workout={workout} />
          </div>
        )}
        <ul className="space-y-3 pt-3">
          {workout.exercises.slice(0, PREVIEW_EXERCISES).map((ex, i) => (
            <li key={i} className="flex items-center gap-4">
              <ExerciseThumb exerciseId={ex.exerciseId} />
              <span className="truncate">
                {ex.sets.length} {ex.sets.length === 1 ? "set" : "sets"} {ex.name}
              </span>
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <div className="pt-3 text-center text-xs text-rpg-muted">
            See {hidden} more {hidden === 1 ? "exercise" : "exercises"}
          </div>
        )}
      </Link>
      <div className="mt-3 border-t border-rpg-line-soft">
        <SocialBar
          workout={workout}
          author={profile}
          commentCount={comments?.length ?? null}
          onCommentClick={() => commentBox.current?.focus()}
        />
      </div>
      <div className="mt-2">
        <CommentThread
          ownerUid={profile.uid}
          workoutId={workout.id}
          comments={comments}
          variant="preview"
          inputRef={commentBox}
        />
      </div>
    </article>
  );
}

export function SetList({ sets, unit }: { sets: LoggedSet[]; unit: Unit }) {
  const labels = setLabels(sets);
  // Effort in the viewer's scale, whoever logged it.
  const scale = effortScaleOf(useAuth().profile);
  return (
    <ol className="space-y-1">
      {sets.map((s, i) => (
        <li key={i} className="flex items-center gap-4 px-2 py-1 text-sm odd:bg-rpg-surface">
          <span className="w-5 text-center text-rpg-muted">{labels[i]}</span>
          <span className="flex-1 tabular-nums">{formatSet(unit, s, scale)}</span>
          {s.record && (
            <span className="flex items-center gap-1 border border-rpg-legendary/50 px-2 py-0.5 text-[11px] font-medium text-rpg-legendary">
              <Trophy size={12} />
              {RECORD_LABEL[s.record]}
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
