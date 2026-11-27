"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { memo, useState } from "react";
import { useProfile } from "@/components/AuthProvider";
import { CustomExerciseForm } from "@/components/CustomExerciseForm";
import { ExerciseMeta, LIST_ROW, useExerciseSearch } from "@/components/ExercisePicker";
import { RpgScreen } from "@/components/rpg/RpgScreen";
import { TabHeader } from "@/components/rpg/TabHeader";
import { ExerciseThumb } from "@/components/ui";
import type { Exercise } from "@/lib/types";

export default function ExercisesPage() {
  const profile = useProfile();
  const { results, filters } = useExerciseSearch();
  const [creating, setCreating] = useState(false);

  return (
    <RpgScreen>
      <TabHeader
        kicker={
          <Link href="/train" className="-my-3 inline-flex min-h-11 items-center gap-0.5 text-rpg-accent">
            <ChevronLeft size={14} aria-hidden />
            Train
          </Link>
        }
        title="Exercises"
        actions={
          <button onClick={() => setCreating((c) => !c)} className="min-h-11 whitespace-nowrap px-1 text-[13px] font-medium text-rpg-accent">
            {creating ? "Cancel" : "+ Custom"}
          </button>
        }
      />
      {creating && (
        <div className="border-b border-rpg-line px-5 py-4">
          <CustomExerciseForm uid={profile.uid} onCreated={() => setCreating(false)} onCancel={() => setCreating(false)} />
        </div>
      )}
      <div className="border-b border-rpg-line px-5 py-3">{filters}</div>
      <ul className="divide-y divide-rpg-line-soft">
        {results.map((ex) => (
          <ExerciseRow key={ex.id} exercise={ex} />
        ))}
      </ul>
    </RpgScreen>
  );
}

/** Memoized so searching only renders rows that are new to the results. */
const ExerciseRow = memo(function ExerciseRow({ exercise: ex }: { exercise: Exercise }) {
  return (
    <li className={LIST_ROW}>
      <Link href={`/exercises/${encodeURIComponent(ex.id)}`} className="flex items-center gap-3 px-5 py-2.5 text-sm">
        <ExerciseThumb exerciseId={ex.id} />
        <span className="min-w-0">
          <span className="block">{ex.name}</span>
          <ExerciseMeta exercise={ex} />
        </span>
      </Link>
    </li>
  );
});
