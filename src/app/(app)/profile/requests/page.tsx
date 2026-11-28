"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useProfile } from "@/components/AuthProvider";
import { UserRow } from "@/components/Follow";
import { Spinner } from "@/components/Spinner";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { errorDialog } from "@/lib/dialog";
import { acceptRequest, declineRequest, useFollowRequests, useProfiles } from "@/lib/follows";

/** People asking to follow your private account. The list is live, so answered requests drop off. */
export default function FollowRequestsPage() {
  const profile = useProfile();
  const requests = useProfiles(useFollowRequests(profile.uid));

  return (
    <RpgScreen>
      <TabHeader
        kicker={
          <Link href="/profile" className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-rpg-accent">
            <ChevronLeft size={14} aria-hidden />
            Profile
          </Link>
        }
        title="Follow requests"
      />
      {!requests ? (
        <Spinner />
      ) : requests.length === 0 ? (
        <p className="px-5 py-16 text-center text-sm text-rpg-muted">No pending requests.</p>
      ) : (
        <ul className="divide-y divide-rpg-line-soft">
          {requests.map((u) => (
            <UserRow key={u.uid} user={u}>
              <button
                onClick={() =>
                  acceptRequest(profile.uid, u.uid).catch((e) => errorDialog("Couldn't accept request", e))
                }
                className="min-h-11 shrink-0 bg-rpg-text px-3 text-[13px] font-semibold text-rpg-bg"
              >
                Accept
              </button>
              <button
                onClick={() =>
                  declineRequest(profile.uid, u.uid).catch((e) => errorDialog("Couldn't decline request", e))
                }
                className="min-h-11 shrink-0 border border-rpg-line-strong px-3 text-[13px] text-rpg-text-2"
              >
                Decline
              </button>
            </UserRow>
          ))}
        </ul>
      )}
    </RpgScreen>
  );
}
