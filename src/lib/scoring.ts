// ---------------------------------------------------------------------------
// Player card scoring.
//
// Every subject gets sub-scores (each 0–100) for a given month:
//   RES  Results      – test %, weighted by session minutes
//   MAS  Mastery      – average topic mastery at month end
//   CON  Consistency  – hours studied vs your weekly target
//   DDL  Deadlines    – share of deadlines finished on time
//   GOL  Goals        – goal progress vs where you should be by now
//
// Two rule sets, so changing the rules never rewrites your past:
//   - before December 2026 ("v1"): the original rules – simple test average,
//     no GOL, weights RES 40 / MAS 20 / CON 25 / DDL 15.
//   - from December 2026 ("v2"): minute-weighted tests, GOL added,
//     weights RES 35 / MAS 20 / CON 20 / DDL 15 / GOL 10.
//
// A sub-score with no data (e.g. no tests that month) is left out and the
// other weights are scaled up, so missing data never counts as a zero.
//
// How OVERALL is made:
//   - v1 months: Topic → Subject → Track → Overall, as weighted averages.
//   - v2 months (from December 2026): Overall comes straight from five marks
//     about ALL your study, each weighted by your track weights (University
//     counts most by default):
//       RES  all your tests that month (longer sessions count more)
//       MAS  average topic level of the subjects you're studying
//       CON  70% pooled: all your hours ÷ all your weekly targets, so extra
//            hours in one subject cover another (max 100%);
//            30% safety net: each subject's own hours vs its own target
//       DDL  all deadlines due that month, finished on time
//       GOL  all goals running that month, on pace
//     Subject and track scores are still shown for insight, but they are not
//     averaged into Overall, so unstarted subjects can't drag it down.
// ---------------------------------------------------------------------------

import { creditedMinutes } from "./integrity";
import type { AppData, Subject, TestResult, Topic } from "../types";
import { monthEnd, monthStart, today } from "./dates";
import { completionDate, expectedDays } from "./subjects";
import { masteryPercent } from "./mastery";
import { masteryOn, testPercent, testWeight, weightedTestAverage } from "./sessions";
import { goalScore } from "./stats";

// Kept here too so older imports (`import { masteryOn } from "./scoring"`) still work.
export { masteryOn };

export type Part = "results" | "mastery" | "consistency" | "deadlines" | "goals";

/** The first month scored with the new (v2) rules. */
export const V2_FROM_MONTH = "2026-12";

const WEIGHTS_V1: Record<Part, number> = { results: 0.4, mastery: 0.2, consistency: 0.25, deadlines: 0.15, goals: 0 };
const WEIGHTS_V2: Record<Part, number> = { results: 0.35, mastery: 0.2, consistency: 0.2, deadlines: 0.15, goals: 0.1 };

/** The weights used for a month ("2026-11" → old rules, "2026-12" onwards → new rules). */
export function weightsFor(month: string): Record<Part, number> {
  return month >= V2_FROM_MONTH ? WEIGHTS_V2 : WEIGHTS_V1;
}

export const PART_LABELS: Record<Part, string> = {
  results: "RES",
  mastery: "MAS",
  consistency: "CON",
  deadlines: "DDL",
  goals: "GOL"
};

export const PARTS: Part[] = ["results", "mastery", "consistency", "deadlines", "goals"];

export type Parts = Record<Part, number | null>;

export interface TopicScore {
  topic: Topic;
  rating: number | null;
}

export interface SubjectScore {
  subject: Subject;
  rating: number | null;
  parts: Parts;
  hours: number;
  /** The hours this subject's weekly target expected this month (0 = no target). */
  targetHours: number;
  topics: TopicScore[];
}

export interface TrackScore {
  trackId: string;
  rating: number | null;
  subjects: SubjectScore[];
}

export interface MonthCard {
  month: string;
  overall: number | null;
  /** Sub-scores averaged across every subject (for the card's attribute row). */
  parts: Parts;
  tracks: TrackScore[];
  totalHours: number;
  /** Which rule set was used for this month. */
  rules: "v1" | "v2";
}

/** Weighted average that skips missing (null) values. Returns null if nothing is left. */
export function weightedAverage(items: { value: number | null; weight: number }[]): number | null {
  let sum = 0;
  let weights = 0;
  for (const { value, weight } of items) {
    if (value === null || weight <= 0) continue;
    sum += value * weight;
    weights += weight;
  }
  return weights === 0 ? null : sum / weights;
}

/** Ratings are shown as whole numbers between 1 and 99, like a player card. */
export function toRating(score: number | null): number | null {
  if (score === null) return null;
  return Math.max(1, Math.min(99, Math.round(score)));
}

/** Average test % for a set of tests, using the rules of that month. */
function testsAverage(data: AppData, tests: TestResult[], v2: boolean): number | null {
  if (tests.length === 0) return null;
  if (v2) return weightedTestAverage(data, tests);
  // v1: every test counts the same (the original rule).
  return tests.reduce((sum, t) => sum + testPercent(t), 0) / tests.length;
}

export function scoreMonth(data: AppData, month: string, now: string = today()): MonthCard {
  const v2 = month >= V2_FROM_MONTH;
  const weights = weightsFor(month);
  const from = monthStart(month);
  // For the current month we only score up to today, so you are not
  // penalised for days that have not happened yet.
  const to = monthEnd(month) < now ? monthEnd(month) : now;
  const inMonth = (d: string) => d >= from && d <= to;
  // Subjects completed before this month don't appear on its card at all;
  // a subject completed during the month counts up to its completion day.
  // (Their sessions and tests are never deleted – earlier cards keep them.)
  const subjectsThisMonth = data.subjects.filter((s) => {
    const done = completionDate(data, s);
    return !done || done > from;
  });

  const subjectScores: SubjectScore[] = subjectsThisMonth.map((subject) => {
    // Consistency only expects study from the day you started using the app,
    // until the subject was completed, and today only once it's over.
    const expected = expectedDays(data, subject, from, to, now);
    const tests = data.tests.filter((t) => t.subjectId === subject.id && inMonth(t.date));
    const sessions = data.sessions.filter((s) => s.subjectId === subject.id && inMonth(s.date));
    // Archived topics are left out of mastery (their test results still count for the subject).
    const topics = data.topics.filter((t) => t.subjectId === subject.id && !t.archived);
    const deadlines = data.deadlines.filter((d) => d.subjectId === subject.id && inMonth(d.dueDate));

    // Timer-measured minutes count fully, typed-in ones 75% (see lib/integrity.ts).
    const hours = sessions.reduce((sum, s) => sum + creditedMinutes(s), 0) / 60;

    const results = testsAverage(data, tests, v2);

    // Unstarted topics count as 0, so this also measures how much of the subject you cover.
    const masteries = topics.map((t) => masteryOn(t, to));
    // Until you rate at least one topic in this subject, mastery is "no data" rather than 0.
    const rated = topics.some((t) => t.masteryLog.some((e) => e.date <= to));
    const mastery = !rated ? null : masteryPercent(masteries.reduce((a, b) => a + b, 0) / topics.length);

    const targetHours = (subject.weeklyTargetHours * Math.max(0, expected)) / 7;
    let consistency: number | null;
    if (subject.weeklyTargetHours <= 0) consistency = null;
    else if (targetHours <= 0) consistency = hours > 0 ? 100 : null; // first day: nothing expected yet
    else consistency = Math.min(1, hours / targetHours) * 100;

    const onTime = deadlines.filter((d) => d.doneAt && d.doneAt <= d.dueDate).length;
    const deadlineScore = deadlines.length === 0 ? null : (onTime / deadlines.length) * 100;

    // Goals (v2 only): goals for this subject, plus "All subjects" goals, that
    // were running at some point during this month – each scored at month end.
    let goals: number | null = null;
    if (v2) {
      const relevant = data.goals.filter(
        (g) => (!g.subjectId || g.subjectId === subject.id) && g.startDate <= to && g.deadline >= from
      );
      goals = weightedAverage(relevant.map((g) => ({ value: goalScore(data, g, to), weight: 1 })));
    }

    const parts: Parts = { results, mastery, consistency, deadlines: deadlineScore, goals };
    const rating = toRating(weightedAverage(PARTS.map((p) => ({ value: parts[p], weight: weights[p] }))));

    const topicScores: TopicScore[] = topics.map((topic) => {
      const topicResults = testsAverage(data, tests.filter((t) => t.topicId === topic.id), v2);
      const m = masteryOn(topic, to);
      const topicRating =
        topicResults === null && m === 0
          ? null
          : toRating(weightedAverage([
              { value: topicResults, weight: 0.6 },
              { value: masteryPercent(m), weight: 0.4 }
            ]));
      return { topic, rating: topicRating };
    });

    return { subject, rating, parts, hours, targetHours, topics: topicScores };
  });

  // Only tracks that still had a subject in progress this month appear.
  const tracks: TrackScore[] = data.tracks.filter((track) => subjectScores.some((s) => s.subject.trackId === track.id)).map((track) => {
    const subjects = subjectScores.filter((s) => s.subject.trackId === track.id);
    const rating = toRating(
      weightedAverage(subjects.map((s) => ({ value: s.rating, weight: Math.max(0.5, s.subject.weeklyTargetHours) })))
    );
    return { trackId: track.id, rating, subjects };
  });

  let overall: number | null;
  const parts = {} as Parts;

  if (!v2) {
    // v1 (before December 2026): the original averaging, unchanged.
    overall = toRating(
      weightedAverage(tracks.map((t) => ({
        value: t.rating,
        weight: data.tracks.find((tr) => tr.id === t.trackId)?.weight ?? 1
      })))
    );
    for (const p of PARTS) {
      const avg = weightedAverage(subjectScores.map((s) => ({ value: s.parts[p], weight: 1 })));
      parts[p] = toRating(avg);
    }
  } else {
    // v2: five marks about all your study, then Overall from those five.
    const marks = overallMarks(data, subjectScores, inMonth, to);
    overall = toRating(weightedAverage(PARTS.map((p) => ({ value: marks[p], weight: weights[p] }))));
    for (const p of PARTS) parts[p] = toRating(marks[p]);
  }

  return {
    month,
    overall,
    parts,
    tracks,
    totalHours: subjectScores.reduce((sum, s) => sum + s.hours, 0),
    rules: v2 ? "v2" : "v1"
  };
}

/**
 * The five marks about ALL your study in a month (v2 rules), each weighted by
 * your track weights. See the explanation at the top of this file.
 */
function overallMarks(
  data: AppData,
  subjects: SubjectScore[],
  inMonth: (date: string) => boolean,
  to: string
): Parts {
  const trackWeight = (subjectId?: string) => {
    const subject = data.subjects.find((x) => x.id === subjectId);
    return data.tracks.find((t) => t.id === subject?.trackId)?.weight ?? 1;
  };
  const counted = new Set(subjects.map((s) => s.subject.id));

  // RES: every test this month; longer sessions and heavier tracks count more.
  const tests = data.tests.filter((t) => inMonth(t.date) && counted.has(t.subjectId));
  const results = weightedAverage(
    tests.map((t) => ({ value: testPercent(t), weight: testWeight(data, t) * trackWeight(t.subjectId) }))
  );

  // MAS: each studied subject's average topic level, weighted by its track.
  const mastery = weightedAverage(subjects.map((s) => ({ value: s.parts.mastery, weight: trackWeight(s.subject.id) })));

  // CON: 70% pooled hours vs pooled targets (extra hours anywhere count),
  //      30% safety net: each subject with a target, on its own.
  const withTarget = subjects.filter((s) => s.subject.weeklyTargetHours > 0);
  const pooledTarget = withTarget.reduce((sum, s) => sum + s.targetHours * trackWeight(s.subject.id), 0);
  const pooledHours = subjects.reduce((sum, s) => sum + s.hours * trackWeight(s.subject.id), 0);
  let pooled: number | null;
  if (withTarget.length === 0) pooled = null;
  else if (pooledTarget <= 0) pooled = pooledHours > 0 ? 100 : null; // first day: nothing expected yet
  else pooled = Math.min(1, pooledHours / pooledTarget) * 100;
  const safetyNet = weightedAverage(withTarget.map((s) => ({ value: s.parts.consistency, weight: trackWeight(s.subject.id) })));
  const consistency = pooled === null ? null : safetyNet === null ? pooled : 0.7 * pooled + 0.3 * safetyNet;

  // DDL: all deadlines due this month (with or without a subject).
  const due = data.deadlines.filter((d) => inMonth(d.dueDate));
  const onTime = due.filter((d) => d.doneAt && d.doneAt <= d.dueDate).length;
  const deadlines = due.length === 0 ? null : (onTime / due.length) * 100;

  // GOL: all goals running at some point this month, scored at month end.
  const from = to.slice(0, 7) + "-01";
  const running = data.goals.filter((g) => g.startDate <= to && g.deadline >= from);
  const goals = weightedAverage(running.map((g) => ({ value: goalScore(data, g, to), weight: 1 })));

  return { results, mastery, consistency, deadlines, goals };
}
