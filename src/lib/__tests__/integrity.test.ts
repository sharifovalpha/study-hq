import { describe, expect, it, vi } from "vitest";
import { createDefaultData } from "../defaults";
import { checkLimits, creditedMinutes, integrityReport, isLate } from "../integrity";
import { logSession } from "../sessions";
import { raceTable } from "../rivals";
import type { AppData, StudySession } from "../../types";

const s = (x: Partial<StudySession>): StudySession => ({ id: "x", subjectId: "a", date: "2027-01-05", minutes: 60, ...x });

describe("timer-verified hours", () => {
  it("counts timed minutes fully and typed-in minutes at 75%", () => {
    expect(creditedMinutes(s({ loggedOn: "2027-01-05", timedMinutes: 60 }))).toBe(60);
    expect(creditedMinutes(s({ loggedOn: "2027-01-05" }))).toBe(45);
    // Timer said 40, you typed 60: 40 + 20 × 0.75
    expect(creditedMinutes(s({ loggedOn: "2027-01-05", timedMinutes: 40 }))).toBe(55);
  });

  it("leaves sessions logged before the checks unchanged", () => {
    expect(creditedMinutes(s({}))).toBe(60);
  });

  it("records timer minutes and the logging day on new sessions", () => {
    const d = createDefaultData();
    const subjectId = d.subjects[0].id;
    logSession(d, { subjectId, topicText: "Limits", date: "2027-01-05", minutes: 50, testPercent: null, manualMastery: 5, timedMinutes: 47 });
    const saved = d.sessions[d.sessions.length - 1];
    expect(saved.timedMinutes).toBe(47);
    expect(saved.loggedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("uses REAL hours for your efficiency (skipping the timer never helps)", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 5, 23, 0));
    const d = createDefaultData();
    d.settings.startDate = "2027-01-05";
    d.sessions.push(s({ subjectId: d.subjects[0].id, minutes: 120, loggedOn: "2027-01-05" })); // typed: counts 1.5 h
    d.topics[0].masteryLog = [{ date: "2027-01-05", value: 10, source: "test" }];
    const t = raceTable(d, 1);
    expect(t.daily.you[0]).toBe(1.5);
    expect(t.efficiency.you[0]).toBe(5); // 10 pts ÷ 2 real hours
    vi.useRealTimers();
  });
});

describe("common-sense limits", () => {
  const data = (): AppData => {
    const d = createDefaultData();
    d.sessions.push(s({ date: "2027-01-05", minutes: 600 }));
    return d;
  };
  it("blocks the future, long typed sessions and impossible days", () => {
    const d = createDefaultData();
    expect(checkLimits(d, { date: "2027-01-06", minutes: 60 }, "2027-01-05")).toMatch(/future/);
    expect(checkLimits(d, { date: "2027-01-05", minutes: 300 }, "2027-01-05")).toMatch(/4 hours/);
    expect(checkLimits(d, { date: "2027-01-05", minutes: 300, timedMinutes: 300 }, "2027-01-05")).toBeNull(); // timed: fine
    expect(checkLimits(d, { date: "2027-01-05", minutes: 800, timedMinutes: 800 }, "2027-01-05")).toMatch(/12 hours/);
    expect(checkLimits(data(), { date: "2027-01-05", minutes: 241, timedMinutes: 241 }, "2027-01-05")).toMatch(/14 h per day/);
    expect(checkLimits(data(), { date: "2027-01-05", minutes: 240 }, "2027-01-05")).toBeNull(); // exactly 14 h
  });

  it("marks sessions logged more than 2 days late", () => {
    expect(isLate(s({ date: "2027-01-01", loggedOn: "2027-01-03" }))).toBe(false);
    expect(isLate(s({ date: "2027-01-01", loggedOn: "2027-01-04" }))).toBe(true);
    expect(isLate(s({ date: "2027-01-01" }))).toBe(false); // older sessions: unknown, not late
  });
});

describe("integrity report", () => {
  it("shows how much was timed, late logs, big claims without a test and unusual days", () => {
    const d = createDefaultData();
    d.settings.availability = [3, 3, 3, 3, 3, 3, 3];
    d.sessions.push(
      s({ id: "a", date: "2027-01-04", minutes: 60, timedMinutes: 60, loggedOn: "2027-01-04" }),
      s({ id: "b", date: "2027-01-04", minutes: 60, loggedOn: "2027-01-09" }), // late
      s({ id: "c", date: "2027-01-05", minutes: 540, timedMinutes: 540, loggedOn: "2027-01-05" }), // 9 h on a 3 h day
      s({ id: "old", date: "2027-01-03", minutes: 600 }) // before the checks: not in the report
    );
    d.topics[0].masteryLog = [{ date: "2027-01-04", value: 9, source: "manual", size: "unit", sessionId: "b" }];
    const r = integrityReport(d, "2027-01-01", "2027-01-31");
    expect(r.sessions).toBe(3);
    expect(r.timedPercent).toBe(Math.round((600 / 660) * 100));
    expect(r.late).toBe(1);
    expect(r.bigClaims).toBe(1);
    expect(r.unusualDays).toEqual(["2027-01-05"]); // the old 10 h day isn't judged
  });
});
