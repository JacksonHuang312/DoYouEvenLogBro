// Shared classes for the Settings screen in the RPG look (GAME_DESIGN.md 7.1, 13.37): flat rows on
// hairlines, square tick boxes like the Breaks panel's, and the RPG buttons and fields.

/** A section: an uppercase heading over hairline rows, ruled off below. */
export const SECTION = "border-b border-rpg-line";
export const SECTION_HEAD = "px-5 pb-1 pt-5 font-rpg-head text-xl font-semibold uppercase";
export const ROWS = "divide-y divide-rpg-line-soft";
/** One setting: label on the left, its control on the right; at least 44px tall. */
export const ROW = "flex min-h-14 w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm";
export const HINT = "mt-0.5 block text-[11px] leading-snug text-rpg-muted";

/** A real checkbox drawn as the RPG's square box: an outline, filled with a smaller square when on. */
export const CHECK =
  "h-6 w-6 shrink-0 cursor-pointer appearance-none border border-rpg-line-strong bg-clip-content p-[5px] checked:border-rpg-accent checked:bg-rpg-accent disabled:cursor-default disabled:opacity-40";

export const PRIMARY = "min-h-11 bg-rpg-text px-4 text-[13px] font-semibold text-rpg-bg disabled:opacity-40";
export const SECONDARY = "min-h-11 border border-rpg-line-strong px-3 text-[13px] text-rpg-text-2 disabled:opacity-40";
export const FIELD = "min-h-11 w-full border border-rpg-line-strong bg-rpg-bg px-3 text-sm text-rpg-text outline-none focus:border-rpg-accent";
export const LINK = "min-h-11 text-[13px] font-medium text-rpg-accent disabled:text-rpg-muted";

/** A choice shown as plain text, underlined when picked (like Hero's 1W / 1M / 1Y). */
export const tab = (on: boolean) =>
  `min-h-11 min-w-11 px-2 text-[13px] ${on ? "text-rpg-text underline underline-offset-[5px]" : "text-rpg-muted"}`;
