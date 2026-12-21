// ---------------------------------------------------------------------------
// "What to do now" and today's plan – worked out instantly by a formula
// (no AI). Shown at the top of Home.
//
// 1. Every active subject gets a NEED score from four factors, each with a
//    plain-English reason so you can see why:
//      - Deadlines in the next 14 days: hours of work per day left
//      - Weekly target: hours still missing this week ÷ days left, × track weight
//      - Weak & stale topics: low mastery + days since you last studied it
//      - Goals behind pace: how far behind they are
// 2. Your own picks ("I want to study X today") always come first; skipped
//    subjects are left out. YOU decide, the formula only suggests.
// 3. The rest of today's time is filled with 50-minute blocks, highest need
//    first. After each block that subject's need is halved, so subjects rotate.
// The plan is recalculated from your data every time, so after you log a
// session the next suggestion updates by itself.
// ---------------------------------------------------------------------------

import type { AppData, DayPlanChoices, Subject } from "../types";
import { daysBetween, startOfWeek, today, weekdayIndex } from "./dates";
import { activeSubjects } from "./subjects";
import { goalProgress } from "./stats";
import { latestMastery } from "./sessions";

export const BLOCK_MINUTES = 50;
export const BREAK_MINUTES = 10;
/** Don't plan a leftover block shorter than this. */
const MIN_BLOCK = 20;
const DEADLINE_WINDOW_DAYS = 14;
const STALE_FULL_DAYS = 21; // after 3 weeks without studying a topic, it counts as fully "stale"

export interface SubjectNeed {
  subjectId: string;
  score: number;
  reasons: string[];
  /** The topic to work on (weakest/stalest one), if any. */
  topicId?: string;
}

export interface PlanBlock {
  subjectId: string;
  topicId?: string;
  minutes: number;
  reasons: string[];
  /** "pick" = you chose it; "auto" = suggested by the formula. */
  kind: "pick" | "auto";
}

export interface DayPlan {
  /** Study time for today (your override, else Plan's free hours), in minutes. */
  freeMinutes: number;
  overridden: boolean;
  studiedMinutes: number;
  leftMinutes: number;
  blocks: PlanBlock[];
  /** Every subject's need, highest first (for "what to do next" when time is up). */
  needs: SubjectNeed[];
}

/** Today's choices, or empty ones if they're from another day. */
export function choicesFor(data: AppData, date: string = today()): DayPlanChoices {
  const c = data.dayPlan;
  return c && c.date === date ? c : { date, picks: [], skips: [] };
}

const minutesOn = (data: AppData, date: string, subjectId?: string) =>
  data.sessions.filter((s) => s.date === date && (!subjectId || s.subjectId === subjectId)).reduce((n, s) => n + s.minutes, 0);

const round1 = (n: number) => Math.round(n * 10) / 10;

/** How much each active subject needs attention today, highest first. */
export function subjectNeeds(data: AppData, date: string = today()): SubjectNeed[] {
  const subjects = activeSubjects(data, date);
  const maxWeight = Math.max(1, ...data.tracks.map((t) => t.weight));
  return subjects
    .map((s) => need(data, s, date, maxWeight))
    .sort((a, b) => b.score - a.score);
}

function need(data: AppData, subject: Subject, date: string, maxWeight: number): SubjectNeed {
  const reasons: string[] = [];
  let score = 0;
  const weight = data.tracks.find((t) => t.id === subject.trackId)?.weight ?? 1;
  const weightFactor = Math.max(0.2, weight / maxWeight);

  // 1. Deadlines in the next 14 days (overdue ones count as due today).
  for (const d of data.deadlines) {
    if (d.doneAt || d.subjectId !== subject.id) continue;
    const daysLeft = daysBetween(date, d.dueDate);
    if (daysLeft > DEADLINE_WINDOW_DAYS) continue;
    const perDay = d.estimatedHours / (Math.max(0, daysLeft) + 1); // hours of work per day left
    score += Math.min(10, perDay * 4);
    const when = daysLeft < 0 ? `${-daysLeft}d overdue` : daysLeft === 0 ? "due today" : daysLeft === 1 ? "due tomorrow" : `due in ${daysLeft} days`;
    reasons.push(`"${d.title}" ${when} (~${d.estimatedHours} h)`);
  }

  // 2. Weekly target: hours still missing this week, spread over the days left (today included).
  if (subject.weeklyTargetHours > 0) {
    const weekStart = startOfWeek(date);
    const done = data.sessions
      .filter((s) => s.subjectId === subject.id && s.date >= weekStart && s.date <= date)
      .reduce((n, s) => n + s.minutes, 0) / 60;
    const missing = subject.weeklyTargetHours - done;
    if (missing > 0) {
      const daysLeft = 7 - weekdayIndex(date);
      score += Math.min(6, (missing / daysLeft) * 3) * weightFactor;
      reasons.push(`${round1(done)} of ${subject.weeklyTargetHours} h this week`);
    }
  }

  // 3. Weak & stale topics (only topics you've rated – new ones aren't "revision").
  let best: { id: string; need: number; mastery: number; days: number } | undefined;
  for (const t of data.topics) {
    if (t.subjectId !== subject.id || t.archived || t.masteryLog.length === 0) continue;
    const last = data.sessions.filter((s) => s.topicId === t.id && s.date <= date).map((s) => s.date).sort().pop()
      ?? t.masteryLog.map((e) => e.date).sort().pop()!;
    const days = Math.max(0, daysBetween(last, date));
    const mastery = latestMastery(t);
    const topicNeed = 3 * ((10 - mastery) / 10) + 3 * (Math.min(days, STALE_FULL_DAYS) / STALE_FULL_DAYS);
    if (!best || topicNeed > best.need) best = { id: t.id, need: topicNeed, mastery, days };
  }
  if (best && best.need >= 1.5) {
    score += best.need * weightFactor;
    const name = data.topics.find((t) => t.id === best!.id)!.name;
    const when = best.days === 0 ? "studied today" : best.days === 1 ? "last studied yesterday" : `last studied ${best.days} days ago`;
    reasons.push(`${name}: mastery ${best.mastery}, ${when}`);
  }

  // 4. Goals for this subject that are behind pace.
  for (const g of data.goals) {
    if (g.subjectId !== subject.id || g.startDate > date || g.deadline < date) continue;
    const { progress } = goalProgress(data, g, date);
    const total = Math.max(1, daysBetween(g.startDate, g.deadline));
    const expected = Math.min(1, Math.max(0, daysBetween(g.startDate, date)) / total);
    const behind = expected - progress;
    if (progress < 1 && behind > 0.05) {
      score += Math.min(6, behind * 10);
      reasons.push(`Goal "${g.title}" ${Math.round(behind * 100)}% behind pace`);
    }
  }

  // Nothing urgent anywhere? Still rank by track weight, so there's always a suggestion.
  if (score === 0) reasons.push("Nothing urgent: get ahead");
  return { subjectId: subject.id, score: score + weightFactor * 0.01, reasons, topicId: best?.id };
}

/** Today's plan: your picks first, then the formula's suggestions, in 50-min blocks. */
export function planDay(data: AppData, date: string = today()): DayPlan {
  const choices = choicesFor(data, date);
  const planned = choices.minutes ?? Math.round(data.settings.availability[weekdayIndex(date)] * 60);
  const studied = minutesOn(data, date);
  let left = Math.max(0, planned - studied);
  const needs = subjectNeeds(data, date).filter((n) => !choices.skips.includes(n.subjectId));
  const blocks: PlanBlock[] = [];

  const split = (subjectId: string, minutes: number, base: Omit<PlanBlock, "subjectId" | "minutes">) => {
    while (minutes > 0) { // your exact time, in blocks of up to 50 min
      const m = Math.min(BLOCK_MINUTES, minutes);
      blocks.push({ ...base, subjectId, minutes: m });
      minutes -= m;
    }
  };

  // 1. Your picks, minus what you've already studied of that subject today.
  for (const pick of choices.picks) {
    if (!data.subjects.some((s) => s.id === pick.subjectId)) continue;
    const remaining = Math.min(left, pick.minutes - minutesOn(data, date, pick.subjectId));
    if (remaining <= 0) continue;
    const n = needs.find((x) => x.subjectId === pick.subjectId);
    split(pick.subjectId, remaining, { kind: "pick", topicId: n?.topicId, reasons: ["Your choice", ...(n?.reasons ?? [])] });
    left -= remaining;
  }

  // 2. Fill the rest, highest need first; halve a subject's need after each block.
  const scores = new Map(needs.map((n) => [n.subjectId, n.score]));
  while (left >= MIN_BLOCK && needs.length > 0) {
    const top = [...needs].sort((a, b) => scores.get(b.subjectId)! - scores.get(a.subjectId)!)[0];
    const m = Math.min(BLOCK_MINUTES, left);
    blocks.push({ subjectId: top.subjectId, topicId: top.topicId, minutes: m, reasons: top.reasons, kind: "auto" });
    scores.set(top.subjectId, scores.get(top.subjectId)! / 2);
    left -= m;
  }

  return { freeMinutes: planned, overridden: choices.minutes !== undefined, studiedMinutes: studied, leftMinutes: Math.max(0, planned - studied), blocks, needs };
}

/** Change today's choices (creates fresh ones if they're from another day). */
export function updateChoices(draft: AppData, change: (c: DayPlanChoices) => void, date: string = today()): void {
  const c = choicesFor(draft, date);
  const copy: DayPlanChoices = { ...c, picks: [...c.picks], skips: [...c.skips] };
  change(copy);
  draft.dayPlan = copy;
}

