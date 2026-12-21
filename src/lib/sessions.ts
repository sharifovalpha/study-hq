// ---------------------------------------------------------------------------
// Study sessions carry their own evidence:
//   - a topic (required),
//   - an optional test result, entered as a percentage,
//   - a mastery level: worked out AUTOMATICALLY from your tests when there is
//     a test, otherwise picked by you.
//
// Automatic mastery uses your last 3 tests on that topic (so one lucky or
// unlucky test can't swing it), weighted by how long each session was:
//   your test % rounded to the nearest 10: 85% → 9, 72% → 7, 100% → 10 (minimum 1)
//
// Functions whose first argument is `draft` CHANGE the data; only call them
// inside update((draft) => …) so the change is saved and synced.
// ---------------------------------------------------------------------------

import type { SessionSize } from "./mastery";
import type { AppData, TestResult, Topic } from "../types";
import { uid } from "./id";
import { today } from "./dates";
import { resolveTopic } from "./topics";
import { MASTERY_MAX } from "./mastery";

/** Tests entered before sessions carried tests have no minutes; each counts as this many. */
export const LEGACY_TEST_MINUTES = 60;

/** How many recent tests decide a topic's automatic mastery. */
export const TESTS_FOR_MASTERY = 3;

/** A test's score as a percentage (0–100). */
export function testPercent(t: TestResult): number {
  return (t.score / t.maxScore) * 100;
}

/** How much a test counts: the minutes of its session (older tests: 60). */
export function testWeight(data: AppData, t: TestResult): number {
  if (!t.sessionId) return LEGACY_TEST_MINUTES;
  return data.sessions.find((s) => s.id === t.sessionId)?.minutes ?? LEGACY_TEST_MINUTES;
}

/**
 * Average test % where longer sessions count more.
 * Example: 90% (120 min) and 60% (30 min) → (90×120 + 60×30) ÷ 150 = 84%.
 * Returns null when there are no tests.
 */
export function weightedTestAverage(data: AppData, tests: TestResult[]): number | null {
  let sum = 0;
  let weights = 0;
  for (const t of tests) {
    const w = testWeight(data, t);
    sum += testPercent(t) * w;
    weights += w;
  }
  return weights === 0 ? null : sum / weights;
}

/** From test % to a mastery level (1–10): the % rounded to the nearest 10. */
export function percentToMastery(percent: number): number {
  // Round to the nearest 10% and use that as the level (0–10 scale), at least 1.
  return Math.max(1, Math.min(MASTERY_MAX, Math.round(percent / 10)));
}

/**
 * Automatic mastery for a topic on a date, from its last 3 tests up to that date.
 * `extra` lets the form preview the result of a test that is not saved yet.
 */
export function testBasedMastery(
  data: AppData,
  topicId: string,
  date: string,
  extra?: { percent: number; minutes: number }
): { level: number; average: number; count: number } | null {
  const tests = data.tests
    .filter((t) => t.topicId === topicId && t.date <= date)
    .map((t) => ({ percent: testPercent(t), weight: testWeight(data, t), date: t.date }));
  if (extra) tests.push({ percent: extra.percent, weight: extra.minutes, date });
  if (tests.length === 0) return null;
  // Newest last (sort keeps the original order for tests on the same day).
  const recent = [...tests].sort((a, b) => a.date.localeCompare(b.date)).slice(-TESTS_FOR_MASTERY);
  const totalWeight = recent.reduce((s, t) => s + t.weight, 0);
  const average = recent.reduce((s, t) => s + t.percent * t.weight, 0) / totalWeight;
  return { level: percentToMastery(average), average, count: recent.length };
}

/**
 * A topic's mastery (0–10) as it was on a given date: the most recent rating on
 * or before that date. Looks at the dates, not the order entries were added,
 * so a session you log for an earlier day lands in the right place.
 * (Same date → the entry added later wins.)
 */
export function masteryOn(topic: Topic, date: string): number {
  let best: { date: string; value: number } | null = null;
  for (const e of topic.masteryLog) if (e.date <= date && (!best || e.date >= best.date)) best = e;
  return best?.value ?? 0;
}

/** The topic's current mastery: its latest rating. */
export function latestMastery(topic: Topic): number {
  return masteryOn(topic, "9999-12-31");
}

export interface SessionInput {
  subjectId: string;
  /** What was typed in the Topic box (required). */
  topicText: string;
  date: string;
  minutes: number;
  note?: string;
  /** Test result in %, or null if there was no test. */
  testPercent: number | null;
  /** Your own 0–10 rating. Only used when there is no test. */
  manualMastery: number | null;
  /** How much material this session covered. Missing = medium. */
  size?: SessionSize;
  /** Minutes measured by the in-app timer (when logged from the timer). */
  timedMinutes?: number;
}

/** Checks a session before saving. Returns a message to show, or null if it's fine. */
export function validateSession(input: SessionInput): string | null {
  if (!input.subjectId) return "Choose a subject.";
  if (!input.topicText.trim()) return "Type a topic: every session needs one.";
  if (!(input.minutes > 0)) return "Minutes must be more than 0.";
  if (input.testPercent !== null && (input.testPercent < 0 || input.testPercent > 100 || Number.isNaN(input.testPercent)))
    return "Test result must be a percentage from 0 to 100.";
  if (input.testPercent === null && input.manualMastery === null)
    return "Pick a mastery level (0–10), or enter a test result to set it automatically.";
  return null;
}

/**
 * Saves a session together with its test result and mastery rating.
 * Call validateSession first. Returns the new session's id.
 */
export function logSession(draft: AppData, input: SessionInput): string {
  const topicId = resolveTopic(draft, input.subjectId, input.topicText)!; // finds or creates the topic
  const sessionId = uid();
  draft.sessions.push({
    id: sessionId, subjectId: input.subjectId, topicId, date: input.date, minutes: input.minutes,
    note: input.note || undefined, loggedOn: today(),
    ...(input.timedMinutes ? { timedMinutes: Math.min(input.minutes, input.timedMinutes) } : {})
  });

  let level: number;
  let source: "test" | "manual";
  if (input.testPercent !== null) {
    draft.tests.push({
      id: uid(), subjectId: input.subjectId, topicId, title: "Session test", date: input.date,
      score: input.testPercent, maxScore: 100, sessionId
    });
    // The test is saved now, so it is included in "the last 3 tests".
    level = testBasedMastery(draft, topicId, input.date)!.level;
    source = "test";
  } else {
    level = input.manualMastery!;
    source = "manual";
  }

  const topic = draft.topics.find((t) => t.id === topicId)!;
  topic.masteryLog.push({ date: input.date, value: level, sessionId, source });
  if (input.size && input.size !== "medium") topic.masteryLog[topic.masteryLog.length - 1].size = input.size;
  topic.mastery = latestMastery(topic);
  return sessionId;
}

/** Deletes a session plus the test and mastery rating that came with it. */
export function deleteSession(draft: AppData, sessionId: string): void {
  const session = draft.sessions.find((s) => s.id === sessionId);
  draft.sessions = draft.sessions.filter((s) => s.id !== sessionId);
  draft.tests = draft.tests.filter((t) => t.sessionId !== sessionId);
  const topic = draft.topics.find((t) => t.id === session?.topicId);
  if (topic) {
    topic.masteryLog = topic.masteryLog.filter((e) => e.sessionId !== sessionId);
    topic.mastery = latestMastery(topic); // goes back to the previous rating
  }
}
