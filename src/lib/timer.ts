// ---------------------------------------------------------------------------
// Timer logic: a countdown or a stopwatch you can pause and resume.
//
// Instead of counting seconds one by one (which breaks when the app is closed
// or the phone sleeps), we remember WHEN each running stretch started:
//
//   studied so far = time from all finished stretches + (now − start of the
//                    current stretch, if it's running)
//
// Pausing just adds the current stretch to the total; resuming starts a new
// stretch. So the timer stays exact even if you close the app for an hour.
//
// Countdown: when the studied time passes the target, it doesn't stop – it
// quietly goes into OVERTIME (no sound, no vibration), so extra study counts.
// ---------------------------------------------------------------------------

export type TimerMode = "countdown" | "stopwatch";

export interface TimerState {
  mode: TimerMode;
  /** Countdown length in ms (only for countdowns). */
  targetMs: number;
  /** Time studied in finished stretches (ms). */
  accumulatedMs: number;
  /** When the current stretch started (ms since 1970), or null if paused. */
  runningSince: number | null;
  /** The day you started (YYYY-MM-DD) – used as the session date when you log it. */
  startedOn: string;
  /** True after you press Finish (waiting to be logged or discarded). */
  finished: boolean;
}

/** A fresh timer, running from `now`. */
export function startTimer(mode: TimerMode, targetMs: number, now: number, startedOn: string): TimerState {
  return { mode, targetMs: mode === "countdown" ? targetMs : 0, accumulatedMs: 0, runningSince: now, startedOn, finished: false };
}

export function isRunning(t: TimerState): boolean {
  return t.runningSince !== null;
}

/** Time actually studied so far (pauses not included). */
export function elapsedMs(t: TimerState, now: number): number {
  return t.accumulatedMs + (t.runningSince !== null ? Math.max(0, now - t.runningSince) : 0);
}

/** Countdown: time left (negative = overtime). Stopwatch: not used. */
export function remainingMs(t: TimerState, now: number): number {
  return t.targetMs - elapsedMs(t, now);
}

export function isOvertime(t: TimerState, now: number): boolean {
  return t.mode === "countdown" && remainingMs(t, now) < 0;
}

export function pauseTimer(t: TimerState, now: number): TimerState {
  if (t.runningSince === null) return t;
  return { ...t, accumulatedMs: elapsedMs(t, now), runningSince: null };
}

export function resumeTimer(t: TimerState, now: number): TimerState {
  if (t.runningSince !== null || t.finished) return t;
  return { ...t, runningSince: now };
}

/** Finish: stop counting and wait to be logged. */
export function finishTimer(t: TimerState, now: number): TimerState {
  return { ...pauseTimer(t, now), finished: true };
}

/** Add time to a countdown (e.g. +5 min). */
export function addTime(t: TimerState, ms: number): TimerState {
  return { ...t, targetMs: t.targetMs + ms };
}

/** Whole minutes studied, for logging a session (at least 1). */
export function studiedMinutes(t: TimerState, now: number): number {
  return Math.max(1, Math.round(elapsedMs(t, now) / 60_000));
}

/** "1:05:09", "12:04" or "0:42". Overtime is shown with a + in the screen code. */
export function formatClock(ms: number): string {
  const total = Math.floor(Math.abs(ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** What the display should show right now, e.g. "12:04", "+3:12" (overtime) or "47:10" (stopwatch). */
export function displayTime(t: TimerState, now: number): string {
  if (t.mode === "stopwatch") return formatClock(elapsedMs(t, now));
  const left = remainingMs(t, now);
  return left < 0 ? `+${formatClock(left)}` : formatClock(Math.ceil(left / 1000) * 1000);
}

// --- Saving on this device ------------------------------------------------------
// The timer is kept in this browser only (not synced): it belongs to the
// device you're studying on. Every read/write is wrapped in try/catch because
// storage can be blocked (e.g. private browsing) – the timer still works then,
// it just won't survive closing the app.

const KEY = "study-hq-timer";

export function loadTimer(): TimerState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const t = JSON.parse(raw) as TimerState;
    // Basic sanity check, in case the saved data is from an older version.
    if ((t.mode !== "countdown" && t.mode !== "stopwatch") || typeof t.accumulatedMs !== "number") return null;
    return t;
  } catch {
    return null;
  }
}

export function saveTimer(t: TimerState | null): void {
  try {
    if (t) localStorage.setItem(KEY, JSON.stringify(t));
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: nothing to do
  }
}
