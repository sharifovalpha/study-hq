// ---------------------------------------------------------------------------
// Rivals: simulated versions of you.
//
// Every version has a "skill" level (0–100) that changes once per day:
//
//   skill += GAIN × effort × (1 − skill/CEILING) learning; slows down as you improve
//   skill −= FORGET × skill                      forgetting; happens every day
//
// "effort" is how much of that day's available study time was used
// (1 = all of it, 0 = nothing, capped at 1.5 for extra-hard days).
// The rivals differ only in how they choose their effort each day.
// Your own effort comes from the study sessions you log.
// ---------------------------------------------------------------------------

import type { AppData } from "../types";
import { addDays, daysBetween, today, weekdayIndex } from "./dates";

// Tuned so that after a year: Perfect ≈ 70, 1% Better ≈ 87, Inconsistent ≈ 45,
// Quitter ≈ 10, Zero ≈ 3. Consistency clearly matters, but nobody hits 100.
export const GAIN = 0.7;
export const FORGET = 0.006;
export const CEILING = 180;
export const START_SKILL = 30;
export const MAX_EFFORT = 1.5;

export type RivalId = "you" | "trend" | "perfect" | "better" | "inconsistent" | "quitter" | "zero";

export interface RivalInfo {
  id: RivalId;
  name: string;
  color: string;
  description: string;
}

export const RIVALS: RivalInfo[] = [
  { id: "you", name: "You", color: "#f8fafc", description: "Your real logged study." },
  { id: "trend", name: "Trend You", color: "#38bdf8", description: "Where your last 30 days lead if nothing changes." },
  { id: "perfect", name: "Perfect You", color: "#facc15", description: "Uses every available hour, every single day." },
  { id: "better", name: "1% Better You", color: "#34d399", description: "Starts at half effort and improves 1% per day." },
  { id: "inconsistent", name: "Inconsistent You", color: "#f472b6", description: "Unpredictable: some days great, some days nothing." },
  { id: "quitter", name: "Quitter You", color: "#fb923c", description: "Strong first two weeks, then fades away." },
  { id: "zero", name: "Zero You", color: "#94a3b8", description: "Never studies. Only forgets." }
];

/** One day of the simulation: new skill after a day with the given effort. */
export function step(skill: number, effort: number): number {
  const e = Math.max(0, Math.min(MAX_EFFORT, effort));
  const learned = GAIN * e * (1 - skill / CEILING);
  const forgotten = FORGET * skill;
  return Math.max(0, Math.min(100, skill + learned - forgotten));
}

/**
 * A repeatable "random" number between 0 and 1 for a given text.
 * Inconsistent You uses this so its history does not change every time you
 * open the app, but still looks unpredictable.
 */
export function seededRandom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

/** Effort a rival puts in on day number `day` (0 = your start date). */
export function rivalEffort(id: Exclude<RivalId, "you" | "trend">, day: number, date: string): number {
  switch (id) {
    case "perfect":
      return 1;
    case "better":
      return Math.min(MAX_EFFORT, 0.5 * Math.pow(1.01, day));
    case "inconsistent": {
      const r = seededRandom("skip" + date);
      if (r < 0.45) return 0; // skips almost half the days
      return 0.4 + 1.0 * seededRandom("effort" + date);
    }
    case "quitter":
      return day < 14 ? 1 : Math.max(0.05, Math.exp(-(day - 14) / 10));
    case "zero":
      return 0;
  }
}

/** Hours you planned (available) and hours you actually studied for each date. */
function dayHours(data: AppData) {
  const studied = new Map<string, number>();
  for (const s of data.sessions) studied.set(s.date, (studied.get(s.date) ?? 0) + s.minutes / 60);
  const planned = (date: string) => data.settings.availability[weekdayIndex(date)];
  return { studied: (d: string) => studied.get(d) ?? 0, planned };
}

/**
 * Your effort on a date. Days with 0 planned hours are rest days: any study
 * counts as a bonus (as if 2 hours were planned), no study is not punished.
 */
export function yourEffort(data: AppData, date: string): number | null {
  const { studied, planned } = dayHours(data);
  const p = planned(date);
  const h = studied(date);
  if (p <= 0) return h > 0 ? Math.min(MAX_EFFORT, h / 2) : null;
  return Math.min(MAX_EFFORT, h / p);
}

export interface RaceRow {
  date: string;
  /** Present only for past days (and today). */
  you?: number;
  trend?: number;
  perfect: number;
  better: number;
  inconsistent: number;
  quitter: number;
  zero: number;
}

export interface Race {
  rows: RaceRow[];
  todayIndex: number;
  /** Your average effort over the last 30 days (0–1.5). */
  recentEffort: number;
  /** How many days that average is based on (Trend You needs a few to be meaningful). */
  recentDays: number;
}

/**
 * Simulates everyone from your start date until `horizonDays` after today.
 * Rest days (0 planned hours) are skipped for rivals too, so it is fair.
 */
export function simulateRace(data: AppData, horizonDays = 90, now: string = today()): Race {
  const start = data.settings.startDate;
  const totalDays = Math.max(0, daysBetween(start, now)) + horizonDays;
  const todayIndex = Math.max(0, daysBetween(start, now));
  const planned = (d: string) => data.settings.availability[weekdayIndex(d)];

  // Your recent average effort (only counting planned days) drives Trend You.
  const recent: number[] = [];
  for (let i = 0; i < 30; i++) {
    const d = addDays(now, -i);
    if (d < start) break;
    // Today is not over yet: only count it if you already studied.
    const e = yourEffort(data, d);
    if (e === null) continue;
    if (d === now && e === 0) continue;
    recent.push(e);
  }
  const recentEffort = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;

  const skill: Record<RivalId, number> = {
    you: START_SKILL, trend: START_SKILL, perfect: START_SKILL, better: START_SKILL,
    inconsistent: START_SKILL, quitter: START_SKILL, zero: START_SKILL
  };

  const rows: RaceRow[] = [];
  for (let day = 0; day <= totalDays; day++) {
    const date = addDays(start, day);
    const rest = planned(date) <= 0;

    for (const id of ["perfect", "better", "inconsistent", "quitter", "zero"] as const) {
      skill[id] = rest ? step(skill[id], 0) : step(skill[id], rivalEffort(id, day, date));
    }

    const row: RaceRow = {
      date,
      perfect: skill.perfect, better: skill.better, inconsistent: skill.inconsistent,
      quitter: skill.quitter, zero: skill.zero
    };

    if (day <= todayIndex) {
      const e = yourEffort(data, date);
      // An unfinished today with no study yet does not count against you.
      const isUnstartedToday = date === now && (e === null || e === 0);
      if (!isUnstartedToday) skill.you = step(skill.you, e ?? 0);
      row.you = skill.you;
      if (day === todayIndex) {
        skill.trend = skill.you;
        row.trend = skill.you;
      }
    } else {
      skill.trend = step(skill.trend, rest ? 0 : recentEffort);
      row.trend = skill.trend;
    }
    rows.push(row);
  }

  return { rows, todayIndex, recentEffort, recentDays: recent.length };
}

/** What each rival "did" on a date, for the daily feed. */
export function rivalActivity(data: AppData, date: string): { id: RivalId; hours: number }[] {
  const day = daysBetween(data.settings.startDate, date);
  const p = data.settings.availability[weekdayIndex(date)];
  return (["perfect", "better", "inconsistent", "quitter", "zero"] as const).map((id) => ({
    id,
    hours: p <= 0 ? 0 : Math.round(rivalEffort(id, Math.max(0, day), date) * p * 10) / 10
  }));
}
