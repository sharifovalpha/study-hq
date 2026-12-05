// ---------------------------------------------------------------------------
// Player card scoring.
//
// Every subject gets four sub-scores (each 0–100) for a given month:
//   RES  Results      – average % on tests that month           (weight 40%)
//   MAS  Mastery      – average topic mastery at month end       (weight 20%)
//   CON  Consistency  – hours studied vs your weekly target      (weight 25%)
//   DDL  Deadlines    – share of deadlines finished on time      (weight 15%)
// A sub-score with no data (e.g. no tests that month) is left out and the
// other weights are scaled up, so missing data never counts as a zero.
// Topic → Subject → Track → Overall are then combined as weighted averages.
// ---------------------------------------------------------------------------

import type { AppData, Subject, Topic } from "../types";
import { daysBetween, monthEnd, monthStart, today } from "./dates";

export type Part = "results" | "mastery" | "consistency" | "deadlines";

export const PART_WEIGHTS: Record<Part, number> = {
  results: 0.4,
  mastery: 0.2,
  consistency: 0.25,
  deadlines: 0.15
};

export const PART_LABELS: Record<Part, string> = {
  results: "RES",
  mastery: "MAS",
  consistency: "CON",
  deadlines: "DDL"
};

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

/** Topic mastery (0–5) as it was on a given date, using the change log. */
export function masteryOn(topic: Topic, date: string): number {
  let value = 0;
  for (const entry of topic.masteryLog) {
    if (entry.date <= date) value = entry.value;
  }
  return value;
}

export function scoreMonth(data: AppData, month: string, now: string = today()): MonthCard {
  const from = monthStart(month);
  // For the current month we only score up to today, so you are not
  // penalised for days that have not happened yet.
  const to = monthEnd(month) < now ? monthEnd(month) : now;
  const inMonth = (d: string) => d >= from && d <= to;
  // Consistency only expects study from the day you started using the app,
  // so you are not punished for days before that. (Results, mastery and
  // deadlines you log for earlier dates still count normally.)
  const expectFrom = from > data.settings.startDate ? from : data.settings.startDate;
  // Today is not over yet: its study counts as soon as you log it, but today
  // is only *expected* once it has finished.
  const expectedDays = daysBetween(expectFrom, to) + (to === now ? 0 : 1);

  const subjectScores: SubjectScore[] = data.subjects.map((subject) => {
    const tests = data.tests.filter((t) => t.subjectId === subject.id && inMonth(t.date));
    const sessions = data.sessions.filter((s) => s.subjectId === subject.id && inMonth(s.date));
    // Archived topics are left out of mastery (their test results still count for the subject).
    const topics = data.topics.filter((t) => t.subjectId === subject.id && !t.archived);
    const deadlines = data.deadlines.filter((d) => d.subjectId === subject.id && inMonth(d.dueDate));

    const hours = sessions.reduce((sum, s) => sum + s.minutes, 0) / 60;

    const results =
      tests.length === 0
        ? null
        : (tests.reduce((sum, t) => sum + t.score / t.maxScore, 0) / tests.length) * 100;

    // Unstarted topics count as 0, so this also measures how much of the subject you cover.
    const masteries = topics.map((t) => masteryOn(t, to));
    // Until you rate at least one topic in this subject, mastery is "no data" rather than 0.
    const rated = topics.some((t) => t.masteryLog.some((e) => e.date <= to));
    const mastery = !rated ? null : (masteries.reduce((a, b) => a + b, 0) / topics.length) * 20;

    const targetHours = (subject.weeklyTargetHours * Math.max(0, expectedDays)) / 7;
    let consistency: number | null;
    if (subject.weeklyTargetHours <= 0) consistency = null;
    else if (targetHours <= 0) consistency = hours > 0 ? 100 : null; // first day: nothing expected yet
    else consistency = Math.min(1, hours / targetHours) * 100;

    const onTime = deadlines.filter((d) => d.doneAt && d.doneAt <= d.dueDate).length;
    const deadlineScore = deadlines.length === 0 ? null : (onTime / deadlines.length) * 100;

    const parts: Parts = { results, mastery, consistency, deadlines: deadlineScore };
    const rating = toRating(
      weightedAverage((Object.keys(parts) as Part[]).map((p) => ({ value: parts[p], weight: PART_WEIGHTS[p] })))
    );

    const topicScores: TopicScore[] = topics.map((topic) => {
      const topicTests = tests.filter((t) => t.topicId === topic.id);
      const topicResults =
        topicTests.length === 0
          ? null
          : (topicTests.reduce((sum, t) => sum + t.score / t.maxScore, 0) / topicTests.length) * 100;
      const m = masteryOn(topic, to);
      const topicRating =
        topicResults === null && m === 0
          ? null
          : toRating(weightedAverage([
              { value: topicResults, weight: 0.6 },
              { value: m * 20, weight: 0.4 }
            ]));
      return { topic, rating: topicRating };
    });

    return { subject, rating, parts, hours, topics: topicScores };
  });

  const tracks: TrackScore[] = data.tracks.map((track) => {
    const subjects = subjectScores.filter((s) => s.subject.trackId === track.id);
    const rating = toRating(
      weightedAverage(subjects.map((s) => ({ value: s.rating, weight: Math.max(0.5, s.subject.weeklyTargetHours) })))
    );
    return { trackId: track.id, rating, subjects };
  });

  const overall = toRating(
    weightedAverage(tracks.map((t) => ({
      value: t.rating,
      weight: data.tracks.find((tr) => tr.id === t.trackId)?.weight ?? 1
    })))
  );

  const parts = {} as Parts;
  for (const p of Object.keys(PART_WEIGHTS) as Part[]) {
    const avg = weightedAverage(subjectScores.map((s) => ({ value: s.parts[p], weight: 1 })));
    parts[p] = toRating(avg);
  }

  return {
    month,
    overall,
    parts,
    tracks,
    totalHours: subjectScores.reduce((sum, s) => sum + s.hours, 0)
  };
}
