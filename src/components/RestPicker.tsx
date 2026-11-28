"use client";

import { Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { REST_OPTIONS } from "@/lib/draft";
import { formatClock } from "@/lib/format";

const label = (sec: number) => (sec === 0 ? "Off" : formatClock(sec * 1000));

/**
 * "⏱ Rest: 1:30" pill that opens a picker of rest times. A bottom sheet on phones and a
 * centered dialog on desktop; a native <dialog> handles focus, Escape and blocking the page.
 */
export function RestPicker({
  value,
  onChange,
  exerciseName,
}: {
  value: number;
  onChange: (sec: number) => void;
  exerciseName: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  const on = value > 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`inline-flex min-h-11 items-center gap-1.5 border px-3 text-xs ${
          on ? "border-rpg-accent/60 text-rpg-accent" : "border-rpg-line-strong text-rpg-muted"
        }`}
      >
        <Timer size={15} />
        Rest: {label(value)}
      </button>

      <dialog
        ref={ref}
        aria-labelledby="rest-title"
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        // Tap on the dimmed backdrop (outside the sheet) closes it.
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
        className="m-0 mx-auto mt-auto max-h-[88dvh] w-full max-w-[28rem] overflow-y-auto border border-b-0 border-rpg-line bg-rpg-bg p-0 font-rpg-body text-rpg-text backdrop:bg-rpg-bg/85"
      >
        {open && (
          <div className="px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <h2 id="rest-title" className="font-rpg-head text-2xl font-semibold uppercase">
              Rest timer
            </h2>
            <p className="mb-4 truncate text-xs text-rpg-muted">{exerciseName}</p>

            <div className="grid grid-cols-5 gap-2">
              {REST_OPTIONS.map((sec) => {
                const selected = sec === value;
                return (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onChange(sec);
                      setOpen(false);
                    }}
                    className={`min-h-11 border text-[13px] font-semibold tabular-nums ${
                      selected ? "border-rpg-accent bg-rpg-accent text-rpg-on-accent" : "border-rpg-line-strong"
                    }`}
                  >
                    {label(sec)}
                  </button>
                );
              })}
            </div>

            <p className="mt-3 text-[11px] text-rpg-muted">
              Starts counting down when you check off a set.
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-3 min-h-11 w-full border border-rpg-line-strong text-[13px] text-rpg-text-2"
            >
              Done
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
