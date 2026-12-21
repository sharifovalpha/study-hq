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

// --- Session points (from 20 Dec 2026) ----------------------------------------
// Each study session earns its own mastery points:
//   points = levelPoints(rating) × size of the material covered × (test 1, self-rating ½)
// - The rating = how well you mastered what you covered IN THAT SESSION, so a
//   topic you keep rating 10 keeps earning (topics just keep things organized).
// - Size (1–5) = how much material the session FINISHED (not how long it took),
//   so 5 h through a whole chapter isn't "less efficient" than 20 min on one
//   short test – and 5 h on one short test can't pass as a big session.
// - Higher levels are worth more: reaching 10 is harder than reaching 2.

/**
 * How much material a session FINISHED, on a 1–5 scale (content, not time).
 * Stored under these ids (kept from an earlier version, so old logs still work):
 *   small = 1, medium = 2 (default), large = 3, huge = 4, unit = 5.
 * Missing = "medium" (size 2).
 */
export type SessionSize = "small" | "medium" | "large" | "huge" | "unit";

/**
 * The sizes, smallest first. Each size is about twice the content of the one
 * before, so it earns twice the points. Spending 5 h on one short test (size 1)
 * therefore earns few points per hour; finishing a chapter (size 4) earns many.
 */
export const SESSION_SIZES: { id: SessionSize; level: number; multiplier: number; example: string }[] = [
  { id: "small", level: 1, multiplier: 0.5, example: "a few problems or one short test" },
  { id: "medium", level: 2, multiplier: 1, example: "one topic" },
  { id: "large", level: 3, multiplier: 2, example: "a couple of topics" },
  { id: "huge", level: 4, multiplier: 4, example: "a whole chapter" },
  { id: "unit", level: 5, multiplier: 8, example: "several chapters or a whole unit" }
];

/** The 1–5 number for a size (missing = 2). */
export function sizeLevel(size: SessionSize | undefined): number {
  return SESSION_SIZES.find((s) => s.id === size)?.level ?? 2;
}

/**
 * Session points count for ratings from this date. Older ratings keep their
 * old points (the CHANGE in the topic's level), so nothing earned before moves.
 */
export const SESSION_POINTS_FROM = "2026-12-20";

/**
 * Points for one rating (before the self-rating discount).
 * - From SESSION_POINTS_FROM: levelPoints(rating) × size multiplier.
 * - Before: old rules, the change from the topic's previous level (drops = minus).
 */
export function ratingPoints(value: number, previous: number, date: string, size?: SessionSize): number {
  if (date < SESSION_POINTS_FROM) return value - previous;
  return levelPoints(value) * sizeMultiplier(size);
}

/** The point multiplier for a session's size (×0.5, ×1, ×2, ×4 or ×8). Missing = size 2 (×1). */
export function sizeMultiplier(size: SessionSize | undefined): number {
  return SESSION_SIZES.find((s) => s.id === size)?.multiplier ?? 1;
}

/**
 * Points for a rating, on a Medium session.
 * The step up to level k is worth 0.5 + (k − 1)/9 points:
 *   0 → 1 = 0.5 pts, 5 → 6 ≈ 1.06 pts, 9 → 10 = 1.5 pts.
 * All ten steps add up to exactly 10, so a 10 is worth 10 pts.
 * (Formula: sum of the steps = 0.5·L + L·(L − 1)/18.)
 */
export function levelPoints(level: number): number {
  const L = Math.max(0, Math.min(MASTERY_MAX, level));
  return 0.5 * L + (L * (L - 1)) / 18;
}
