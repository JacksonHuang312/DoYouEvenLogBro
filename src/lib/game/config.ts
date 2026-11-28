/**
 * Every tunable number in the game (GAME_DESIGN.md). Logic in src/lib/game/ reads from here and
 * never hard-codes values, so rebalancing is a config change, not a data migration.
 */

export const STATS = ["chest", "back", "shoulders", "arms", "legs", "core"] as const;
export type Stat = (typeof STATS)[number];

/**
 * The 17 sub-muscles (the `muscle` values in src/data/exercises.json), grouped by stat. A stat is
 * the sum of its sub-muscles' points; the numbers are each sub-muscle's share of a typical stat,
 * used only to pick quest targets (minMuscleWeight). Section 2.1.
 */
export const STAT_MUSCLES = {
  chest: { chest: 1 },
  back: { lats: 0.4, "middle back": 0.4, "lower back": 0.2 },
  shoulders: { shoulders: 0.75, traps: 0.2, neck: 0.05 },
  arms: { triceps: 0.45, biceps: 0.4, forearms: 0.15 },
  legs: { quadriceps: 0.35, hamstrings: 0.3, calves: 0.15, glutes: 0.1, adductors: 0.05, abductors: 0.05 },
  core: { abdominals: 1 },
} as const satisfies Record<Stat, Record<string, number>>;

type ValuesOf<T> = T[keyof T];
export type SubMuscle = ValuesOf<{ [S in Stat]: keyof (typeof STAT_MUSCLES)[S] }>;

export const SUB_MUSCLES = STATS.flatMap((s) => Object.keys(STAT_MUSCLES[s])) as SubMuscle[];

/** Power = Σ(stat × multiplier). Legs and Back are the largest muscle groups; Core counts half. Section 2.5. */
export const POWER_MULTIPLIERS: Record<Stat, number> = {
  chest: 1,
  back: 1.2,
  shoulders: 1,
  arms: 1,
  legs: 1.2,
  core: 0.5,
};

// ---- Stat points (stat rework, section 10) ----

export const STAT_POINTS = {
  /** Points for a working set. */
  perSet: 1,
  /** Points for a working set of an exercise that beat your last session of it. */
  progressedSet: 1.25,
  /** A stat is its points divided by this. No cap. */
  perStat: 10,
  /** At most this many working sets per stat (muscle group) count in one workout; progressed sets first. */
  maxSetsPerStat: 8,
  /**
   * The weight step for "beat your last session". Workouts don't store the routine's rep range or
   * step, so stats use a fixed step (just under 5 lb) and a minimum of 1 rep: a replay of the
   * history always gives the same answer.
   */
  stepKg: 2.25,
};

/**
 * Training weeks kept per sub-muscle in game/muscles (for Iron Habit). Must cover
 * ACHIEVEMENTS.ironHabit.outOf.
 */
export const WEEKS_KEPT = 16;

/** Sets beyond these are treated as typos and ignored by the game. */
export const SANITY = { maxLoadKg: 600, maxReps: 100 };

// ---- Rep ranges and progression (section 9.2) ----

export const PROGRESSION = {
  /** A rep range's bounds: both ends are whole numbers in here, min at most max. */
  minReps: 1,
  maxReps: 30,
  /** The weight added when progressing, in the display unit, unless an exercise sets its own step. */
  defaultStep: { kg: 2.5, lb: 5 },
  /** Suggested weights are rounded to this much in the display unit, so conversions leave no stray decimals. */
  suggestionRounding: 0.5,
  /** Two loads this close (kg) count as the same weight. */
  sameWeightKg: 0.01,
};

// ---- Rust (stat rework, replaces decay) ----

/**
 * Stats never lose points. A stat untrained for `graceDays` days fights at reduced strength:
 * −perDay for each day from then on, at most `max`. Training any of its sub-muscles once clears it.
 * Pauses, and injury flags on that stat, stop the clock.
 */
export const RUST = {
  graceDays: 14,
  perDay: 0.01,
  max: 0.3,
};

// ---- Workouts, coins and XP (section 3) ----

/** A workout needs this many working sets (warm-ups and cardio excluded) to count. */
export const MIN_WORKING_SETS = 4;

/** Exercises in these categories never affect stats or count as working sets. */
export const EXCLUDED_CATEGORIES = ["cardio"];

/** A workout can't start more than this far in the future (clock skew allowance). */
export const MAX_FUTURE_MS = 24 * 60 * 60 * 1000;

export const COINS = {
  base: 50,
  /** Extra for doing a scheduled workout on its scheduled day. */
  scheduledBonus: 25,
  /** The scheduled bonus drops by this fraction per day off the scheduled day... */
  offDayPenaltyPerDay: 0.2,
  /** ...and is 0 when more than this many days off. */
  offDayMaxDays: 3,
  /** Most coins claims can pay in one day (the claim day, in the user's time zone). */
  dailyCap: 150,
  /** One-time grant to accounts that existed before the RPG (paid by the backfill script). */
  welcomeBonus: 500,
};

export const XP = {
  perWorkout: 20,
  /** Workout XP pays at most once per this many hours (claim time), matching the 2-a-day coin cap. Stat XP is unaffected. */
  workoutCooldownHours: 12,
  /** Per point of power above the highest power reached before. */
  perPowerPoint: 10,
  /**
   * Levels 1 to maxLevel on a curve (GAME_DESIGN.md 13.2): reaching level L takes
   * round(curve.base × (L − 1) ^ curve.exponent) XP in all, so early levels come every workout or
   * two and later ones about a week apart. Level 100 at about 2 years of 4 workouts a week
   * (npm run pacing-table). XP keeps counting past maxLevel.
   */
  curve: { base: 22, exponent: 1.5 },
  maxLevel: 100,
};

/**
 * The steady player `npm run pacing-table` simulates (stat rework, section 10), and the design
 * doc's pacing targets in months. Only the table reads this; nothing in the game does.
 */
export const PACING = {
  workoutsPerWeek: 4,
  /** 16 working sets a workout, split like a typical push/pull/legs week. */
  setsPerStat: { chest: 3, back: 3.5, shoulders: 2.5, arms: 3, legs: 3, core: 1 } as Record<Stat, number>,
  /** Share of sets whose exercise beat its last session. */
  progressedShare: 0.45,
  /** Two of the three weekly quests claimed. */
  questXpPerWeek: 50,
  /** "Decent gear" [months, gear power]: early drops and shop buys, an Epic set at a year, a full Legendary set at two. */
  gearByMonth: [
    [0, 0],
    [3, 20],
    [6, 45],
    [12, 75],
    [18, 110],
    [24, 132],
    [36, 150],
  ] as [number, number][],
  /** Class bonus plus a title or two. */
  bonusPct: 0.08,
  targets: {
    weeklyTier: [0, null, 8, 14, 24] as (number | null)[],
    campaign: 9,
    bossTower: 30,
    level100: 24,
  },
};

// ---- Schedule (sections 3.2, 7.2) ----

export const SCHEDULE = {
  /**
   * A workout can fill a scheduled day this many days away (the off-day curve's reach, COINS.offDayMaxDays).
   * Also the most days after a scheduled day that a claim can still use it.
   */
  matchDays: COINS.offDayMaxDays,
  /** A workout done on its day but claimed the next day (sync delay) still pays in full. */
  syncGraceDays: 1,
  /** Schedule versions kept in game/schedule. A change starts tomorrow, so history never rewrites. */
  versionsKept: 10,
  /** Weeks of matched scheduled days kept (they stop mattering after matchDays). */
  matchedWeeksKept: 5,
};

// ---- Weekly quests (section 3.4) ----

export const QUESTS = {
  /** One reward per slot: weakest stat, weakest sub-muscle, consistency. About 100 coins a week. */
  rewards: [
    { coins: 30, xp: 25 },
    { coins: 30, xp: 25 },
    { coins: 40, xp: 25 },
  ],
  /** Working sets for the weakest-stat quest and the weakest-sub-muscle quest. */
  statSets: 12,
  muscleSets: 8,
  /** Consistency quests: distinct training days, or counted workouts. */
  daysTarget: 3,
  workoutsTarget: 4,
  /** "N scheduled workouts on their day": needs at least `scheduledMin` slots left this week; at most `scheduledMax`. */
  scheduledMin: 2,
  scheduledMax: 4,
  /** Core is ranked as if its score were divided by this, so it is picked less often. Matches its power multiplier. */
  coreWeight: POWER_MULTIPLIERS.core,
  /** Only sub-muscles weighing at least this much in their stat get a quest (never "neck"). */
  minMuscleWeight: 0.15,
  /** Rerolls pick randomly among this many of the weakest candidates. */
  rerollPool: 3,
  /** Coins for the first and second reroll of a week. */
  rerollCosts: [25, 50],
  /** A finished quest can still be claimed this many days after its week ends. */
  claimGraceDays: 3,
  /** Scrap paid with every claimed quest, on top of its coins and XP (a small salvage faucet). */
  scrapPerQuest: 5,
};

// ---- Pause mode and injury flags (section 3.6) ----

export const PAUSE = {
  minDays: 7,
  maxDays: 28,
  /** Days between the end of one pause and the start of the next. */
  cooldownDays: 14,
  /** Ended pauses are kept this long (rust needs them to stay frozen). */
  historyDays: 365,
};

export const INJURY = {
  maxStats: 2,
  expiryWeeks: 8,
  /** A flag can be renewed this many times (flags waive boss minimums, so they mustn't last forever). */
  maxRenewals: 2,
  /** A stat can be flagged again only this many days after its last flag ended (cleared or expired). */
  reflagWaitDays: 7,
  maxNoteLength: 200,
  historyDays: 365,
};

// ---- Items (sections 5 and 12) ----

export const ARMOR_SLOTS = ["helmet", "chestplate", "gloves", "leggings", "boots"] as const;
export type ArmorSlot = (typeof ARMOR_SLOTS)[number];

/** Accessories are never part of a set. */
export const ACCESSORY_SLOTS = ["ring", "necklace", "belt", "charm"] as const;
export type AccessorySlot = (typeof ACCESSORY_SLOTS)[number];

/** One weapon slot (GAME_DESIGN.md 13.6): never part of a set. */
export const WEAPON_SLOT = "weapon" as const;

/** What an item is for (item.slot). */
export const SLOTS = [WEAPON_SLOT, ...ARMOR_SLOTS, ...ACCESSORY_SLOTS] as const;
export type Slot = (typeof SLOTS)[number];
export const isAccessory = (slot: Slot): slot is AccessorySlot => (ACCESSORY_SLOTS as readonly string[]).includes(slot);
export const isWeapon = (slot: Slot) => slot === WEAPON_SLOT;

/** Where an item is worn (the keys of the equipped map). Rings and charms have two positions each. */
export const POSITIONS = ["weapon", "helmet", "chestplate", "gloves", "leggings", "boots", "ring1", "ring2", "necklace", "belt", "charm1", "charm2"] as const;
export type Position = (typeof POSITIONS)[number];

/** The slot a position takes: "ring2" → "ring". */
export const slotOfPosition = (position: Position): Slot => position.replace(/\d$/, "") as Slot;
/** The positions an item of a slot can be worn in. */
export const positionsOf = (slot: Slot): Position[] => POSITIONS.filter((p) => slotOfPosition(p) === slot);

/** The combat attributes gear power splits into. */
export const ATTRIBUTES = ["hp", "atk", "def"] as const;
export type Attribute = (typeof ATTRIBUTES)[number];
/** A split of an item's power across attributes, in whole percents that add up to 100: { hp: 70, def: 30 }. */
export type Focus = Partial<Record<Attribute, number>>;

/** The rarity ladder, lowest first. */
export const RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "mythic"] as const;
export type Rarity = (typeof RARITIES)[number];

/** The rarities the shop sells. Legendary only drops from bosses; Mythic drops late or comes from a Legendary and a Mythic Core. */
export const SHOP_RARITIES = ["common", "uncommon", "rare", "epic"] as const;
export type ShopRarity = (typeof SHOP_RARITIES)[number];

/** Item levels (GAME_DESIGN.md 13.5): an item's level is where it dropped, and you can't wear one above your own. */
export const ITEM_LEVEL = { min: 1, max: 100 };

/**
 * The level bands of the named sets and weapons (13.5): one set per class and one weapon per type
 * starts at each of these levels and covers up to the next. A piece's own level is wherever it dropped.
 */
export const LEVEL_BANDS = [1, 20, 40, 60, 80] as const;

export const GEAR = {
  /**
   * An armor piece's power at item level L, Common, +0: base + perLevel × L + perLevelSq × L² (*draft*).
   * Fitted so a full Common loadout at its level is about 12-20% of the pacing player's body power then
   * (level 20 ≈ 1.5 a piece, 50 ≈ 4, 100 ≈ 10.5), leaving rarity and sets room under the gear cap.
   */
  levelPower: { base: 0.5, perLevel: 0.04, perLevelSq: 0.0006 },
  /** Power = level power × this (*draft*): a Legendary is worth roughly a Common about 20 levels higher. */
  rarityMultiplier: { common: 1, uncommon: 1.15, rare: 1.3, epic: 1.5, legendary: 1.75, mythic: 2 } as Record<Rarity, number>,
  /** An accessory is about 40% of an armor piece; the weapon is the strongest single piece (13.6). */
  accessoryWeight: 0.4,
  weaponWeight: 2,
  /** Each + step adds this fraction of the piece's power. */
  plusStep: 0.04,
  maxPlus: 2,
  /** Gear's share of battle power is at most this: gear ≤ maxShare / (1 − maxShare) × body power. */
  maxShare: 0.3,
  /** The focus of an item that has none (older items, or a base that left the catalog): the slot's own split. */
  slotFocus: {
    weapon: { atk: 80, hp: 20 },
    helmet: { hp: 70, def: 30 },
    chestplate: { def: 70, hp: 30 },
    gloves: { atk: 70, hp: 30 },
    leggings: { hp: 70, atk: 30 },
    boots: { atk: 70, def: 30 },
    ring: { atk: 70, hp: 30 },
    necklace: { hp: 60, def: 40 },
    belt: { def: 70, hp: 30 },
    charm: { hp: 34, atk: 33, def: 33 },
  } as Record<Slot, Focus>,
};

/**
 * What an accessory's effect does (Phase 5 hook: nothing reads these in combat yet). `value` is
 * the effect at Legendary strength, scaled down below it by EFFECT_SCALE. No effect may change the
 * coins or XP earned (section 12).
 */
export const ACCESSORY_EFFECTS = {
  crit: { label: "Crit chance", value: 0.025 },
  healing: { label: "Healing", value: 0.03 },
  damageReduction: { label: "Damage reduction", value: 0.02 },
  /** Skill cooldown and time between basic attacks are this much shorter (not the ultimate). Replaces boss cooldown reduction. */
  haste: { label: "Haste", value: 0.05 },
  /** The ultimate's energy fills this much faster. */
  ultCharge: { label: "Ult charge", value: 0.075 },
  /** Heal this share of the damage you deal. */
  lifesteal: { label: "Lifesteal", value: 0.02 },
  /** Crits deal this much more than COMBAT.critMultiplier. */
  critDamage: { label: "Crit damage", value: 0.1 },
  /** Extra damage against an enemy under COMBAT.finisherBelowPct of its HP. */
  finisher: { label: "Finisher", value: 0.1 },
  /** Guard (Vanguard skill) lasts this much longer. */
  guardDuration: { label: "Guard duration", value: 0.125 },
  /** Bastion's shield (Vanguard ultimate) is this much bigger. */
  bastionShield: { label: "Bastion shield", value: 0.1 },
  /** Every physical hit taken deals this share of it back. */
  thorns: { label: "Thorns", value: 0.025 },
  /** Mend and Radiance heal this much more. */
  healPower: { label: "Heal power", value: 0.1 },
  /** Bleeding hurts this much less. */
  bleedResist: { label: "Bleed resistance", value: 0.075 },
  salvageYield: { label: "Salvage yield", value: 0.1 },
  rerollDiscount: { label: "Shop reroll discount", value: 0.15 },
} as const;
export type AccessoryEffect = keyof typeof ACCESSORY_EFFECTS;

/** An effect's strength by the item's current rarity, as a share of its Legendary value. */
export const EFFECT_SCALE: Record<Rarity, number> = { common: 0.2, uncommon: 0.4, rare: 0.6, epic: 0.8, legendary: 1, mythic: 1.25 };

/**
 * Weapons (GAME_DESIGN.md 13.6, *draft*). Open to every class; the matching class gets classBonus more
 * weapon power. Every type deals damage, but the focus and effects differ: a staff is weaker than a
 * sword of the same level and rarity, yet an Epic staff still out-damages an Uncommon sword. The
 * effects are at Legendary strength, scaled by EFFECT_SCALE like an accessory's.
 */
export const WEAPON_TYPES = ["sword", "staff", "shield"] as const;
export type WeaponType = (typeof WEAPON_TYPES)[number];
export const WEAPONS: Record<WeaponType, { label: string; classId: ClassId; focus: Focus; effects: { id: AccessoryEffect; value: number }[] }> = {
  sword: { label: "Sword", classId: "striker", focus: { atk: 90, hp: 10 }, effects: [{ id: "critDamage", value: 0.1 }] },
  staff: {
    label: "Staff",
    classId: "cleric",
    focus: { atk: 85, hp: 15 },
    effects: [
      { id: "healPower", value: 0.1 },
      { id: "healing", value: 0.01 },
    ],
  },
  shield: {
    label: "Shield",
    classId: "vanguard",
    focus: { def: 60, atk: 25, hp: 15 },
    effects: [
      { id: "guardDuration", value: 0.075 },
      { id: "bastionShield", value: 0.05 },
    ],
  },
};
/** The class's own weapon type adds this share to the weapon's power. */
export const WEAPON_CLASS_BONUS = 0.1;

/**
 * Set bonuses: equipping this many pieces of one set multiplies gear power before the gear cap.
 * The highest reached applies (5 pieces is +20% in all, not +28%). The bonus multiplies only the power
 * of that set's own equipped pieces, and only the best equipped set counts. Not part of the bonus bucket.
 */
export const SET_BONUS = [
  { pieces: 3, gearPct: 0.08 },
  { pieces: 5, gearPct: 0.2 },
];

/** Titles and class bonuses add up in one bucket, capped here, that multiplies battle power. */
export const BONUS_BUCKET_CAP = 0.25;

// ---- Shop, selling and salvage (sections 5, 10 and 12) ----

/** What an item of each rarity is worth before the shop's markup. */
export const ITEM_VALUE: Record<ShopRarity, number> = { common: 150, uncommon: 450, rare: 1000, epic: 2500 };

export const SHOP = {
  /** The shop charges the value plus this (150 → 190, 450 → 565, 1000 → 1250, 2500 → 3125). */
  markup: 0.25,
  /** Shop and sell prices are rounded to this many coins. */
  roundTo: 5,
  /** Offers in a week's stock. */
  offers: 6,
  /** Relative chance of each rarity per offer. */
  rarityWeights: { common: 35, uncommon: 35, rare: 20, epic: 10 } as Record<ShopRarity, number>,
  /** At most this many Epic offers in one stock. */
  maxEpic: 1,
  /** Each offer is an accessory with this chance, a weapon with weaponShare, otherwise armor. */
  accessoryShare: 0.3,
  weaponShare: 0.1,
  /** Coins for the first and second reroll of a week. */
  rerollCosts: [100, 200],
};

/** Common to Epic items sell for this share of their rarity's value (pre-markup). Legendary and Mythic can't be sold. */
export const SELL_SHARE = 0.25;

/** Upgrade and salvage materials. Mythic Cores only come from bosses (Phase 5). */
export const MATERIALS = ["scrap", "mythicCore"] as const;
export type Material = (typeof MATERIALS)[number];

/**
 * Scrap from salvaging an item: this by its rarity, times (levelBase + item level × perLevel), so a level-1
 * item pays about half and a level-100 one about 1.5 times (*draft*). Coins and scrap spent on it aren't refunded.
 */
export const SALVAGE: Record<Rarity, number> = { common: 5, uncommon: 15, rare: 35, epic: 80, legendary: 150, mythic: 250 };
export const SALVAGE_LEVEL = { levelBase: 0.5, perLevel: 0.01 };

/**
 * Auto-salvage (13.9): the player picks one of these, and anything of a lower rarity is salvaged for them
 * (fight drops as they land, or everything unequipped with the bulk button). Legendary and Mythic never are.
 */
export const AUTO_SALVAGE_BELOW = ["uncommon", "rare", "epic", "legendary"] as const;
export type AutoSalvageBelow = (typeof AUTO_SALVAGE_BELOW)[number];
/** The most items one bulk salvage request takes. */
export const BULK_SALVAGE_MAX = 200;

/** Reforging raises an item to your level for this much scrap per level gained, by rarity (*draft*, 13.5). */
export const REFORGE_SCRAP_PER_LEVEL: Record<Rarity, number> = { common: 1, uncommon: 1, rare: 2, epic: 3, legendary: 5, mythic: 8 };

export interface UpgradeCost {
  coins: number;
  scrap: number;
  mythicCore?: number;
}

/**
 * Cost of the next plus level by current rarity: +0 → +1, +1 → +2. Rarity never changes by upgrading
 * (13.5), except the endgame path: a Legendary at +2 becomes a Mythic at +0 for MYTHIC_PROMOTION.
 */
export const UPGRADE_COSTS: Record<Rarity, [UpgradeCost, UpgradeCost]> = {
  common: [{ coins: 40, scrap: 2 }, { coins: 60, scrap: 3 }],
  uncommon: [{ coins: 100, scrap: 4 }, { coins: 150, scrap: 6 }],
  rare: [{ coins: 250, scrap: 8 }, { coins: 350, scrap: 12 }],
  epic: [{ coins: 600, scrap: 15 }, { coins: 800, scrap: 20 }],
  legendary: [{ coins: 1200, scrap: 30 }, { coins: 1600, scrap: 40 }],
  mythic: [{ coins: 2500, scrap: 50 }, { coins: 3500, scrap: 70 }],
};
export const MYTHIC_PROMOTION: UpgradeCost = { coins: 4000, scrap: 80, mythicCore: 1 };

// ---- Titles (section 5.1) ----

export const TITLES = {
  defaultSlots: 1,
  maxSlots: 3,
  /** Coins for the second and third title slot. */
  slotCosts: [500, 1500],
};

/** What each achievement asks for, and its title's bonus (a share of battle power, in the bonus bucket). */
export const ACHIEVEMENTS = {
  /** This many counted workouts in all. */
  firstSteps: { workouts: 6, bonus: 0.02 },
  /** This many counted workouts in each of `weeks` weeks in a row. */
  regular: { weeks: 4, workoutsPerWeek: 3, bonus: 0.03 },
  /** No skipped scheduled workout for `days` days, with at least `minSlots` scheduled in that time. */
  unbroken: { days: 28, minSlots: 8, bonus: 0.05 },
  /** Beat your last session on exercises of this many different stats in one workout. */
  recordBreaker: { stats: 3, bonus: 0.03 },
  /** Claim every quest of one week. */
  questmaster: { bonus: 0.03 },
  /** Every stat at this or more at the same time. */
  wellRounded: { minStat: 50, bonus: 0.04 },
  /** Trained in `weeks` of the last `outOf` weeks. `outOf` must fit in WEEKS_KEPT. */
  ironHabit: { weeks: 12, outOf: 16, bonus: 0.04 },
  /** This many counted workouts in all. */
  centurion: { workouts: 100, bonus: 0.03 },
};

/** Weeks start Sunday 00:00 in the user's time zone (section 3.5). */
export const WEEK_START_DAY = 0;

export const DEFAULT_TIME_ZONE = "UTC";

// ---- Level rewards and stat points (GAME_DESIGN.md 13.3) ----

/** Paid once per level reached, on top of the claim or quest that reached it; every 10th level pays `tenth` instead. Outside the daily coin cap. */
export const LEVEL_REWARDS = { coins: 25, scrap: 5, tenth: { coins: 250, scrap: 50 } };

/**
 * Every level past 1 gives `perLevel` stat points. A point in a stat makes it `pctPerPoint` stronger
 * in fights only (radar, Power, XP, quests, titles and boss minimums use earned stats), at most
 * `maxPerStat` points a stat. A full level-100 spread is worth about +8% battle power. Resetting
 * them all costs `respecCost` coins.
 */
export const LEVEL_POINTS = { perLevel: 1, pctPerPoint: 0.005, maxPerStat: 30, respecCost: 500 };

/**
 * Anti-farming (GAME_DESIGN.md 13.8): at most this many counted workouts on one calendar day (the
 * workout's own day in the user's zone, so a week of offline workouts syncing at once still counts).
 * Day counts are kept for `keepDays`.
 */
export const DAILY_WORKOUTS = { max: 2, keepDays: 30 };

/**
 * Fight energy (GAME_DESIGN.md 13.7): each counted workout gives `perWorkout`, up to `max`. A
 * Campaign or endless tower request spends one (an auto-climb is one). New players start with `start`.
 */
export const ENERGY = { perWorkout: 3, max: 9, start: 3 };

// ---- Combat (sections 4 and 10, Phase 5) ----
// First draft of every combat number. After the fight engine is built, scripts/combat-table.ts prints
// win chances by class, boss type and power ratio so these can be tuned.

export const CLASS_IDS = ["vanguard", "striker", "cleric"] as const;
export type ClassId = (typeof CLASS_IDS)[number];

export interface ClassDef {
  name: string;
  /** Added to the bonus pool (titles + class, capped at BONUS_BUCKET_CAP). Small on purpose: titles share it. */
  bucketPct: number;
  /** How this class turns stats into combat attributes: multiplies HP, ATK and DEF. */
  weights: { hp: number; atk: number; def: number };
  /** Seconds between basic attacks. */
  attackEverySec: number;
  skill: { name: string; cooldownSec: number; firstAtSec: number };
  ultimate: { name: string };
}

/** Picking a class is free once; after that a switch costs coins, at most once per `everyDays` since the last switch. */
export const CLASS_SWITCH = { cost: 300, everyDays: 7 };

export const CLASSES: Record<ClassId, ClassDef> = {
  vanguard: {
    name: "Vanguard",
    bucketPct: 0.03,
    weights: { hp: 1.2, atk: 0.7, def: 1.2 },
    attackEverySec: 0.9,
    skill: { name: "Guard", cooldownSec: 6, firstAtSec: 2 },
    ultimate: { name: "Bastion" },
  },
  striker: {
    name: "Striker",
    bucketPct: 0.03,
    weights: { hp: 0.9, atk: 1.4, def: 0.8 },
    attackEverySec: 0.9,
    skill: { name: "Power Strike", cooldownSec: 6, firstAtSec: 3 },
    ultimate: { name: "Execution" },
  },
  cleric: {
    name: "Cleric",
    bucketPct: 0.03,
    weights: { hp: 1.1, atk: 0.8, def: 1 },
    attackEverySec: 1,
    skill: { name: "Mend", cooldownSec: 6, firstAtSec: 3 },
    ultimate: { name: "Radiance" },
  },
};

/** What each class's skill and ultimate do. */
export const SKILLS = {
  /** Vanguard: damage taken from hits is halved for a while. Held for a telegraphed big hit; with none coming, used once hurt below useBelowPct. */
  guard: { damageTakenFactor: 0.5, durationSec: 3, useBelowPct: 0.6 },
  /** Striker: one hit at this times attack. */
  powerStrike: { multiplier: 2.2 },
  /**
   * Cleric only: heals maxHP × min(maxPct, basePct + perCorePct × Core / your average stat), used once
   * hurt below useBelowPct. A Core stronger than your other stats heals more, at any power level.
   */
  mend: { basePct: 0.06, perCorePct: 0.07, maxPct: 0.25, useBelowPct: 0.7 },
  /** Vanguard ultimate: slams for strikeMultiplier × attack and raises a shield of shieldPct of max HP for a while. */
  bastion: { strikeMultiplier: 3, shieldPct: 0.12, durationSec: 8 },
  /** Striker ultimate: one hit at this times attack. */
  execution: { multiplier: 4 },
  /** Cleric ultimate: heals this share of max HP and stops bleeding for a while. */
  radiance: { healPct: 0.2, bleedFreeSec: 8 },
};

/** The Mythics' unique effects (section 10). */
export const MYTHIC_EFFECTS = {
  "unbroken-crown": { label: "Last Stand: once a fight, survive a killing blow at 1 HP" },
  "unbroken-heart": { label: "Reflects 15% of damage taken" },
  "unbroken-hands": { label: "Every 4th attack is a critical hit" },
  "unbroken-pillars": { label: "Regenerates 3% of max HP every 2 s while under half HP" },
  "unbroken-path": { label: "The enemy enrages 5 s later" },
  "executioners-ring": { label: "Hits on an enemy under 30% HP are always crits" },
  "bloodletter-gauntlets": { label: "Crits heal you for 30% of their damage" },
  "bulwark-plate": { label: "While Guard is up, reflect 50% of each hit" },
  "oathkeeper-belt": { label: "Bastion's shield is 25% bigger" },
  "saints-locket": { label: "Mend also stops bleeding for 4 s" },
  "dawn-censer": { label: "Healing past full HP becomes a shield, up to 15% of max HP" },
  kingsbane: { label: "Crits charge your ultimate twice as fast" },
  "first-light": { label: "Heals are 50% stronger while you are under 30% HP" },
  "unyielding-wall": { label: "Hits taken charge your ultimate twice as fast" },
} as const;
export type MythicEffect = keyof typeof MYTHIC_EFFECTS;

export const COMBAT = {
  /** The fight is simulated in steps of this many milliseconds. */
  tickMs: 100,
  /** At this many seconds the enemy enrages and the fight is lost. */
  enrageSec: 45,
  /** HP = HP points × this. ATK and DEF are their points as they are. */
  hpPerPoint: 8,
  /**
   * A hit lands for attack × K / (K + defense), where K = defenseShare × the defender's own battle
   * power: defense counts relative to how strong its owner is, so a fight plays the same at any power
   * level and every class weight stays linear.
   */
  defenseShare: 0.29,
  /** Every hit varies by up to this share either way, so fights near even can go both ways. */
  damageSpread: 0.15,
  /**
   * Each side's form on the day: one roll per fight multiplies its damage by up to this share either
   * way, so fights near even power can go both ways instead of the stronger side always winning.
   */
  formSpread: 0.12,
  baseCrit: 0.08,
  critMultiplier: 1.6,
  /** The ultimate fires when energy reaches `full`. Taking hits charges it faster, so tanks get theirs too. */
  energy: { perHitLanded: 5, perHitTaken: 8, full: 100 },
  /** How each stat's points split into HP / ATK / DEF, before class weights. Each row adds up to 1. */
  statAttributes: {
    chest: { hp: 0, atk: 0.6, def: 0.4 },
    back: { hp: 0.5, atk: 0.2, def: 0.3 },
    shoulders: { hp: 0.2, atk: 0.5, def: 0.3 },
    arms: { hp: 0.2, atk: 0.8, def: 0 },
    legs: { hp: 0.6, atk: 0.2, def: 0.2 },
    core: { hp: 0.5, atk: 0, def: 0.5 },
  } as Record<Stat, { hp: number; atk: number; def: number }>,
  /**
   * Boss minimums are shares of the stat a typically geared hero at the boss's power has
   * (`typicalStats`, from PACING). Being under one is allowed only with this much more power than the boss.
   */
  minimumMargin: 0.2,
  /** A necklace's healing works at this strength for anyone who isn't a Cleric. */
  necklaceNonClericFactor: 0.25,
  /** A necklace heals its healing share of max HP this often. */
  necklaceEverySec: 5,
  /**
   * Duplicate accessory effects (and set effects) add up, to these caps. Values and caps are half
   * the first draft's: fights are steep around even power, so a full endgame loadout's effects are
   * worth only about 7-10% power (npm run combat-table, the "+" rows).
   */
  effectCaps: {
    crit: 0.125,
    healing: 0.1,
    damageReduction: 0.1,
    haste: 0.125,
    ultCharge: 0.2,
    lifesteal: 0.06,
    critDamage: 0.3,
    finisher: 0.25,
    guardDuration: 0.375,
    bastionShield: 0.3,
    thorns: 0.075,
    healPower: 0.3,
    bleedResist: 0.225,
    salvageYield: 0.5,
    rerollDiscount: 0.5,
  } as Record<AccessoryEffect, number>,
  /** Finisher and Executioner's Ring work on an enemy under this share of its HP. */
  finisherBelowPct: 0.3,
  mythic: {
    lastStandHp: 1,
    heartReflect: 0.15,
    handsEvery: 4,
    pillarsBelowPct: 0.5,
    pillarsPct: 0.03,
    pillarsEverySec: 2,
    pathEnrageSec: 5,
    executionerBelowPct: 0.3,
    bloodletterHealPct: 0.3,
    bulwarkReflect: 0.5,
    oathkeeperShieldFactor: 1.25,
    saintsBleedFreeSec: 4,
    censerShieldMaxPct: 0.15,
    kingsbaneCritCharge: 2,
    firstLightBelowPct: 0.3,
    firstLightHeal: 1.5,
    wallTakenCharge: 2,
  },
  /**
   * An enemy's numbers from its recommended battle power P, before the boss's own multipliers:
   * HP = P × hpPerPower, ATK = P × atkPerPower, DEF = P × defPerPower.
   */
  foe: { hpPerPower: 6.3, atkPerPower: 0.48, defPerPower: 0.33, attackEverySec: 1.5 },
};

/** Weekly boss (section 10): one fight a day, tier locked at week start. */
export const WEEKLY_BOSS = {
  /** Level needed for tiers 1 to 5. */
  tierLevels: [1, 35, 55, 70, 100],
  /** Recommended battle power of tiers 1 to 5. */
  tierPower: [60, 250, 350, 475, 625],
  /** You get the highest tier your level allows whose recommended power you reach this share of. */
  tierPowerShare: 0.9,
  /** The daily fight resets at this hour in the user's time zone. */
  resetHour: 4,
  /** The week's first win pays these, by tier; later wins pay refightShare of them. */
  coins: [50, 75, 100, 125, 150],
  scrap: [10, 20, 30, 45, 60],
  refightShare: 0.5,
};

/**
 * A drop's item level and kind (GAME_DESIGN.md 13.5, *draft*). Its level is the lower of your level and
 * what its source can give, less 0 to `levelsBelow`. Set pieces and weapons come from the band of that
 * level; loose armor and accessories fit any level. Rarity is rolled separately (the drop tables).
 */
export const LOOT = {
  levelsBelow: 2,
  /** The highest item level each source gives. */
  sourceLevel: {
    /** Campaign stage s: about the level the pacing player reaches it (the Campaign ends near 50). */
    campaignPerStage: 0.85,
    /** Endless tower floor f: its opening level plus f. */
    endlessBase: 25,
    /** Weekly tiers 1 to 5: up to the level before the next tier opens. */
    weeklyTier: [34, 54, 69, 99, 100],
    /** Boss Tower floor f: its opening level plus 1.5 × f. */
    bossTowerBase: 55,
    bossTowerPerFloor: 1.5,
  },
  /** What a drop is, by relative weight. */
  kindWeights: { set: 40, loose: 20, accessory: 30, weapon: 10 },
};

/** Drops from boss wins (weekly boss and Boss Tower first clears). */
export const BOSS_DROPS = {
  /** By weekly tier 1 to 5: the chance of a gear drop, and its rarity when it drops. */
  tiers: [
    { chance: 0.01, weights: { rare: 100 } },
    { chance: 0.015, weights: { rare: 80, epic: 20 } },
    { chance: 0.02, weights: { rare: 50, epic: 45, legendary: 5 } },
    { chance: 0.025, weights: { epic: 60, legendary: 38, mythic: 2 } },
    { chance: 0.03, weights: { epic: 40, legendary: 55, mythic: 5 } },
  ] as { chance: number; weights: Partial<Record<Rarity, number>> }[],
  /** A Mythic Core drops with this chance on a weekly win at tier fromTier or higher. */
  mythicCore: { fromTier: 4, chance: 0.02 },
  /**
   * Guarantees, counted in wins that could have dropped that rarity: a Legendary after this many
   * without one, a Mythic (with a Mythic Core) after this many without one.
   */
  pity: { legendary: 42, mythic: 210 },
};

/** The endless tower: generic floors, only the next one can be fought. */
export const ENDLESS_TOWER = {
  minLevel: 25,
  basePower: 120,
  growth: 1.05,
  lossCooldownHours: 4,
  autoClimbMax: 5,
  /** Coins for a floor: base + one per two floors, at most max; every 10th floor pays tenthFloorMultiplier times. */
  coins: { base: 5, perTwoFloors: 1, max: 30, tenthFloorMultiplier: 3 },
  scrap: { base: 2, perTenFloors: 1 },
  gear: { chance: 0.08, weights: { common: 50, uncommon: 35, rare: 15 } as Partial<Record<Rarity, number>> },
};

/** The Boss Tower: a named boss per floor; first clears pay well, reclears pay a little gold. */
export const BOSS_TOWER = {
  minLevel: 55,
  floors: 30,
  basePower: 300,
  growth: 1.047,
  cooldownHours: 4,
  /** Floors per drop tier: floors 1-6 drop like weekly tier 1, 7-12 like tier 2, and so on. */
  floorsPerTier: 6,
  coins: { base: 60, perFloor: 6 },
  scrap: { base: 10, perFloor: 2 },
  /** A first clear's gear chance; the rarity split is the weekly tier's. */
  gearChance: 0.15,
  /** Every coreEvery-th floor's first clear has this chance of a Mythic Core. */
  coreEvery: 10,
  coreChance: 0.5,
  /** A reclear pays this share of the first clear's coins, and nothing else. */
  reclearCoinShare: 0.1,
};

/** The Campaign: chapters of fixed stages, only the next one can be fought, no cooldown. */
export const CAMPAIGN = {
  chapters: 5,
  stagesPerChapter: 12,
  basePower: 100,
  growth: 1.022,
  coins: { base: 20, perStage: 1 },
  scrap: { base: 3, perSixStages: 1 },
  /** Never Legendary or Mythic; Epic very rare, because there are many stages. */
  gear: { chance: 0.1, weights: { common: 60, uncommon: 30, rare: 9.5, epic: 0.5 } as Partial<Record<Rarity, number>> },
};

// ---- Party raids (GAME_DESIGN.md 13.10 and 13.29, Phase 6) ----

/**
 * Raids: 2 to 4 players against one boss. Every number here is a *draft*, to be tuned with real
 * fights (13.11) before raids open.
 */
export const RAID = {
  minParty: 2,
  maxParty: 4,
  /**
   * The boss's health for a party of 1 to 4, as a multiple of the same boss alone (13.48). Tuned so a
   * balanced party of any size at the recommended power wins about 3 times in 4: a straight +115% per
   * member (13.29) left trios at about 40% and fours at about 85%, because a healer adds little damage.
   */
  hpBySize: [1, 2.0, 3.05, 4.8],
  /** At the party size a raid boss is best with, its health is this share of the table above: about 15 points more wins (13.48). */
  bestWithHp: 0.92,
  /**
   * The boss attacks this much faster for each member past the first, since only one of them is hit
   * at a time. First sweep (2026-11-16, equal power, plain boss): a tank + damage + healer trio wins
   * about 9 in 10, three Strikers about 6 in 10, and a party at 90% power about 1 in 3 or less.
   */
  attackRatePerExtraMember: 0.7,
  /** A cleaving big hit lands on everyone but its target at this share. */
  cleaveShare: 0.6,
  /** Radiance heals the Cleric in full and everyone else standing at this share. */
  groupHealShare: 0.5,

  /** Raid bosses hit this much harder than the same boss type does solo: a party has a tank and a healer to lean on. */
  bossAtk: 1.2,

  // ---- Raid rules (13.30) ----
  /** Every member must be within this many levels of every other (13.10). */
  levelBand: 25,
  /** Level needed for raid tiers 1 to 5. */
  tierLevels: [20, 40, 55, 70, 90],
  /** Recommended battle power per member for tiers 1 to 5, near the weekly boss's at those levels. */
  tierPower: [150, 275, 350, 475, 600],
  /** Each member needs this share of the tier's recommended power to enter. */
  tierPowerShare: 0.8,
  /** A member whose battle power is under this share of the party's total gets coins and scrap but no loot roll (4.3). */
  minContributionShare: 0.15,
  /** A win pays every member these, by tier: about three weekly-boss first wins. A loss pays nothing. */
  coins: [150, 225, 300, 375, 450],
  scrap: [30, 60, 90, 135, 180],
  /** Each member with enough contribution rolls for gear at this chance; its rarity uses the weekly boss's split for the same tier. */
  gearChance: 0.25,
  /** The highest item level each tier drops (a drop is also capped by the player's own level). */
  itemLevel: [39, 54, 69, 89, 100],
};
