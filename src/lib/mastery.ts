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
