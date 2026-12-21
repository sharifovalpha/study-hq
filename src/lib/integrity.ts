// ---------------------------------------------------------------------------
// Honesty checks. No app can stop someone who is both the player and the
// judge from cheating, so the aim is: make cheating harder, make it VISIBLE,
// and make it not worth it.
//
// 1. Timer-verified hours: minutes measured by the in-app timer count fully.
//    Typed-in minutes count 75% on the player card and in the rivals race.
//    (Efficiency still uses your real hours, so skipping the timer never makes
//    you look more efficient.)
// 2. Common-sense limits: at most 4 h of typed-in time per session, 12 h per
//    session even with the timer, 14 h per day, nothing in the future.
//    Sessions logged more than 2 days after the study day are marked "late".
// 3. Integrity report on the player card: how much was timed, plus warnings.
//
// Sessions logged before these checks existed have no `loggedOn` date: they
// count fully and are left out of the report, so your past never changes.
// ---------------------------------------------------------------------------

import type { AppData, StudySession } from "../types";
import { daysBetween, today, weekdayIndex } from "./dates";

export const UNVERIFIED_CREDIT = 0.75;
export const MAX_TYPED_SESSION_MINUTES = 4 * 60;
export const MAX_SESSION_MINUTES = 12 * 60;
export const MAX_DAY_MINUTES = 14 * 60;
export const LATE_AFTER_DAYS = 2;

/** Minutes of a session that were measured by the timer. */
export function timedMinutes(s: StudySession): number {
  return Math.min(s.minutes, s.timedMinutes ?? 0);
}

/** Minutes that count on the card and in the race: timed fully, typed-in at 75%. */
export function creditedMinutes(s: StudySession): number {
  if (!s.loggedOn) return s.minutes; // logged before these checks existed: unchanged
  const timed = timedMinutes(s);
  return timed + UNVERIFIED_CREDIT * (s.minutes - timed);
}

/** Logged more than 2 days after the day it happened? */
export function isLate(s: StudySession): boolean {
  return !!s.loggedOn && daysBetween(s.date, s.loggedOn) > LATE_AFTER_DAYS;
}

/** Credited hours on a day (for the race). */
export function creditedHoursOn(data: AppData, date: string): number {
  return data.sessions.filter((s) => s.date === date).reduce((n, s) => n + creditedMinutes(s), 0) / 60;
}

/**
 * Checks a new session against the common-sense limits.
 * Returns a message to show, or null if it's fine.
 */
export function checkLimits(data: AppData, input: { date: string; minutes: number; timedMinutes?: number }, now: string = today()): string | null {
  if (input.date > now) return "You can't log a session in the future.";
  const timed = Math.min(input.minutes, input.timedMinutes ?? 0);
  if (input.minutes > MAX_SESSION_MINUTES) return "A single session can be at most 12 hours. Split it into separate sessions.";
  if (input.minutes - timed > MAX_TYPED_SESSION_MINUTES)
    return "Typed-in time is limited to 4 hours per session. Split longer study into separate sessions (with breaks), or use the timer.";
  const day = data.sessions.filter((s) => s.date === input.date).reduce((n, s) => n + s.minutes, 0);
  if (day + input.minutes > MAX_DAY_MINUTES)
    return `That would make ${Math.round(((day + input.minutes) / 60) * 10) / 10} h on that day. The limit is 14 h per day.`;
  return null;
}

export interface IntegrityReport {
  /** Sessions with honesty info in the period (newer ones). */
  sessions: number;
  minutes: number;
  timedMinutes: number;
  /** Share of minutes measured by the timer (0–100), or null with no sessions. */
  timedPercent: number | null;
  late: number;
  /** Size 4–5 sessions ("a whole chapter or more") without a test. */
  bigClaims: number;
  /** Days with far more study than planned: over 8 h and over twice your free hours. */
  unusualDays: string[];
}

/** Honesty report for a period (e.g. a month), shown on the player card. */
export function integrityReport(data: AppData, from: string, to: string): IntegrityReport {
  const sessions = data.sessions.filter((s) => s.loggedOn && s.date >= from && s.date <= to);
  const minutes = sessions.reduce((n, s) => n + s.minutes, 0);
  const timed = sessions.reduce((n, s) => n + timedMinutes(s), 0);
  const ratings = new Map(data.topics.flatMap((t) => t.masteryLog).filter((e) => e.sessionId).map((e) => [e.sessionId!, e]));
  const bigClaims = sessions.filter((s) => {
    const r = ratings.get(s.id);
    return r && (r.size === "huge" || r.size === "unit") && r.source !== "test";
  }).length;
  const byDay = new Map<string, number>();
  for (const s of sessions) byDay.set(s.date, (byDay.get(s.date) ?? 0) + s.minutes);
  const unusualDays = [...byDay]
    .filter(([d, m]) => m > 8 * 60 && m > 2 * data.settings.availability[weekdayIndex(d)] * 60)
    .map(([d]) => d)
    .sort();
  return {
    sessions: sessions.length, minutes, timedMinutes: timed,
    timedPercent: minutes > 0 ? Math.round((timed / minutes) * 100) : null,
    late: sessions.filter(isLate).length, bigClaims, unusualDays
  };
}
