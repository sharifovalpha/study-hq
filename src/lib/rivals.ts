// ---------------------------------------------------------------------------
// Rivals: five versions of you, each with a different average level, all
// unpredictable from day to day.
//
// The five levels are ~70%, ~90%, 100%, ~110% and ~130% of your free hours,
// but WHICH rival has which level is secret: it is decided by your account's
// secret seed, not by this code. Rivals are just "Rival 1"–"Rival 5" until
// you name them (Settings → Your rivals), and their colours belong to the
// slot, not the level – so nothing on screen gives their level away.
//
// How a rival decides how long to study on a day:
//   hours = free hours × level × weekday taste × mood × (off day / big day)
//
//  - Weekday taste: each rival secretly likes some weekdays more than others.
//  - Mood: carries over from day to day (good and bad streaks), like a real person.
//  - Off days (0 h) and big days (much more than usual) happen now and then.
//  - Everything is scaled so that, over weeks, each rival averages its level.
//
// The same seed always gives the same history, so your laptop and phone
// agree – but without the seed nobody can predict tomorrow, even by reading
// this code.
// ---------------------------------------------------------------------------

import { ratingPoints, SESSION_POINTS_FROM } from "./mastery";
import type { AppData } from "../types";
import { addDays, daysBetween, today, weekdayIndex } from "./dates";
import { hoursOn } from "./stats";
import { creditedHoursOn } from "./integrity";

/** The five rival slots. Their names, photos and (secret) levels are per account. */
export type RivalId = "r1" | "r2" | "r3" | "r4" | "r5";
export type PersonId = RivalId | "you";

export const RIVAL_IDS: RivalId[] = ["r1", "r2", "r3", "r4", "r5"];

/** The five levels (share of your free hours). Which rival gets which is secret. */
const LEVELS = [0.7, 0.9, 1.0, 1.1, 1.3];

/** One colour per slot. Colours say nothing about level. */
const SLOT_COLORS: Record<RivalId, string> = {
  r1: "#f472b6",
  r2: "#34d399",
  r3: "#facc15",
  r4: "#a78bfa",
  r5: "#fb923c"
};

export const YOU_COLOR = "#38bdf8";

/**
 * The secret level of a rival: the levels are shuffled using your seed, so the
 * order differs per account and can't be read from the code.
 */
export function rivalLevel(seed: string, id: RivalId): number {
  const shuffled = [...LEVELS].sort((a, b) => rand(seed, "level", a) - rand(seed, "level", b));
  return shuffled[RIVAL_IDS.indexOf(id)];
}

// --- Mastery and efficiency -------------------------------------------------
//
// Besides hours, the race tracks MASTERY GAINED (topic levels gained) and
// EFFICIENCY (mastery gained per hour). Each rival has a second secret level
// for efficiency, shuffled SEPARATELY from its hours level – so the rival who
// studies most may learn slowly, and no single rival is "the best".

/** Efficiency levels (× the base learning rate). Which rival gets which is secret. */
const EFFICIENCY_LEVELS = [0.75, 0.9, 1.0, 1.15, 1.35];

/**
 * Base learning rate: mastery points gained per hour of study for an
 * "average" version of you. Rough values; can be tuned once real data shows
 * how fast you actually gain mastery.
 * - Before 20 Dec 2026 (old rules: topic level gained): 0.6 per hour.
 * - From then (session points): a Medium session (~1 h of material) rated
 *   about 8–10 earns ~7–10 pts, ~half of that when self-rated → ~5 per hour.
 */
export const BASE_MASTERY_PER_HOUR = 0.6;
export const BASE_SESSION_POINTS_PER_HOUR = 5;

/** The base rate that applies on a date. */
export function baseRateOn(date: string): number {
  return date < SESSION_POINTS_FROM ? BASE_MASTERY_PER_HOUR : BASE_SESSION_POINTS_PER_HOUR;
}

// Shuffles are worked out once per seed and remembered (they're used thousands of times).
const efficiencyCache = new Map<string, number[]>();

/** A rival's secret efficiency (shuffled with a different label than hours). */
export function rivalEfficiency(seed: string, id: RivalId): number {
  let shuffled = efficiencyCache.get(seed);
  if (!shuffled) {
    shuffled = [...EFFICIENCY_LEVELS].sort((a, b) => rand(seed, "efficiency", a) - rand(seed, "efficiency", b));
    efficiencyCache.set(seed, shuffled);
  }
  return shuffled[RIVAL_IDS.indexOf(id)];
}

/**
 * A rival's mastery gained on a day: their hours × base rate × their
 * efficiency × that day's luck (some sessions click, some don't).
 */
export function rivalMasteryFor(seed: string, id: RivalId, date: string, hours: number): number {
  if (hours <= 0) return 0;
  // Bell-curve luck around 1 (same method as the mood in rivalHistory).
  const u = Math.max(1e-9, rand(seed, id, "learn", date));
  const v = rand(seed, id, "learn2", date);
  const normal = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  const luck = Math.exp(0.35 * normal - 0.35 ** 2 / 2);
  return hours * baseRateOn(date) * rivalEfficiency(seed, id) * luck;
}

/**
 * Your mastery gained per day, from your ratings.
 * From 20 Dec 2026 every session earns its own points (see ratingPoints in
 * mastery.ts): levelPoints(rating) × size of material covered. Older ratings
 * keep their old points: the change from the topic's previous level (drops =
 * minus). Ratings set by a test count fully; self-ratings (and older ratings
 * without a source) count half, because they're easy to inflate.
 */
export function yourMasteryGains(data: AppData): Map<string, number> {
  const gains = new Map<string, number>();
  for (const topic of data.topics) {
    // Oldest first; entries on the same day keep the order they were added.
    const entries = topic.masteryLog.map((e, i) => ({ ...e, i })).sort((a, b) => a.date.localeCompare(b.date) || a.i - b.i);
    let previous = 0;
    for (const e of entries) {
      const weight = e.source === "test" ? 1 : 0.5;
      const points = ratingPoints(e.value, previous, e.date, e.size) * weight;
      gains.set(e.date, (gains.get(e.date) ?? 0) + points);
      previous = e.value;
    }
  }
  return gains;
}

/**
 * The name to show in the race: a rival's chosen name (or "Rival 1"…"Rival 5").
 * For you: your race name, else your player card name, else "You".
 * (Your player card itself always uses the player card name.)
 */
export function personName(data: AppData, id: PersonId): string {
  if (id === "you") return yourRaceName(data) ?? "You";
  return data.settings.rivalNames?.[id]?.trim() || `Rival ${RIVAL_IDS.indexOf(id) + 1}`;
}

/** Your race name, falling back to the player card name. null if neither is set. */
export function yourRaceName(data: AppData): string | null {
  const race = data.settings.raceName?.trim();
  if (race) return race;
  const card = data.settings.playerName?.trim();
  return card && card !== "Me" ? card : null;
}

export function personColor(id: PersonId): string {
  return id === "you" ? YOU_COLOR : SLOT_COLORS[id];
}

// --- Seeded randomness -------------------------------------------------------

/** A repeatable random number in [0, 1) for a list of labels (same labels → same number). */
export function rand(...parts: (string | number)[]): number {
  // 1. Turn the labels into one 32-bit number (FNV-1a hash).
  let h = 2166136261;
  const text = parts.join("|");
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // 2. Mix the bits well (one round of the "mulberry32" generator).
  let t = (h + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A repeatable "bell curve" random number (mean 0, spread 1). */
function randNormal(...parts: (string | number)[]): number {
  const u = Math.max(1e-9, rand(...parts, "u"));
  const v = rand(...parts, "v");
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// --- Each rival's hidden personality (fixed by the seed) ---------------------

interface Traits {
  weekday: number[]; // 7 multipliers, averaging 1
  persistence: number; // how much yesterday's mood carries over (0–1)
  volatility: number; // how big mood swings are
  offChance: number; // chance of a full day off
  bigChance: number; // chance of a big day
  bigSize: number; // how big a big day is (×)
  startHour: number; // when they usually start studying
  endHour: number; // when they usually finish
}

function traits(seed: string, id: RivalId): Traits {
  const r = (label: string) => rand(seed, id, label);
  const raw = Array.from({ length: 7 }, (_, d) => 0.75 + 0.5 * rand(seed, id, "weekday", d));
  const mean = raw.reduce((a, b) => a + b, 0) / 7;
  return {
    weekday: raw.map((x) => x / mean),
    persistence: 0.55 + 0.35 * r("persistence"),
    volatility: 0.2 + 0.2 * r("volatility"),
    offChance: 0.04 + 0.07 * r("off"),
    bigChance: 0.04 + 0.06 * r("big"),
    bigSize: 1.4 + 0.5 * r("bigSize"),
    startHour: 6.5 + 3.5 * r("start"),
    endHour: 20 + 3 * r("end")
  };
}

// --- Daily hours -------------------------------------------------------------

/** Days of mood "warm-up" before your start date, so day one isn't special. */
const WARM_UP_DAYS = 30;

/**
 * How many hours each rival studies on every day from your start date to `upTo`.
 * Returns, for each rival, a map from date → hours (whole days).
 */
export function rivalHistory(data: AppData, upTo: string): Record<RivalId, Map<string, number>> {
  const seed = data.settings.rivalSeed ?? "no-seed";
  const start = data.settings.startDate;
  const result = {} as Record<RivalId, Map<string, number>>;

  for (const id of RIVAL_IDS) {
    const level = rivalLevel(seed, id);
    const t = traits(seed, id);
    const hours = new Map<string, number>();
    // Scale so off days and big days don't change the long-run average.
    const correction = 1 / ((1 - t.offChance) * (1 - t.bigChance + t.bigChance * t.bigSize));
    let mood = 0;
    const totalDays = daysBetween(start, upTo);
    for (let i = -WARM_UP_DAYS; i <= totalDays; i++) {
      const date = addDays(start, i);
      // Mood: part of yesterday's mood + a fresh random push (an "AR(1)" process).
      const push = randNormal(seed, id, "mood", date);
      mood = t.persistence * mood + Math.sqrt(1 - t.persistence ** 2) * t.volatility * push;
      if (i < 0) continue; // warm-up days are not shown

      const free = data.settings.availability[weekdayIndex(date)];
      let h: number;
      if (free <= 0) {
        // Rest day: usually nothing, sometimes a short session (real people do that).
        h = rand(seed, id, "rest", date) < 0.15 ? (0.5 + rand(seed, id, "restLen", date)) * level : 0;
      } else if (rand(seed, id, "off", date) < t.offChance) {
        h = 0; // off day: ill, tired, life happened
      } else {
        const big = rand(seed, id, "big", date) < t.bigChance ? t.bigSize : 1;
        // exp(mood − volatility²/2) averages 1, so mood shifts days without shifting the average.
        const moodFactor = Math.exp(mood - (t.volatility ** 2) / 2);
        h = free * level * t.weekday[weekdayIndex(date)] * moodFactor * big * correction;
        h = Math.min(h, free * 2.2, 16); // nobody studies 20 hours
      }
      hours.set(date, Math.round(h * 10) / 10);
    }
    result[id] = hours;
  }
  return result;
}

/**
 * How far through their study day a rival is at this moment (0 → 1).
 * Each rival has its own usual start and end time, so some are early birds.
 */
export function dayProgress(data: AppData, id: RivalId, now: Date = new Date()): number {
  const t = traits(data.settings.rivalSeed ?? "no-seed", id);
  const hour = now.getHours() + now.getMinutes() / 60;
  return Math.max(0, Math.min(1, (hour - t.startHour) / (t.endHour - t.startHour)));
}

// --- The race table ------------------------------------------------------------

export interface RaceTable {
  /** The dates in the window, oldest first, ending today. */
  dates: string[];
  /** Hours per person per date (same order as `dates`). Today = so far. */
  daily: Record<PersonId, number[]>;
  /** Running hour totals per person (same order as `dates`). */
  cumulative: Record<PersonId, number[]>;
  /** Mastery points gained per person per date. */
  masteryDaily: Record<PersonId, number[]>;
  /** Running mastery totals per person. */
  masteryCumulative: Record<PersonId, number[]>;
  /** Running efficiency (mastery ÷ hours so far in the window); null before any study. */
  efficiency: Record<PersonId, (number | null)[]>;
}

export const PEOPLE: PersonId[] = ["you", ...RIVAL_IDS];

/**
 * Everyone's hours over the last `days` days (never before your start date).
 * Today's rival hours are "so far": they build up through the day.
 */
export function raceTable(data: AppData, days: number, now: Date = new Date()): RaceTable {
  const todayStr = today();
  const first = [addDays(todayStr, -(days - 1)), data.settings.startDate].sort()[1];
  const dates: string[] = [];
  for (let d = first; d <= todayStr; d = addDays(d, 1)) dates.push(d);

  const history = rivalHistory(data, todayStr);
  const daily = {} as Record<PersonId, number[]>;
  // Your race hours: timer-measured fully, typed-in at 75% (see lib/integrity.ts).
  daily.you = dates.map((d) => Math.round(creditedHoursOn(data, d) * 10) / 10);
  // Efficiency uses your REAL hours, so skipping the timer never makes you look more efficient.
  const realDailyYou = dates.map((d) => hoursOn(data, d));
  for (const id of RIVAL_IDS) {
    daily[id] = dates.map((d) => {
      const full = history[id].get(d) ?? 0;
      return d === todayStr ? Math.round(full * dayProgress(data, id, now) * 10) / 10 : full;
    });
  }
  // Mastery gained: yours from your ratings, rivals' simulated from their hours.
  const seed = data.settings.rivalSeed ?? "no-seed";
  const yourGains = yourMasteryGains(data);
  const masteryDaily = {} as Record<PersonId, number[]>;
  masteryDaily.you = dates.map((d) => Math.round((yourGains.get(d) ?? 0) * 10) / 10);
  for (const id of RIVAL_IDS) {
    masteryDaily[id] = dates.map((d, i) => Math.round(rivalMasteryFor(seed, id, d, daily[id][i]) * 10) / 10);
  }

  const cumulative = {} as Record<PersonId, number[]>;
  const masteryCumulative = {} as Record<PersonId, number[]>;
  const efficiency = {} as Record<PersonId, (number | null)[]>;
  for (const p of PEOPLE) {
    let hours = 0;
    let mastery = 0;
    cumulative[p] = daily[p].map((h) => Math.round((hours += h) * 10) / 10);
    masteryCumulative[p] = masteryDaily[p].map((m) => Math.round((mastery += m) * 10) / 10);
    let real = 0;
    const effHours = p === "you" ? realDailyYou.map((h) => (real += h)) : cumulative[p];
    efficiency[p] = effHours.map((h, i) => (h > 0 ? Math.round((masteryCumulative[p][i] / h) * 100) / 100 : null));
  }
  return { dates, daily, cumulative, masteryDaily, masteryCumulative, efficiency };
}

export interface PersonStats {
  id: PersonId;
  total: number;
  /** Mastery points gained in the window. */
  mastery: number;
  /** Mastery per hour in the window (null with no hours). */
  efficiency: number | null;
  /** Average per day over the window (today counts as so far). */
  average: number;
  best: number;
  /** Days with free hours planned but 0 h studied (finished days only). */
  daysOff: number;
}

export function personStats(data: AppData, table: RaceTable): PersonStats[] {
  const todayStr = today();
  return PEOPLE.map((id) => {
    const hours = table.daily[id];
    const total = table.cumulative[id][table.cumulative[id].length - 1] ?? 0;
    const daysOff = table.dates.filter(
      (d, i) => d !== todayStr && data.settings.availability[weekdayIndex(d)] > 0 && hours[i] === 0
    ).length;
    const mastery = table.masteryCumulative[id][table.masteryCumulative[id].length - 1] ?? 0;
    return {
      id, total, mastery, efficiency: table.efficiency[id][table.efficiency[id].length - 1] ?? null,
      average: hours.length ? total / hours.length : 0, best: Math.max(0, ...hours), daysOff
    };
  }).sort((a, b) => b.total - a.total);
}

/** Head-to-head: on how many finished days in the window you studied more than this rival. */
export function headToHead(table: RaceTable, id: RivalId): { wins: number; losses: number; days: number } {
  const todayStr = today();
  let wins = 0;
  let losses = 0;
  let days = 0;
  table.dates.forEach((d, i) => {
    if (d === todayStr) return; // today isn't over yet
    days++;
    if (table.daily.you[i] > table.daily[id][i]) wins++;
    else if (table.daily.you[i] < table.daily[id][i]) losses++;
  });
  return { wins, losses, days };
}

/** Whether rivals are switched on (older accounts without the setting: on). */
export function rivalsOn(data: AppData): boolean {
  return data.settings.rivalsOn !== false;
}
