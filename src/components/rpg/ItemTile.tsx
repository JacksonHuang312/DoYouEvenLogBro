import { useId } from "react";
import type { Rarity, Slot } from "@/lib/game/config";
import { GearIcon } from "./GearIcon";
import { RARITY_TEXT } from "./rarity";

/**
 * A gear icon on its rarity tile (GAME_DESIGN.md 13.15, 13.54): a framed square drawn from the "Rarity tile"
 * component in Jackson's Figma file "Rarity icons". A dark outline, a bevelled frame in the rarity colour lit
 * from the top left, a dark well glowing in the rarity colour, the icon (78% of the tile), then the frame's
 * ornaments, which grow with rarity: Common plain, Uncommon rivets, Rare studs, Epic brackets, Legendary
 * brackets with a gem and sparkles, Mythic spiked brackets with a crest and sparkles. Everything is drawn
 * on a 96 grid and scales with `size`. `level` and `count` show as small corner badges.
 */
export function ItemTile({
  slot,
  weapon,
  baseId,
  itemLevel,
  rarity,
  size = 48,
  level,
  count,
  empty = false,
  className = "",
}: {
  slot: Slot;
  weapon?: string | null;
  baseId?: string;
  itemLevel?: number;
  rarity: Rarity;
  size?: number;
  level?: number;
  count?: number;
  /** An empty slot: no item, a dim tile. */
  empty?: boolean;
  className?: string;
}) {
  const at = (n: number) => `${(n / 96) * 100}%`;
  // Rare and up have a darker frame so their ornaments stand out against it.
  const ornate = !empty && rarity !== "common" && rarity !== "uncommon";
  const frame = ornate ? "color-mix(in srgb, currentColor 62%, #000)" : "currentColor";
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${empty ? "text-rpg-muted" : RARITY_TEXT[rarity]} ${className}`}
      style={{ width: size, height: size, background: "#0b0c0e" }}
      data-item-tile={empty ? "empty" : rarity}
    >
      <span
        aria-hidden
        className="absolute"
        style={{
          inset: at(2),
          background: empty
            ? "color-mix(in srgb, currentColor 35%, #000)"
            : `linear-gradient(135deg, color-mix(in srgb, #fff ${ornate ? 30 : 45}%, ${frame}) 0%, ${frame} ${ornate ? 50 : 45}%, color-mix(in srgb, #000 ${ornate ? 50 : 55}%, ${frame}) 100%)`,
          boxShadow: empty ? "none" : "inset 1px 1px 0 rgb(255 255 255 / 0.35), inset -1px -1px 0 rgb(0 0 0 / 0.45)",
        }}
      />
      <span
        aria-hidden
        className="absolute"
        style={{
          inset: at(8),
          background: empty
            ? "var(--color-rpg-empty-tile, #0e0f11)"
            : "radial-gradient(circle at 50% 38%, color-mix(in srgb, currentColor 62%, #0c0d10) 0%, color-mix(in srgb, currentColor 22%, #0c0d10) 55%, #0a0b0d 100%)",
          boxShadow: empty
            ? "0 0 0 1px #0b0c0e"
            : "0 0 0 1px #0b0c0e, inset 0 0 12px color-mix(in srgb, currentColor 45%, transparent), inset 0 1px 0 rgb(255 255 255 / 0.18)",
        }}
      />
      <span className={`relative ${empty ? "opacity-50" : ""}`}>
        <GearIcon slot={slot} weapon={weapon} baseId={baseId} itemLevel={empty ? undefined : itemLevel} size={Math.round(size * 0.78)} />
      </span>
      {!empty && rarity !== "common" && <Ornaments rarity={rarity} />}
      {level != null && (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap bg-rpg-bg px-1 text-[9px] font-semibold leading-tight text-rpg-text-2 ring-1 ring-rpg-line">
          Lv {level}
        </span>
      )}
      {count != null && count > 1 && (
        <span className="absolute -right-1 -top-1 bg-rpg-bg px-1 text-[10px] font-semibold leading-tight text-rpg-text ring-1 ring-rpg-line">
          ×{count}
        </span>
      )}
    </span>
  );
}

/** The four corners: the top-left shape, mirrored. */
const CORNERS = ["", "matrix(-1 0 0 1 96 0)", "matrix(1 0 0 -1 0 96)", "matrix(-1 0 0 -1 96 96)"];
const OUTLINE = "#0b0c0e";
/** The Mythic gems lean cyan against the red frame. */
const MYTHIC_GEM = "color-mix(in srgb, #7fd6ff 35%, currentColor)";

const diamond = (cx: number, cy: number, r: number) => `M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z`;
const star = (cx: number, cy: number, r: number) => {
  const k = r * 0.26;
  return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`;
};

/** The frame's ornaments for one rarity, on the 96 grid, drawn over the icon. */
function Ornaments({ rarity }: { rarity: Exclude<Rarity, "common"> }) {
  const id = useId().replace(/:/g, "");
  const metal = `${id}m`;
  const shine = `${id}s`;
  const gem = `${id}g`;
  const line = { stroke: OUTLINE, strokeWidth: 1.5, strokeLinejoin: "miter" as const };
  const corners = (d: string, fill: string, sw = 1.5) =>
    CORNERS.map((t, i) => <path key={i} d={d} transform={t || undefined} style={{ fill }} {...line} strokeWidth={sw} />);
  const sparkles = (
    <>
      <path d={star(18, 20, 5)} fill={`url(#${shine})`} {...line} strokeWidth={1} />
      <path d={star(79, 72, 4)} fill={`url(#${shine})`} {...line} strokeWidth={1} />
      {rarity === "mythic" && <path d={star(76, 22, 3)} fill={`url(#${shine})`} {...line} strokeWidth={1} />}
    </>
  );
  const gemColor = rarity === "mythic" ? MYTHIC_GEM : "currentColor";
  return (
    <svg viewBox="0 0 96 96" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" data-tile-frame={rarity}>
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "color-mix(in srgb, #fff 45%, currentColor)" }} />
          <stop offset="0.45" stopColor="currentColor" />
          <stop offset="1" style={{ stopColor: "color-mix(in srgb, #000 55%, currentColor)" }} />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" style={{ stopColor: "color-mix(in srgb, #fff 40%, currentColor)" }} />
        </linearGradient>
        <linearGradient id={gem} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: `color-mix(in srgb, #fff 70%, ${gemColor})` }} />
          <stop offset="0.5" style={{ stopColor: gemColor }} />
          <stop offset="1" style={{ stopColor: `color-mix(in srgb, #000 50%, ${gemColor})` }} />
        </linearGradient>
      </defs>
      {rarity === "uncommon" &&
        [
          [5, 5],
          [91, 5],
          [5, 91],
          [91, 91],
        ].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3} fill={`url(#${metal})`} stroke={OUTLINE} strokeWidth={1.2} />)}
      {rarity === "rare" && corners(diamond(7, 7, 7), `url(#${metal})`)}
      {rarity === "epic" && corners("M0 0L26 0L26 8L9 8L8 9L8 26L0 26Z", `url(#${metal})`)}
      {rarity === "legendary" && (
        <>
          {corners("M0 0L32 0L32 4L24 10L10 10L10 24L4 32L0 32Z", `url(#${metal})`)}
          {corners(diamond(6, 6, 4.5), `url(#${shine})`)}
          <path d="M34 0L62 0L58 6L38 6Z" fill={`url(#${metal})`} {...line} />
          <path d={diamond(48, 6, 6)} fill={`url(#${gem})`} {...line} />
          {sparkles}
        </>
      )}
      {rarity === "mythic" && (
        <>
          {corners("M0 0L38 0L38 4L30 11L13 11L11 13L11 30L4 38L0 38Z", `url(#${metal})`)}
          {corners("M0 0L14 0L0 14Z", "color-mix(in srgb, #000 45%, currentColor)")}
          <path d="M30 9L34 0L41 5L48 0L55 5L62 0L66 9Z" fill={`url(#${metal})`} {...line} />
          <path d={diamond(48, 7, 5)} fill={`url(#${gem})`} {...line} />
          <path d={diamond(48, 90, 5)} fill={`url(#${gem})`} {...line} />
          {sparkles}
        </>
      )}
    </svg>
  );
}
