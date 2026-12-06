"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./AuthProvider";
import { Spinner } from "./Spinner";

/**
 * The landing page is for signed-out visitors. Signed-in users go straight to Train (or to onboarding
 * if their profile isn't set up yet), as they did when "/" was the sign-in screen.
 */
export function LandingGate({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    router.replace(profile ? "/train" : "/onboarding");
  }, [loading, user, profile, router]);

  if (loading || user) return <Spinner />;
  return <>{children}</>;
}
