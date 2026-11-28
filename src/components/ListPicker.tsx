"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Sheet } from "./rpg/Sheet";

export interface ListChoice {
  value: string;
  text: string;
}

/** A run of choices, under an optional small heading (e.g. the stat a muscle trains). */
export interface ListGroup {
  label?: string;
  choices: ListChoice[];
}

/**
 * A choice from a list: a button showing the current choice that opens the app's own list sheet
 * (like Auto-salvage, 13.21), never the phone's native picker (GAME_DESIGN.md 13.40, 13.50).
 * Picking a choice closes the sheet. The button is named "<label>: <choice>".
 */
export function ListPicker({
  label,
  value,
  onChange,
  groups,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  groups: ListGroup[];
}) {
  const [open, setOpen] = useState(false);
  const current = groups.flatMap((g) => g.choices).find((c) => c.value === value)?.text ?? value;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${label}: ${current}`}
        className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 border border-rpg-line-strong px-3 text-[13px] capitalize text-rpg-text"
      >
        <span className="truncate">{current}</span>
        <ChevronDown size={14} aria-hidden className="shrink-0 text-rpg-muted" />
      </button>
      {open && (
        <Sheet title={label} onClose={() => setOpen(false)}>
          <div role="radiogroup" aria-label={label}>
            {groups.map((g, gi) => (
              <ul key={g.label ?? gi} aria-label={g.label}>
                {g.label && (
                  <li aria-hidden className="border-b border-rpg-line-soft px-5 pb-1.5 pt-4 text-[11px] uppercase text-rpg-muted">
                    {g.label}
                  </li>
                )}
                {g.choices.map((c) => {
                  const picked = c.value === value;
                  return (
                    <li key={c.value} className="border-b border-rpg-line-soft">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={picked}
                        onClick={() => {
                          onChange(c.value);
                          setOpen(false);
                        }}
                        className={`flex min-h-12 w-full items-center justify-between gap-3 px-5 text-left text-sm capitalize ${picked ? "text-rpg-text" : "text-rpg-text-2"}`}
                      >
                        {c.text}
                        {picked && <Check size={16} aria-hidden className="text-rpg-accent" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
