// ---------------------------------------------------------------------------
// The big timer card at the top of Log → Study session.
//   Countdown: pick a length, it counts down, then quietly goes into overtime.
//   Stopwatch: counts up.
// Both can be paused and resumed; paused time is never counted.
// Finish → "Log 47 min" fills in the session form below.
// ---------------------------------------------------------------------------

import { useState } from "react";
import { useTimer } from "../store/TimerContext";
import { displayTime, elapsedMs, formatClock, isOvertime, studiedMinutes, type TimerMode } from "../lib/timer";
import { Panel } from "./ui";

const PRESETS = [25, 50, 90];

export default function TimerPanel({ onLog }: { onLog: (minutes: number, date: string) => void }) {
  const { timer, now, start, pause, resume, finish, addMinutes, clear } = useTimer();
  const [mode, setMode] = useState<TimerMode>(timer?.mode ?? "countdown");
  const [minutes, setMinutes] = useState(50);

  // --- No timer yet: choose a mode and start ---------------------------------
  if (!timer) {
    return (
      <Panel title="Timer">
        <div className="tabs" role="tablist" aria-label="Timer type">
          <button role="tab" aria-selected={mode === "countdown"} className={mode === "countdown" ? "active" : ""} onClick={() => setMode("countdown")}>
            Countdown
          </button>
          <button role="tab" aria-selected={mode === "stopwatch"} className={mode === "stopwatch" ? "active" : ""} onClick={() => setMode("stopwatch")}>
            Stopwatch
          </button>
        </div>
        {mode === "countdown" ? (
          <div className="row" style={{ gap: 6 }}>
            {PRESETS.map((m) => (
              <button key={m} className={`btn small ${minutes === m ? "primary" : ""}`} onClick={() => setMinutes(m)}>{m} min</button>
            ))}
            <label className="row small muted" style={{ gap: 6 }}>
              or
              <input type="number" min={1} max={600} value={minutes} aria-label="Countdown minutes"
                onChange={(e) => setMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))} style={{ width: 80 }} />
              min
            </label>
          </div>
        ) : (
          <p className="small muted" style={{ margin: 0 }}>Counts up from 0:00 until you finish.</p>
        )}
        <div style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={() => start(mode, mode === "countdown" ? minutes : 0)}>
            ▶ Start {mode === "countdown" ? `${minutes} min countdown` : "stopwatch"}
          </button>
        </div>
      </Panel>
    );
  }

  // --- A timer is running, paused or finished ---------------------------------
  const running = timer.runningSince !== null;
  const overtime = isOvertime(timer, now);
  const studied = elapsedMs(timer, now);

  return (
    <Panel title={timer.mode === "countdown" ? "Countdown" : "Stopwatch"}>
      <div className={`timer-display ${overtime ? "overtime" : ""} ${running ? "" : "paused"}`} aria-live="off">
        {displayTime(timer, now)}
      </div>
      <div className="timer-status small">
        {timer.finished
          ? `Finished · ${formatClock(studied)} studied`
          : overtime
            ? "Time's up · counting your extra time"
            : running
              ? timer.mode === "countdown" ? "Studying… time left" : "Studying…"
              : `Paused · ${formatClock(studied)} studied so far`}
      </div>

      <div className="row" style={{ gap: 8, justifyContent: "center", marginTop: 12 }}>
        {timer.finished ? (
          <>
            <button className="btn primary" onClick={() => { onLog(studiedMinutes(timer, now), timer.startedOn); clear(); }}>
              Log {studiedMinutes(timer, now)} min
            </button>
            <button className="btn danger" onClick={() => confirm("Discard this timer without logging it?") && clear()}>Discard</button>
          </>
        ) : (
          <>
            {running
              ? <button className="btn" onClick={pause}>⏸ Pause</button>
              : <button className="btn primary" onClick={resume}>▶ Resume</button>}
            {timer.mode === "countdown" && (
              <>
                <button className="btn small" onClick={() => addMinutes(5)}>+5 min</button>
                <button className="btn small" onClick={() => addMinutes(10)}>+10 min</button>
              </>
            )}
            <button className="btn" onClick={finish}>■ Finish</button>
            <button className="btn ghost small danger" onClick={() => confirm("Reset the timer? The time so far won't be logged.") && clear()}>Reset</button>
          </>
        )}
      </div>
    </Panel>
  );
}
