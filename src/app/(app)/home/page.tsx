"use client";

import { ChevronRight, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useProfile } from "@/components/AuthProvider";
import { useFollowing } from "@/components/Follow";
import { Spinner } from "@/components/Spinner";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { PRIMARY, SECONDARY } from "@/components/settingsUi";
import { WorkoutPost } from "@/components/WorkoutSummary";
import { confirmDialog, errorDialog } from "@/lib/dialog";
import { useFeed, useProfiles } from "@/lib/follows";
import type { UserProfile } from "@/lib/types";
import { deleteWorkout } from "@/lib/workouts";

/** How many more posts "Load more" adds. */
const PAGE_SIZE = 20;

/** Your feed, like Hevy's: your workouts and those of everyone you follow, newest first. */
export default function HomePage() {
  const profile = useProfile();
  const following = useFollowing();
  const [max, setMax] = useState(PAGE_SIZE);

  const followingUids = useMemo(() => (following ? [...following] : null), [following]);
  const sources = useMemo(() => (followingUids ? [profile.uid, ...followingUids] : null), [followingUids, profile.uid]);
  // Live and cache-first: shows instantly from the device, never stuck waiting on the network.
  const feed = useFeed(sources, max);
  const others = useProfiles(followingUids);
  const authors = useMemo(() => {
    const map = new Map<string, UserProfile>([[profile.uid, profile]]);
    others?.forEach((p) => map.set(p.uid, p));
    return map;
  }, [others, profile]);
  const loading = !feed || !others;

  async function onDelete(id: string) {
    const ok = await confirmDialog({
      title: "Delete workout?",
      message: "This can't be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    // The live list drops it by itself.
    deleteWorkout(profile.uid, id).catch((e) => errorDialog("Couldn't delete workout", e));
  }

  return (
    <RpgScreen>
      <TabHeader
        title="Home"
        actions={
          <Link href="/search" aria-label="Search users" className="flex h-11 w-11 items-center justify-center lg:hidden">
            <Search size={22} />
          </Link>
        }
      />
      {loading && <Spinner />}

      {!loading && following?.size === 0 && feed.length > 0 && (
        <Link href="/search" className="flex min-h-14 items-center gap-3 border-b border-rpg-line px-5 text-[13px] text-rpg-accent">
          <UserPlus size={18} aria-hidden />
          <span className="flex-1">Find friends to follow and see their workouts here.</span>
          <ChevronRight size={16} aria-hidden />
        </Link>
      )}

      {!loading && feed.length === 0 && (
        <div className="flex flex-col items-center gap-4 px-5 py-16 text-center">
          <p className="text-sm text-rpg-muted">
            {following?.size
              ? "No workouts yet. Yours and the people you follow will show up here."
              : "No workouts yet. Log one, or follow friends to see theirs here."}
          </p>
          <div className="flex justify-center gap-2">
            <Link href="/workout" className={`flex items-center ${PRIMARY}`}>
              Start a workout
            </Link>
            <Link href="/search" className={`flex items-center ${SECONDARY}`}>
              Find friends
            </Link>
          </div>
        </div>
      )}

      {!loading &&
        feed.map(({ ownerUid, workout }) => {
          const author = authors.get(ownerUid);
          if (!author) return null;
          const mine = ownerUid === profile.uid;
          return (
            <WorkoutPost
              key={`${ownerUid}/${workout.id}`}
              workout={workout}
              profile={author}
              onDelete={mine ? () => onDelete(workout.id) : undefined}
            />
          );
        })}

      {!loading && feed.length >= max && (
        <div className="px-5 py-4">
          <button onClick={() => setMax((m) => m + PAGE_SIZE)} className={`w-full ${SECONDARY}`}>
            Load more
          </button>
        </div>
      )}
    </RpgScreen>
  );
}
