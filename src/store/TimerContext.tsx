// ---------------------------------------------------------------------------
// Shared timer state, so the big timer on the Log page and the small badge on
// every other page show the same thing. The timer is saved on this device
// after every change (see lib/timer.ts), so it survives closing the app.
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  addTime, displayTime, finishTimer, isOvertime, loadTimer, pauseTimer, resumeTimer, saveTimer, startTimer,
  type TimerMode, type TimerState
} from "../lib/timer";
import { today } from "../lib/dates";

interface TimerValue {
  timer: TimerState | null;
  /** The current time, updated every half second while the timer runs. */
  now: number;
  start: (mode: TimerMode, targetMinutes: number) => void;
  pause: () => void;
  resume: () => void;
  finish: () => void;
  addMinutes: (minutes: number) => void;
  /** Throw the timer away (after logging it, or to start over). */
  clear: () => void;
}

const TimerContext = createContext<TimerValue | null>(null);

export function TimerProvider({ children }: { children: ReactNode }) {
  const [timer, setTimerState] = useState<TimerState | null>(() => loadTimer());
  const [now, setNow] = useState(() => Date.now());

  // Every change is saved on this device straight away.
  const setTimer = useCallback((next: TimerState | null) => {
    saveTimer(next);
    setTimerState(next);
    setNow(Date.now());
  }, []);

  // Tick only while running (twice a second, so the display never skips a second).
  const running = timer?.runningSince != null;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  // Show the time in the browser tab / window title while a timer is active.
  useEffect(() => {
    if (!timer || timer.finished) {
      document.title = "Study HQ";
      return;
    }
    const time = displayTime(timer, now);
    const label = isOvertime(timer, now) ? `Time's up ${time}` : time;
    document.title = `${running ? "" : "⏸ "}${label} · Study HQ`;
  }, [timer, now, running]);

  const value: TimerValue = {
    timer,
    now,
    start: (mode, targetMinutes) => setTimer(startTimer(mode, targetMinutes * 60_000, Date.now(), today())),
    pause: () => timer && setTimer(pauseTimer(timer, Date.now())),
    resume: () => timer && setTimer(resumeTimer(timer, Date.now())),
    finish: () => timer && setTimer(finishTimer(timer, Date.now())),
    addMinutes: (minutes) => timer && setTimer(addTime(timer, minutes * 60_000)),
    clear: () => setTimer(null)
  };

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer(): TimerValue {
  const value = useContext(TimerContext);
  if (!value) throw new Error("useTimer must be used inside TimerProvider");
  return value;
}
