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
// - Size = how much material the session covered (not how long it took), so
//   5 h through a huge chunk isn't "less efficient" than 20 min on a tiny one.
// - Higher levels are worth more: reaching 10 is harder than reaching 2.

/** How much material a session covered. Missing = "medium". */
export type SessionSize = "small" | "medium" | "large" | "huge";

/** The sizes, smallest first, with their point multipliers. */
export const SESSION_SIZES: { id: SessionSize; label: string; multiplier: number; example: string }[] = [
  { id: "small", label: "Small", multiplier: 0.5, example: "about ½ hour's material" },
  { id: "medium", label: "Medium", multiplier: 1, example: "about 1 hour's material" },
  { id: "large", label: "Large", multiplier: 2, example: "about 2 hours' material" },
  { id: "huge", label: "Huge", multiplier: 4, example: "4+ hours' material" }
];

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

/** The point multiplier for a session's size (×0.5, ×1, ×2 or ×4). Missing = Medium. */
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
