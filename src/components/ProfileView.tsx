"use client";

import { Check, ChevronLeft, ChevronRight, Dumbbell, Lock, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityChart,
  type Metric,
  metricLabel,
  WEEKS,
  weeklyTotals,
  weeksAgoLabel,
  weekStart,
} from "@/components/ActivityChart";
import { useProfile } from "@/components/AuthProvider";
import { MiniCalendar } from "@/components/MiniCalendar";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { SECTION, SECTION_HEAD, tab } from "@/components/settingsUi";
import { Spinner } from "@/components/Spinner";
import { Avatar } from "@/components/ui";
import { WorkoutPost } from "@/components/WorkoutSummary";
import { confirmDialog, errorDialog } from "@/lib/dialog";
import { profilePath, useFollowCounts, useFollowRequests } from "@/lib/follows";
import type { UserProfile } from "@/lib/types";
import { useWorkouts } from "@/lib/useWorkouts";
import { countWorkouts, deleteWorkout } from "@/lib/workouts";
import { FollowButton, useFollowStatus } from "./Follow";

const METRICS: { id: Metric; label: string }[] = [
  { id: "duration", label: "Duration" },
  { id: "volume", label: "Volume" },
  { id: "reps", label: "Reps" },
];

/** A full-width link row on a hairline, like Hero's "Pick your class" row. */
const LINK_ROW = "flex min-h-12 items-center gap-3 border-t border-rpg-line-soft px-5 text-[13px]";

/**
 * A profile: yours (/profile) or someone else's (/u/{uid}), like Hevy. Private accounts only
 * show their workouts to the owner and approved followers; everyone else sees a lock.
 * Laid out like the RPG tabs (GAME_DESIGN.md 7.1, 13.38): one column of sections on hairlines.
 */
export function ProfileView({ profile, injuryLine }: { profile: UserProfile; injuryLine?: string | null }) {
  const viewer = useProfile();
  const router = useRouter();
  const isMe = viewer.uid === profile.uid;
  const status = useFollowStatus(profile);
  const canSee = isMe || !profile.isPrivate || status === "following";

  return (
    <RpgScreen>
      <TabHeader
        kicker={
          isMe ? (
            profile.displayName
          ) : (
            <button
              onClick={() => router.back()}
              className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-rpg-accent"
            >
              <ChevronLeft size={14} aria-hidden />
              Back
            </button>
          )
        }
        title={<CopyUsername username={profile.username} />}
      />

      {status == null ? (
        <Spinner />
      ) : canSee ? (
        <VisibleProfile profile={profile} isMe={isMe} status={status} injuryLine={injuryLine} />
      ) : (
        <>
          <ProfileCard profile={profile} isMe={false} status={status} workouts={null} />
          <section className="flex flex-col items-center gap-2 px-5 py-16 text-center">
            <Lock className="text-rpg-muted" size={32} />
            <h2 className="font-rpg-head text-xl font-semibold uppercase">This account is private</h2>
            <p className="text-sm text-rpg-muted">Follow {profile.username} to see their workouts.</p>
          </section>
        </>
      )}
    </RpgScreen>
  );
}

/** The profile's username: text can't be selected app-wide, so tapping it copies it instead. */
function CopyUsername({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(username);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      await errorDialog("Couldn't copy username", e);
    }
  }

  return (
    <>
      <button onClick={copy} title="Copy username" aria-label={`Copy username ${username}`} className="-my-[5px] py-[5px] uppercase">
        {username}
      </button>
      <span
        role="status"
        className="ml-3 inline-flex items-center gap-1 align-middle font-rpg-body text-xs font-medium normal-case text-rpg-accent"
      >
        {copied && (
          <>
            <Check size={14} /> Copied
          </>
        )}
      </span>
    </>
  );
}

/** One of the three counts under the avatar: a big number over a small label. */
function Count({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <span className="flex flex-col">
      <span className="font-rpg-head text-2xl font-semibold leading-none">{value}</span>
      <span className="mt-1 text-[11px] text-rpg-muted">{label}</span>
    </span>
  );
}

/** Avatar, counts, bio and the Follow button (or, on your own profile, Edit profile and pending requests). */
function ProfileCard({
  profile,
  isMe,
  status,
  workouts,
  injuryLine,
}: {
  profile: UserProfile;
  isMe: boolean;
  status: string;
  workouts: number | null;
  injuryLine?: string | null;
}) {
  // Refetch the counts when the viewer follows or unfollows.
  const counts = useFollowCounts(profile.uid, status);
  const requests = useFollowRequests(isMe ? profile.uid : null);
  const base = profilePath(profile.uid);

  return (
    <section className={SECTION}>
      <div className="flex items-center gap-5 px-5 py-4">
        <Avatar photoURL={profile.photoURL} name={profile.username} size={64} />
        <div className="grid min-w-0 flex-1 grid-cols-3 gap-2">
          <Count label="Workouts" value={workouts ?? "-"} />
          <Link href={`${base}/followers`} className="min-h-11">
            <Count label="Followers" value={counts.followers ?? "-"} />
          </Link>
          <Link href={`${base}/following`} className="min-h-11">
            <Count label="Following" value={counts.following ?? "-"} />
          </Link>
        </div>
      </div>
      {!isMe && profile.displayName && (
        <p className="-mt-1 px-5 pb-3 text-sm font-semibold">{profile.displayName}</p>
      )}
      {profile.bio && <Bio text={profile.bio} />}
      {injuryLine && <p className="px-5 pb-4 text-[13px] font-medium text-rpg-warn">{injuryLine}</p>}
      {!isMe && (
        <div className="px-5 pb-4">
          <FollowButton target={profile} block />
        </div>
      )}
      {isMe && (
        <Link href="/settings" className={`${LINK_ROW} text-rpg-accent`}>
          <span className="flex-1">Edit profile</span>
          <ChevronRight size={16} aria-hidden />
        </Link>
      )}
      {isMe && requests && requests.length > 0 && (
        <Link href="/profile/requests" className={LINK_ROW}>
          <UserPlus size={18} className="text-rpg-accent" aria-hidden />
          <span className="flex-1">Follow requests</span>
          <span className="bg-rpg-accent px-2 py-0.5 text-[11px] font-semibold text-rpg-on-accent">{requests.length}</span>
          <ChevronRight size={16} className="text-rpg-muted" aria-hidden />
        </Link>
      )}
    </section>
  );
}

const URL_PATTERN = /(https?:\/\/[^\s]+)/;

/** The profile's "About me", keeping its line breaks, with links clickable like Hevy. */
function Bio({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-line break-words px-5 pb-4 text-sm leading-relaxed text-rpg-text-2">
      {/* split() with a capturing group puts the links at the odd indexes. */}
      {text.split(URL_PATTERN).map((part, i) =>
        i % 2 ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="text-rpg-accent hover:underline">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function VisibleProfile({
  profile,
  isMe,
  status,
  injuryLine,
}: {
  profile: UserProfile;
  isMe: boolean;
  status: string;
  injuryLine?: string | null;
}) {
  const viewer = useProfile();
  const [count, setCount] = useState<{ uid: string; count: number | null } | null>(null);
  const [metric, setMetric] = useState<Metric>("duration");
  // Start of the chart's first week. Fixed for the page's lifetime so the listener isn't resubscribed.
  const [since] = useState(() => weekStart(Date.now()) - (WEEKS - 1) * 7 * 86_400_000);
  // Live and cache-first: shows instantly from the device, never stuck waiting on the network.
  const recent = useWorkouts(profile.uid, { max: 20 }).workouts;
  const chartData = useWorkouts(profile.uid, { since }).workouts;

  useEffect(() => {
    countWorkouts(profile.uid)
      .then((n) => setCount({ uid: profile.uid, count: n }))
      .catch(() => setCount({ uid: profile.uid, count: null }));
  }, [profile.uid]);
  const workoutCount = count?.uid === profile.uid ? count.count : null;

  // Weights in the viewer's unit, whoever's profile it is.
  const totals = useMemo(
    () => weeklyTotals(chartData ?? [], metric, viewer.unit),
    [chartData, metric, viewer.unit],
  );
  // The heading follows the hovered/tapped bar, and shows this week otherwise.
  const [activeWeek, setActiveWeek] = useState<number | null>(null);
  const shownWeek = activeWeek ?? totals.length - 1;

  async function onDelete(id: string) {
    const ok = await confirmDialog({
      title: "Delete workout?",
      message: "This can't be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    // The live lists drop it by themselves.
    setCount((c) => (c?.count == null ? c : { ...c, count: c.count - 1 }));
    deleteWorkout(profile.uid, id).catch((e) => errorDialog("Couldn't delete workout", e));
  }

  return (
    <>
      <ProfileCard profile={profile} isMe={isMe} status={status} workouts={workoutCount} injuryLine={injuryLine} />

      <section className={SECTION}>
        <div className="flex items-baseline justify-between gap-2 px-5 pb-1 pt-5">
          <h2 className="font-rpg-head text-xl font-semibold uppercase" aria-live="polite">
            {metricLabel(metric, viewer.unit, totals[shownWeek].value)}{" "}
            <span className="text-rpg-muted">{weeksAgoLabel(shownWeek, totals.length)}</span>
          </h2>
          <span className="shrink-0 text-xs text-rpg-muted">Last 3 months</span>
        </div>
        <div className="px-5 pt-4">
          <ActivityChart totals={totals} metric={metric} unit={viewer.unit} active={activeWeek} setActive={setActiveWeek} />
        </div>
        <div role="group" aria-label="Chart" className="flex px-3 pb-2 pt-1">
          {METRICS.map((m) => (
            <button key={m.id} onClick={() => setMetric(m.id)} aria-pressed={metric === m.id} className={tab(metric === m.id)}>
              {m.label}
            </button>
          ))}
        </div>
      </section>

      <MiniCalendar profile={profile} isMe={isMe} />

      {/* Exercise history is personal, so only your own profile links it. */}
      {isMe && (
        <section className={SECTION}>
          <h2 className={SECTION_HEAD}>Dashboard</h2>
          <Link href="/exercises" className="flex min-h-14 items-center gap-3 px-5 text-sm">
            <Dumbbell size={20} className="text-rpg-muted" aria-hidden />
            <span className="flex-1">Exercises</span>
            <ChevronRight size={16} className="text-rpg-muted" aria-hidden />
          </Link>
        </section>
      )}

      <section>
        <h2 className={SECTION_HEAD}>Workouts</h2>
        {!recent && <Spinner />}
        {recent?.length === 0 && <p className="px-5 py-8 text-center text-sm text-rpg-muted">No workouts yet.</p>}
        <div className="px-4">
          {recent?.map((w) => (
            <WorkoutPost key={w.id} workout={w} profile={profile} onDelete={isMe ? () => onDelete(w.id) : undefined} />
          ))}
        </div>
      </section>
    </>
  );
}
