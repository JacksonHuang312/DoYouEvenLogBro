/**
 * Dark and light mode (GAME_DESIGN.md 13.35), picked in Settings and saved per device. Replaces the
 * old colour themes. Dark is the default. The colours live in globals.css: the RPG palette, with a
 * light version under <html data-mode="light">. Every screen draws from it, old and new.
 */

export type Mode = "dark" | "light";

export const MODES: { id: Mode; name: string }[] = [
  { id: "dark", name: "Dark" },
  { id: "light", name: "Light" },
];

export const DEFAULT_MODE: Mode = "dark";
export const MODE_STORAGE_KEY = "mode";

/** The browser chrome (theme-color) for each mode: the page background. Must match globals.css. */
export const MODE_CANVAS: Record<Mode, string> = { dark: "#101113", light: "#f4f2ec" };

const isMode = (v: unknown): v is Mode => v === "dark" || v === "light";

/** Points <html> and the browser chrome (theme-color) at the mode. */
export function applyMode(mode: Mode) {
  document.documentElement.setAttribute("data-mode", mode);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", MODE_CANVAS[mode]);
}

export function storedMode(): Mode {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    return isMode(saved) ? saved : DEFAULT_MODE;
  } catch {
    return DEFAULT_MODE;
  }
}

export function saveMode(mode: Mode) {
  applyMode(mode);
  try {
    localStorage.setItem(MODE_STORAGE_KEY, mode);
    // The old per-device colour theme is gone; drop its setting.
    localStorage.removeItem("theme");
  } catch {
    // Storage blocked (private mode): the mode still applies for this visit.
  }
}

/**
 * Runs in <head> while the HTML is parsed, so a saved mode is on before the first paint.
 * Same logic as storedMode() + applyMode(), inlined since nothing is loaded yet.
 */
export function modeScript() {
  return `(function(){try{var c=${JSON.stringify(MODE_CANVAS)};var m=localStorage.getItem(${JSON.stringify(MODE_STORAGE_KEY)});if(m!=="light")m="dark";document.documentElement.setAttribute("data-mode",m);var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute("content",c[m])}catch(e){}})()`;
}
