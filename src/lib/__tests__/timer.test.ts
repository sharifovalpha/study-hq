// Automatic checks for the timer and stopwatch. Run with: npm test
import { describe, expect, it } from "vitest";
import {
  addTime, displayTime, elapsedMs, finishTimer, isOvertime, pauseTimer, resumeTimer, startTimer, studiedMinutes
} from "../timer";

const MIN = 60_000;
const T0 = 1_000_000_000_000; // some fixed moment

describe("stopwatch", () => {
  it("counts up and leaves paused time out", () => {
    let t = startTimer("stopwatch", 0, T0, "2026-12-06");
    t = pauseTimer(t, T0 + 20 * MIN); // studied 20 min
    t = resumeTimer(t, T0 + 35 * MIN); // 15 min break
    expect(elapsedMs(t, T0 + 45 * MIN)).toBe(30 * MIN); // 20 + 10
    expect(displayTime(t, T0 + 45 * MIN)).toBe("30:00");
  });

  it("stays exact while the app is closed (no ticking needed)", () => {
    const t = startTimer("stopwatch", 0, T0, "2026-12-06");
    expect(displayTime(t, T0 + 2 * 3600_000 + 5_000)).toBe("2:00:05");
  });
});

describe("countdown", () => {
  it("counts down, and pausing freezes it", () => {
    let t = startTimer("countdown", 50 * MIN, T0, "2026-12-06");
    expect(displayTime(t, T0 + 10 * MIN)).toBe("40:00");
    t = pauseTimer(t, T0 + 10 * MIN);
    expect(displayTime(t, T0 + 30 * MIN)).toBe("40:00"); // still 40:00 after a 20 min pause
  });

  it("goes quietly into overtime instead of stopping", () => {
    const t = startTimer("countdown", 25 * MIN, T0, "2026-12-06");
    expect(isOvertime(t, T0 + 24 * MIN)).toBe(false);
    expect(isOvertime(t, T0 + 28 * MIN + 12_000)).toBe(true);
    expect(displayTime(t, T0 + 28 * MIN + 12_000)).toBe("+3:12");
  });

  it("can get more time added", () => {
    const t = addTime(startTimer("countdown", 25 * MIN, T0, "2026-12-06"), 5 * MIN);
    expect(displayTime(t, T0)).toBe("30:00");
  });
});

describe("logging", () => {
  it("logs only the minutes actually studied, including overtime", () => {
    let t = startTimer("countdown", 30 * MIN, T0, "2026-12-06");
    t = pauseTimer(t, T0 + 15 * MIN);
    t = resumeTimer(t, T0 + 40 * MIN); // 25 min break
    t = finishTimer(t, T0 + 72 * MIN); // 15 + 32 = 47 min studied (17 min overtime)
    expect(studiedMinutes(t, T0 + 99 * MIN)).toBe(47); // finished: time after Finish doesn't count
    expect(resumeTimer(t, T0 + 100 * MIN)).toBe(t); // a finished timer can't be resumed
  });
});
