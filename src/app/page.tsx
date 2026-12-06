import Link from "next/link";
import { LandingGate } from "@/components/LandingGate";
import { EnemyIcon } from "@/components/rpg/EnemyIcon";
import { ItemTile } from "@/components/rpg/ItemTile";
import { RadarChart } from "@/components/rpg/RadarChart";
import type { Rarity, Slot } from "@/lib/game/config";
import { RAID_BOSSES, WEEKLY_BOSSES } from "@/lib/game/bossData";

/*
 * The landing page for signed-out visitors (GAME_DESIGN.md 13.52). Signed-in users are sent on to
 * Train by LandingGate; sign-in lives at /signin. Every name, boss line and icon is the game's own;
 * the numbers in the example hero are made up for show.
 */

const SIGN_UP = "/signin?mode=signup";

const LOOT: { rarity: Rarity; slot: Slot; weapon?: string; baseId?: string; itemLevel: number; name: string }[] = [
  { rarity: "common", slot: "helmet", baseId: "warden-helmet", itemLevel: 1, name: "Common" },
  { rarity: "uncommon", slot: "gloves", itemLevel: 20, name: "Uncommon" },
  { rarity: "rare", slot: "weapon", weapon: "sword", itemLevel: 40, name: "Rare" },
  { rarity: "epic", slot: "chestplate", itemLevel: 60, name: "Epic" },
  { rarity: "legendary", slot: "weapon", weapon: "staff", itemLevel: 80, name: "Legendary" },
  { rarity: "mythic", slot: "weapon", weapon: "sword", baseId: "kingsbane", itemLevel: 80, name: "Mythic" },
];

const MYTHICS: { slot: Slot; weapon?: string; baseId: string; name: string }[] = [
  { slot: "weapon", weapon: "shield", baseId: "unyielding-wall", name: "The Unyielding Wall" },
  { slot: "gloves", baseId: "bloodletter-gauntlets", name: "Bloodletter Gauntlets" },
  { slot: "weapon", weapon: "staff", baseId: "staff-of-first-light", name: "Staff of First Light" },
  { slot: "helmet", baseId: "unbroken-helmet", name: "Revenant's Crown" },
];

const SAMPLE_STATS = { chest: 62, back: 71, shoulders: 48, arms: 55, legs: 80, core: 44 };
const LAST_MONTH = { chest: 36, back: 45, shoulders: 28, arms: 32, legs: 48, core: 24 };

const SETS = [
  { lift: "Bench press", detail: "3 × 8 · 80 kg", stat: "Chest", gain: "+2.4" },
  { lift: "Barbell row", detail: "4 × 10 · 70 kg", stat: "Back", gain: "+1.8" },
  { lift: "Back squat", detail: "5 × 5 · 120 kg", stat: "Legs", gain: "+3.1" },
];

const LOGGER = [
  ["Routines", "Build your split once, start it in one tap."],
  ["Rest timer", "Counts down between sets so you don't have to."],
  ["History and PRs", "Every set you've ever done, with your bests flagged."],
  ["Training calendar", "See which weeks you showed up and which you didn't."],
] as const;

export default function Landing() {
  const weekly = WEEKLY_BOSSES.slice(0, 4);
  const raids = RAID_BOSSES.slice(0, 3);

  return (
    <LandingGate>
      <div className="lp min-h-screen overflow-x-hidden bg-rpg-bg font-rpg-body text-rpg-text">
        <style>{CSS}</style>

        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-rpg-line bg-rpg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
            <span className="font-rpg-head text-xl font-bold uppercase tracking-wide">
              DoYouEven<span className="text-rpg-accent">LogBro</span>
            </span>
            <Link href="/signin" className="flex h-11 items-center px-3 text-sm text-rpg-text-2">
              Sign in
            </Link>
          </div>
        </header>

        {/* Hero */}
        <section className="relative">
          <div className="lp-grid pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative mx-auto grid max-w-5xl gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.1fr_1fr] md:items-center md:pt-20">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-rpg-accent">Free workout tracker · RPG built in</p>
              <h1 className="mt-4 font-rpg-head text-[3.25rem] font-bold uppercase leading-[0.9] md:text-7xl">
                Lift real weight.
                <br />
                <span className="text-rpg-accent">Level a real hero.</span>
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-rpg-text-2">
                Log your sets like you already do. Your chest, back and legs become your hero&apos;s stats, and your hero fights
                bosses with your friends. Skip the gym, and your hero gets rusty.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={SIGN_UP} className="lp-cta flex h-12 items-center justify-center bg-rpg-accent px-6 font-rpg-head text-lg font-bold uppercase tracking-wide text-rpg-on-accent">
                  Create free account
                </Link>
                <a href="#loop" className="flex h-12 items-center justify-center border border-rpg-line-strong px-6 font-rpg-head text-lg font-semibold uppercase tracking-wide">
                  How it works
                </a>
              </div>
              <p className="mt-4 text-xs text-rpg-muted">No subscription. No ads. No global leaderboard.</p>
            </div>

            {/* Hero visual: a logged workout turning into stats and loot */}
            <div className="relative mx-auto w-full max-w-sm">
              <div className="lp-card border border-rpg-line bg-rpg-surface p-4">
                <div className="flex items-center justify-between text-xs text-rpg-muted">
                  <span className="uppercase tracking-widest">Today · Push / Pull / Legs</span>
                  <span>52 min</span>
                </div>
                <ul className="mt-3 divide-y divide-rpg-line-soft">
                  {SETS.map((s, i) => (
                    <li key={s.lift} className="lp-row flex items-center justify-between py-3" style={{ animationDelay: `${0.25 + i * 0.35}s` }}>
                      <div>
                        <div className="text-sm">{s.lift}</div>
                        <div className="text-xs text-rpg-muted">{s.detail}</div>
                      </div>
                      <span className="lp-gain text-sm font-semibold text-rpg-good" style={{ animationDelay: `${0.55 + i * 0.35}s` }}>
                        {s.stat} {s.gain}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center gap-3 border-t border-rpg-line pt-4">
                  <div className="lp-drop" style={{ animationDelay: "1.7s" }}>
                    <ItemTile slot="weapon" weapon="sword" baseId="kingsbane" itemLevel={80} rarity="mythic" size={56} />
                  </div>
                  <div className="lp-row" style={{ animationDelay: "1.8s" }}>
                    <div className="text-xs uppercase tracking-widest text-rpg-mythic">Mythic drop</div>
                    <div className="font-rpg-head text-2xl font-bold uppercase leading-none">Kingsbane</div>
                  </div>
                </div>
              </div>
              <div className="lp-badge absolute -right-2 -top-4 border border-rpg-line-strong bg-rpg-bg px-3 py-1.5 font-rpg-head text-sm font-bold uppercase md:-right-6">
                Power <span className="text-rpg-accent">1,284</span>
              </div>
            </div>
          </div>
        </section>

        {/* The loop */}
        <section id="loop" className="border-t border-rpg-line bg-rpg-surface/40">
          <div className="mx-auto max-w-5xl px-5 py-16">
            <SectionHead kicker="The loop" title="Train. Grow. Fight." />
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              <Step n="01" title="Log your workout" body="Sets, reps and weight. Every exercise trains one muscle, and the work you put in counts.">
                <div className="space-y-2 text-xs">
                  {SETS.slice(0, 2).map((s) => (
                    <div key={s.lift} className="flex justify-between border border-rpg-line-soft bg-rpg-bg px-3 py-2">
                      <span>{s.lift}</span>
                      <span className="text-rpg-muted">{s.detail}</span>
                    </div>
                  ))}
                </div>
              </Step>
              <Step n="02" title="Your stats grow" body="Six stats from your real training. Skip legs and everyone can see it.">
                <div className="mx-auto max-w-[220px]">
                  <RadarChart values={SAMPLE_STATS} previous={LAST_MONTH} previousLabel="last month" />
                </div>
              </Step>
              <Step n="03" title="Fight for loot" body="Your hero fights on your stats. Win gear, climb the Boss Tower, raid with friends.">
                <div className="flex items-center gap-3 border border-rpg-line-soft bg-rpg-bg p-3">
                  <EnemyIcon name="Grond the Crusher" size={44} className="text-rpg-bad" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs">Grond the Crusher</div>
                    <div className="mt-1.5 h-2 bg-rpg-surface-2">
                      <div className="lp-hp h-full bg-rpg-bad" />
                    </div>
                  </div>
                </div>
              </Step>
            </ol>
          </div>
        </section>

        {/* Loot */}
        <section className="border-t border-rpg-line">
          <div className="mx-auto max-w-5xl px-5 py-16">
            <SectionHead kicker="Loot" title="From grey to mythic." />
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-rpg-text-2">
              Six rarities, five gear tiers, three classes. Mythics aren&apos;t a set: each one changes how your hero fights.
            </p>
            <ul className="mt-8 grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-6">
              {LOOT.map((l) => (
                <li key={l.rarity} className="flex flex-col items-center gap-2 text-center">
                  <ItemTile slot={l.slot} weapon={l.weapon} baseId={l.baseId} itemLevel={l.itemLevel} rarity={l.rarity} size={80} />
                  <span className="text-xs capitalize text-rpg-text-2">{l.name}</span>
                </li>
              ))}
            </ul>
            <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
              {MYTHICS.map((m) => (
                <div key={m.baseId} className="flex items-center gap-3 border border-rpg-line bg-rpg-surface p-3">
                  <ItemTile slot={m.slot} weapon={m.weapon} baseId={m.baseId} itemLevel={80} rarity="mythic" size={48} />
                  <span className="font-rpg-head text-base font-semibold uppercase leading-tight">{m.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bosses */}
        <section className="border-t border-rpg-line bg-rpg-surface/40">
          <div className="mx-auto max-w-5xl px-5 py-16">
            <SectionHead kicker="Bosses" title="A new boss every week." />
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {weekly.map((b) => (
                <li key={b.id} className="flex items-center gap-4 border border-rpg-line bg-rpg-bg p-4">
                  <EnemyIcon name={b.name} size={48} className="text-rpg-text" />
                  <div>
                    <div className="font-rpg-head text-xl font-bold uppercase leading-tight">{b.name}</div>
                    <div className="mt-0.5 text-xs italic text-rpg-muted">{b.epithet}</div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-10 border border-rpg-legendary/50 bg-rpg-bg p-5">
              <div className="text-xs uppercase tracking-[0.2em] text-rpg-legendary">Party raids · 2 to 4 friends</div>
              <ul className="mt-4 space-y-3">
                {raids.map((r) => (
                  <li key={r.id}>
                    <span className="font-rpg-head text-lg font-bold uppercase">{r.name}</span>
                    <span className="ml-2 text-xs text-rpg-muted">{r.epithet}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Logger first */}
        <section className="border-t border-rpg-line">
          <div className="mx-auto grid max-w-5xl gap-10 px-5 py-16 md:grid-cols-2">
            <div>
              <SectionHead kicker="Don't care about games?" title="It's a proper logger first." />
              <p className="mt-4 text-[15px] leading-relaxed text-rpg-text-2">
                Turn the game off in your head and you still have a fast, free workout tracker. The hero just makes skipping feel worse.
              </p>
            </div>
            <ul className="grid gap-px border border-rpg-line bg-rpg-line">
              {LOGGER.map(([t, d]) => (
                <li key={t} className="bg-rpg-bg p-4">
                  <div className="font-rpg-head text-lg font-bold uppercase">{t}</div>
                  <div className="mt-1 text-xs text-rpg-muted">{d}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Friends */}
        <section className="border-t border-rpg-line bg-rpg-surface/40">
          <div className="mx-auto max-w-5xl px-5 py-16">
            <SectionHead kicker="Friends only" title="No global leaderboard." />
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-rpg-text-2">
              You&apos;re not competing with strangers who log 900 lb bench presses. Follow your mates, see their workouts, and beat them
              on the leaderboards that matter.
            </p>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative border-t border-rpg-line">
          <div className="lp-grid pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative mx-auto max-w-5xl px-5 py-20 text-center">
            <h2 className="font-rpg-head text-5xl font-bold uppercase leading-[0.95] md:text-6xl">
              Do you even
              <br />
              <span className="text-rpg-accent">log, bro?</span>
            </h2>
            <Link href={SIGN_UP} className="lp-cta mx-auto mt-8 flex h-12 max-w-xs items-center justify-center bg-rpg-accent px-6 font-rpg-head text-lg font-bold uppercase tracking-wide text-rpg-on-accent">
              Start your hero
            </Link>
            <p className="mt-4 text-xs text-rpg-muted">Free. Works on your phone. Add it to your home screen.</p>
          </div>
        </section>
      </div>
    </LandingGate>
  );
}

function SectionHead({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.2em] text-rpg-accent">{kicker}</p>
      <h2 className="mt-2 font-rpg-head text-4xl font-bold uppercase leading-none md:text-5xl">{title}</h2>
    </div>
  );
}

function Step({ n, title, body, children }: { n: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col border border-rpg-line bg-rpg-bg p-5">
      <span className="font-rpg-head text-4xl font-bold text-rpg-line-strong">{n}</span>
      <h3 className="mt-1 font-rpg-head text-2xl font-bold uppercase">{title}</h3>
      <p className="mt-2 text-xs leading-relaxed text-rpg-muted">{body}</p>
      <div className="mt-5">{children}</div>
    </li>
  );
}

const CSS = `
.lp-grid {
  background-image:
    linear-gradient(var(--color-rpg-line-soft) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-rpg-line-soft) 1px, transparent 1px);
  background-size: 32px 32px;
  mask-image: radial-gradient(ellipse at 70% 40%, #000 0%, transparent 70%);
}
.lp-card { box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.5), 0 0 0 1px var(--color-rpg-line-soft); }
.lp-badge { transform: rotate(3deg); }
@media (prefers-reduced-motion: no-preference) {
  .lp-row { opacity: 0; animation: lp-in 0.5s ease-out forwards; }
  .lp-gain { opacity: 0; animation: lp-pop 0.4s ease-out forwards; }
  .lp-drop { opacity: 0; animation: lp-drop 0.6s cubic-bezier(.2,1.4,.4,1) forwards; }
  .lp-hp { animation: lp-hp 3.5s ease-in-out infinite; }
  .lp-cta { animation: lp-glow 2.8s ease-in-out infinite; }
}
.lp-hp { width: 30%; }
@keyframes lp-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes lp-pop { 0% { opacity: 0; transform: scale(.6); } 70% { opacity: 1; transform: scale(1.15); } 100% { opacity: 1; transform: none; } }
@keyframes lp-drop { 0% { opacity: 0; transform: translateY(-14px) scale(.7); } 100% { opacity: 1; transform: none; } }
@keyframes lp-hp { 0% { width: 100%; } 80% { width: 8%; } 100% { width: 100%; } }
@keyframes lp-glow { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-rpg-accent) 0%, transparent); } 50% { box-shadow: 0 0 24px 2px color-mix(in srgb, var(--color-rpg-accent) 45%, transparent); } }
`;
