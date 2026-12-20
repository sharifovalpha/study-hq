// ---------------------------------------------------------------------------
// The mastery scale: how well you know a topic, from 0 to 10.
// One place for the scale and the meaning of each level, used everywhere.
// (Before December 2026 the scale was 0–5; older ratings were converted ×2
// once, which keeps every score the same: 3/5 = 6/10 = 60%.)
// ---------------------------------------------------------------------------

/** The top of the scale. */
export const MASTERY_MAX = 10;

/** What each level means (index = level). */
export const MASTERY_LEVELS = [
  "Not started",
  "Heard of it",
  "Seen it in a lecture",
  "Can follow worked examples",
  "Understand the examples",
  "Can solve easy problems",
  "Can solve standard problems",
  "Can solve most problems",
  "Can solve hard problems",
  "Exam-ready",
  "Could teach it"
];

/** A level as a percentage (used in scores): 6/10 → 60. */
export function masteryPercent(level: number): number {
  return (level / MASTERY_MAX) * 100;
}

// --- Fair mastery points -----------------------------------------------------
import type { Topic } from "../types";

// Problem: reaching level 10 on a HUGE topic in 5 h looked less efficient than
// reaching 10 on a tiny topic in 20 min. Two fixes:
//   1. Topic size: bigger topics are worth more points.
//   2. Higher levels are worth more: 8 → 10 is harder than 0 → 2.

/** How much material a topic is. Missing = "medium". */
export type TopicSize = "small" | "medium" | "large" | "huge";

/** The sizes, smallest first, with their point multipliers. */
export const TOPIC_SIZES: { id: TopicSize; label: string; multiplier: number; example: string }[] = [
  { id: "small", label: "Small", multiplier: 0.5, example: "one formula or rule" },
  { id: "medium", label: "Medium", multiplier: 1, example: "a typical chapter" },
  { id: "large", label: "Large", multiplier: 2, example: "a big chapter" },
  { id: "huge", label: "Huge", multiplier: 4, example: "a whole area" }
];

/**
 * The fair-points rules (sizes + harder top levels) count for ratings from
 * this date. Older ratings keep their old points: level change only, every
 * topic Medium. That way nothing you earned before changes.
 */
export const FAIR_POINTS_FROM = "2026-12-20";

/** A topic's size on a date: its latest change on or before that date, else its starting size. */
export function sizeOn(topic: Topic, date: string): TopicSize {
  let size: TopicSize = topic.size ?? "medium";
  for (const c of topic.sizeChanges ?? []) if (c.date <= date) size = c.size; // kept oldest first
  return size;
}

/**
 * Changes a topic's size from `date` onward (used by Settings).
 * A topic with no ratings yet just gets a new starting size.
 */
export function setTopicSize(topic: Topic, size: TopicSize, date: string): void {
  if (topic.masteryLog.length === 0) {
    if (size === "medium") delete topic.size; else topic.size = size;
    delete topic.sizeChanges;
    return;
  }
  // Replace any change already made today/later, then add this one.
  const earlier = (topic.sizeChanges ?? []).filter((c) => c.date < date);
  topic.sizeChanges = [...earlier, { date, size }];
}

/**
 * Points for one rating that moves a topic from `from` to `to` on `date`.
 * Before FAIR_POINTS_FROM: plain level change (old rules, so past points never move).
 * From then on: levelPoints difference × the topic's size on that date.
 */
export function ratingPoints(topic: Topic, from: number, to: number, date: string): number {
  if (date < FAIR_POINTS_FROM) return to - from;
  return (levelPoints(to) - levelPoints(from)) * sizeMultiplier(sizeOn(topic, date));
}

/** The point multiplier for a topic's size (×0.5, ×1, ×2 or ×4). */
export function sizeMultiplier(size: TopicSize | undefined): number {
  return TOPIC_SIZES.find((s) => s.id === size)?.multiplier ?? 1;
}

/**
 * Total points for reaching a level (on a Medium topic).
 * The step up to level k is worth 0.5 + (k − 1)/9 points:
 *   0 → 1 = 0.5 pts, 5 → 6 ≈ 1.06 pts, 9 → 10 = 1.5 pts.
 * All ten steps add up to exactly 10, so 0 → 10 is still 10 pts.
 * (Formula: sum of the steps = 0.5·L + L·(L − 1)/18.)
 */
export function levelPoints(level: number): number {
  const L = Math.max(0, Math.min(MASTERY_MAX, level));
  return 0.5 * L + (L * (L - 1)) / 18;
}
