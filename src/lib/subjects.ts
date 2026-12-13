// ---------------------------------------------------------------------------
// Completing subjects and tracks.
//
// When something is finished (e.g. the Airbus competition), you mark it as
// COMPLETED instead of deleting it:
//   - everything you logged for it stays: sessions, hours, tests, mastery,
//     and the player cards of the months you worked on it;
//   - from the completion day on, it no longer counts against you (no weekly
//     target, no consistency penalty) and it disappears from the forms;
//   - you can reopen it at any time.
// Deleting is only allowed for subjects with nothing logged.
// ---------------------------------------------------------------------------

import type { AppData, Subject } from "../types";
import { addDays, daysBetween, today } from "./dates";

/** When a subject was completed: its own date, or its track's, whichever is first. */
export function completionDate(data: AppData, subject: Subject): string | undefined {
  const track = data.tracks.find((t) => t.id === subject.trackId);
  const dates = [subject.completedAt, track?.completedAt].filter((d): d is string => !!d);
  return dates.length ? dates.sort()[0] : undefined;
}

/** Is the subject still in progress on this date? (Completed on day X → not active from X.) */
export function isActiveOn(data: AppData, subject: Subject, date: string = today()): boolean {
  const done = completionDate(data, subject);
  return !done || date < done;
}

/** The subjects still in progress (for forms and pickers). */
export function activeSubjects(data: AppData, date: string = today()): Subject[] {
  return data.subjects.filter((s) => isActiveOn(data, s, date));
}

/**
 * How many days a subject's weekly target should count between `from` and
 * `to`: never before you started using the app, never from its completion
 * day on, and today only once it's over (same rules as Consistency).
 */
export function expectedDays(data: AppData, subject: Subject, from: string, to: string, now: string = today()): number {
  const start = from > data.settings.startDate ? from : data.settings.startDate;
  const done = completionDate(data, subject);
  const last = done && addDays(done, -1) < to ? addDays(done, -1) : to;
  if (last < start) return 0;
  return daysBetween(start, last) + (last === now ? 0 : 1);
}

/** Your total weekly target across subjects that were active on a given day. */
export function weeklyTargetOn(data: AppData, date: string): number {
  return data.subjects.filter((s) => isActiveOn(data, s, date)).reduce((sum, s) => sum + s.weeklyTargetHours, 0);
}

/** Has anything been logged for this subject? (Then it can only be completed, not deleted.) */
export function subjectHasData(data: AppData, subjectId: string): boolean {
  return (
    data.sessions.some((x) => x.subjectId === subjectId) ||
    data.tests.some((x) => x.subjectId === subjectId) ||
    data.materials.some((x) => x.subjectId === subjectId) ||
    data.topics.some((t) => t.subjectId === subjectId && t.masteryLog.length > 0)
  );
}
