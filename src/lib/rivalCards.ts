// ---------------------------------------------------------------------------
// Player cards for your rivals.
//
// Rivals only really have study HOURS, so:
//   CON (Consistency) is REAL: their hours vs your weekly subject targets,
//       measured exactly like yours.
//   RES, MAS, DDL, GOL are SIMULATED from how hard they worked that month
//       (their hours ÷ your free hours), plus:
//         - a personal strength/weakness per attribute (fixed by the seed), and
//         - month-to-month randomness,
//       so a card doesn't give a rival's exact level away.
// The overall rating then uses the same weights as your own card
// (and the same old/new rules: GOL only from December 2026).
// Only past months and the live current month exist – never the future.
// ---------------------------------------------------------------------------

import type { AppData } from "../types";
import { addDays, monthEnd, monthStart, today, weekdayIndex } from "./dates";
import { PARTS, V2_FROM_MONTH, toRating, weightedAverage, weightsFor, type Part, type Parts } from "./scoring";
import { dayProgress, rand, rivalHistory, type RivalId } from "./rivals";
import { weeklyTargetOn } from "./subjects";

export interface RivalCard {
  overall: number | null;
  parts: Parts;
  totalHours: number;
}

/** A repeatable random number between −1 and 1. */
function spread(...parts: (string | number)[]): number {
  return rand(...parts) * 2 - 1;
}

export function scoreRivalMonth(
  data: AppData,
  id: RivalId,
  month: string,
  now: string = today(),
  clock: Date = new Date()
): RivalCard {
  const seed = data.settings.rivalSeed ?? "";
  const from = monthStart(month);
  const to = monthEnd(month) < now ? monthEnd(month) : now;
  const empty: RivalCard = { overall: null, parts: { results: null, mastery: null, consistency: null, deadlines: null, goals: null }, totalHours: 0 };
  // Rivals only exist from your start date.
  const expectFrom = from > data.settings.startDate ? from : data.settings.startDate;
  if (to < expectFrom) return empty;

  const history = rivalHistory(data, to);
  let hours = 0; // all hours this month (today: so far)
  let finishedHours = 0; // finished days only
  let freeHours = 0; // your free hours on finished days
  for (let d = expectFrom; d <= to; d = addDays(d, 1)) {
    const full = history[id].get(d) ?? 0;
    if (d === now) {
      hours += full * dayProgress(data, id, clock);
    } else {
      hours += full;
      finishedHours += full;
      freeHours += data.settings.availability[weekdayIndex(d)];
    }
  }

  // CON – real, measured exactly like yours: your weekly targets of the
  // subjects in progress on each day (completed subjects stop counting),
  // and today only once it's over.
  let targetHours = 0;
  let anyTarget = false;
  for (let d = expectFrom; d <= to; d = addDays(d, 1)) {
    if (d === now) continue;
    const weekly = weeklyTargetOn(data, d);
    if (weekly > 0) anyTarget = true;
    targetHours += weekly / 7;
  }
  if (weeklyTargetOn(data, to) > 0) anyTarget = true;
  const consistency =
    !anyTarget ? null : targetHours <= 0 ? (hours > 0 ? 100 : null) : Math.min(1, hours / targetHours) * 100;

  // How hard they worked: share of your free hours on finished days (capped).
  const effort = freeHours > 0 ? Math.min(1.4, finishedHours / freeHours) : null;

  const simulated = (part: Part, wobble: number): number | null => {
    if (effort === null) return null;
    const base = 35 + 50 * (effort / 1.4); // effort 0.7 → 60, 1.0 → ~71, 1.3 → ~81
    const strength = 7 * spread(seed, id, "strength", part); // their fixed strong/weak spots
    const noise = wobble * spread(seed, id, "month", part, month); // changes every month
    return Math.max(1, Math.min(99, base + strength + noise));
  };

  const parts: Parts = {
    results: simulated("results", 6),
    mastery: simulated("mastery", 5),
    consistency,
    deadlines: simulated("deadlines", 10),
    goals: month >= V2_FROM_MONTH ? simulated("goals", 10) : null
  };
  const weights = weightsFor(month);
  const overall = toRating(weightedAverage(PARTS.map((p) => ({ value: parts[p], weight: weights[p] }))));
  const shown = Object.fromEntries(PARTS.map((p) => [p, toRating(parts[p])])) as Parts;
  return { overall, parts: shown, totalHours: Math.round(hours * 10) / 10 };
}
