// Helpers that summarise logged data for screens and charts.

import type { AppData, Goal } from "../types";
import { addDays, daysBetween, startOfWeek, today, weekdayIndex } from "./dates";
import { masteryOn } from "./scoring";

export function hoursOn(data: AppData, date: string): number {
  return data.sessions.filter((s) => s.date === date).reduce((sum, s) => sum + s.minutes, 0) / 60;
}

export function hoursBetween(data: AppData, from: string, to: string, subjectId?: string): number {
  return (
    data.sessions
      .filter((s) => s.date >= from && s.date <= to && (!subjectId || s.subjectId === subjectId))
      .reduce((sum, s) => sum + s.minutes, 0) / 60
  );
}

/** Free study hours from `from` to `to` (inclusive), from your weekly availability. */
export function availableHours(data: AppData, from: string, to: string): number {
  let total = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) total += data.settings.availability[weekdayIndex(d)];
  return total;
}

export function subjectName(data: AppData, id?: string): string {
  return data.subjects.find((s) => s.id === id)?.name ?? "General";
}

export function subjectColor(data: AppData, id?: string): string {
  const s = data.subjects.find((x) => x.id === id);
  return data.tracks.find((t) => t.id === s?.trackId)?.color ?? "#64748b";
}

/** Current value and 0–1 progress of a goal. */
export function goalProgress(data: AppData, goal: Goal): { value: number; progress: number; label: string } {
  const end = goal.deadline < today() ? goal.deadline : today();
  if (goal.metric === "hours") {
    const value = hoursBetween(data, goal.startDate, end, goal.subjectId);
    return { value, progress: Math.min(1, value / goal.target), label: `${value.toFixed(1)} / ${goal.target} h` };
  }
  if (goal.metric === "score") {
    const tests = data.tests.filter(
      (t) => t.date >= goal.startDate && t.date <= end && (!goal.subjectId || t.subjectId === goal.subjectId)
    );
    const value = tests.length ? (tests.reduce((s, t) => s + t.score / t.maxScore, 0) / tests.length) * 100 : 0;
    return {
      value,
      progress: Math.min(1, value / goal.target),
      label: tests.length ? `${value.toFixed(0)}% avg / ${goal.target}%` : `No tests yet / ${goal.target}%`
    };
  }
  const topics = data.topics.filter((t) => !t.archived && (!goal.subjectId || t.subjectId === goal.subjectId));
  const value = topics.length ? topics.reduce((s, t) => s + masteryOn(t, end), 0) / topics.length : 0;
  return { value, progress: Math.min(1, value / goal.target), label: `${value.toFixed(1)} / ${goal.target} mastery` };
}

/** Is a goal on pace? Compares progress with how much of the time has passed. */
export function goalPace(data: AppData, goal: Goal): "done" | "ahead" | "behind" | "missed" {
  const { progress } = goalProgress(data, goal);
  if (progress >= 1) return "done";
  if (goal.deadline < today()) return "missed";
  const total = Math.max(1, daysBetween(goal.startDate, goal.deadline));
  const elapsed = Math.max(0, daysBetween(goal.startDate, today()));
  return progress >= elapsed / total - 0.05 ? "ahead" : "behind";
}

/** Hours per track for each of the last `weeks` weeks (oldest first). */
export function weeklyHoursByTrack(data: AppData, weeks = 8) {
  const thisWeek = startOfWeek(today());
  const rows: Record<string, number | string>[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const from = addDays(thisWeek, -7 * i);
    const to = addDays(from, 6);
    const row: Record<string, number | string> = { week: from };
    for (const track of data.tracks) {
      const subjectIds = new Set(data.subjects.filter((s) => s.trackId === track.id).map((s) => s.id));
      row[track.name] =
        Math.round(
          (data.sessions
            .filter((s) => s.date >= from && s.date <= to && subjectIds.has(s.subjectId))
            .reduce((sum, s) => sum + s.minutes, 0) /
            60) *
            10
        ) / 10;
    }
    row.available = availableHours(data, from, to);
    rows.push(row);
  }
  return rows;
}

/** Days in a row (ending today or yesterday) with at least some study. */
export function streak(data: AppData): number {
  const days = new Set(data.sessions.map((s) => s.date));
  let d = today();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function formatHours(h: number): string {
  if (h < 1) return `${Math.round(h * 60)} min`;
  return `${Math.round(h * 10) / 10} h`;
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}
