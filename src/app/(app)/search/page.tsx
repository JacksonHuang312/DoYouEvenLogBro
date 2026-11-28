"use client";

import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { FollowButton, UserRow } from "@/components/Follow";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { Spinner } from "@/components/Spinner";
import { searchUsers } from "@/lib/follows";
import type { UserProfile } from "@/lib/types";

/** Find people by username, like Hevy's search. In the RPG layout (GAME_DESIGN.md 13.43). */
export default function SearchPage() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<{ text: string; users: UserProfile[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const term = text.trim();

  useEffect(() => {
    if (!term) return;
    // Wait for a pause in typing so every keystroke isn't a query.
    const timer = setTimeout(() => {
      searchUsers(term)
        .then((users) => {
          setResults({ text: term, users });
          setError(null);
        })
        .catch((e: Error) => setError(e.message));
    }, 250);
    return () => clearTimeout(timer);
  }, [term]);

  const shown = term && results?.text === term ? results.users : null;

  return (
    <RpgScreen>
      <TabHeader title="Search" />
      <div className="border-b border-rpg-line px-5 py-3">
        <label className="flex min-h-11 items-center gap-2 border border-rpg-line-strong bg-rpg-bg pl-3 focus-within:border-rpg-accent">
          <Search size={18} className="shrink-0 text-rpg-muted" aria-hidden />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search users"
            aria-label="Search users"
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent py-2.5 text-rpg-text outline-none placeholder:text-rpg-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button onClick={() => setText("")} aria-label="Clear search" className="flex h-11 w-11 items-center justify-center text-rpg-muted">
              <X size={18} />
            </button>
          )}
        </label>
      </div>

      {error && <p className="px-5 py-4 text-[13px] text-rpg-bad">{error}</p>}
      {!term ? (
        <p className="px-5 py-16 text-center text-sm text-rpg-muted">Find friends by their username.</p>
      ) : !shown ? (
        !error && <Spinner />
      ) : shown.length === 0 ? (
        <p className="px-5 py-16 text-center text-sm text-rpg-muted">No users found for &ldquo;{term}&rdquo;.</p>
      ) : (
        <ul className="divide-y divide-rpg-line-soft">
          {shown.map((u) => (
            <UserRow key={u.uid} user={u}>
              <FollowButton target={u} />
            </UserRow>
          ))}
        </ul>
      )}
    </RpgScreen>
  );
}
