// Automatic checks for session-based tests, mastery and the new scoring. Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import {
  deleteSession, logSession, masteryOn, percentToMastery, validateSession, weightedTestAverage, type SessionInput
} from "../sessions";
import { scoreMonth } from "../scoring";
import { findTopic } from "../topics";

function setup() {
  const data = createDefaultData();
  data.settings.startDate = "2026-11-01";
  const calc = data.subjects.find((s) => s.name === "Calculus")!;
  const base: SessionInput = {
    subjectId: calc.id, topicText: "Integration", date: "2026-12-01", minutes: 60,
    testPercent: null, manualMastery: null
  };
  return { data, calc, base };
}

describe("validateSession", () => {
  it("requires a topic", () => {
    const { base } = setup();
    expect(validateSession({ ...base, topicText: " ", manualMastery: 3 })).toMatch(/topic/);
  });
  it("requires mastery when there is no test", () => {
    const { base } = setup();
    expect(validateSession(base)).toMatch(/mastery/);
  });
  it("does not ask for mastery when there is a test", () => {
    const { base } = setup();
    expect(validateSession({ ...base, testPercent: 80 })).toBeNull();
  });
  it("rejects impossible percentages", () => {
    const { base } = setup();
    expect(validateSession({ ...base, testPercent: 120 })).toMatch(/0 to 100/);
  });
});

describe("weighting and conversion", () => {
  it("weights tests by session minutes (90% × 120 min + 60% × 30 min = 84%)", () => {
    const { data, base } = setup();
    logSession(data, { ...base, minutes: 120, testPercent: 90 });
    logSession(data, { ...base, minutes: 30, testPercent: 60 });
    expect(weightedTestAverage(data, data.tests)).toBeCloseTo(84);
  });
  it("converts % to mastery: rounded to the nearest 10 (0–10 scale, at least 1)", () => {
    expect([100, 95, 90, 89.9, 85, 75, 74, 60, 59, 40, 39, 0].map(percentToMastery)).toEqual([10, 10, 9, 9, 9, 8, 7, 6, 6, 4, 4, 1]);
  });
});

describe("automatic mastery", () => {
  it("is set from the test, ignoring any manual pick", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, testPercent: 92, manualMastery: 1 });
    const topic = findTopic(data, calc.id, "Integration")!;
    expect(topic.mastery).toBe(9); // 92% → 9
    expect(topic.masteryLog.slice(-1)[0].source).toBe("test");
  });

  it("uses only the last 3 tests on the topic, weighted by minutes", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, date: "2026-12-01", testPercent: 10 }); // old, should drop out
    logSession(data, { ...base, date: "2026-12-02", testPercent: 80 });
    logSession(data, { ...base, date: "2026-12-03", testPercent: 80 });
    logSession(data, { ...base, date: "2026-12-04", testPercent: 80 });
    expect(findTopic(data, calc.id, "Integration")!.mastery).toBe(8); // 80% → 8, the 10% no longer counts
  });

  it("uses your own pick when there is no test", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, manualMastery: 2 });
    const topic = findTopic(data, calc.id, "Integration")!;
    expect(topic.mastery).toBe(2);
    expect(topic.masteryLog.slice(-1)[0].source).toBe("manual");
  });

  it("creates a new topic when needed", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, topicText: "Taylor series", testPercent: 65 });
    expect(findTopic(data, calc.id, "taylor series")!.mastery).toBe(7); // 65% → 7
  });
});

describe("deleteSession", () => {
  it("removes its test and rating and restores the previous level", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, date: "2026-12-01", manualMastery: 2 });
    const id = logSession(data, { ...base, date: "2026-12-02", testPercent: 95 });
    expect(findTopic(data, calc.id, "Integration")!.mastery).toBe(10); // 95% → 10
    deleteSession(data, id);
    expect(findTopic(data, calc.id, "Integration")!.mastery).toBe(2);
    expect(data.tests.length).toBe(0);
    expect(data.sessions.length).toBe(1);
  });
});

describe("back-dated sessions", () => {
  it("place their rating by date, not by when you typed it", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, date: "2026-12-05", manualMastery: 4 });
    logSession(data, { ...base, date: "2026-12-02", manualMastery: 1 }); // logged later, but for an earlier day
    const topic = findTopic(data, calc.id, "Integration")!;
    expect(topic.mastery).toBe(4);
    expect(masteryOn(topic, "2026-12-03")).toBe(1);
  });
});

describe("scoring rules", () => {
  it("leaves November (old rules) exactly as before: simple average, no goals", () => {
    const { data, calc } = setup();
    data.tests.push(
      { id: "a", subjectId: calc.id, title: "Old", date: "2026-11-10", score: 16, maxScore: 20 }, // 80%
      { id: "b", subjectId: calc.id, title: "Old", date: "2026-11-20", score: 12, maxScore: 20 } // 60%
    );
    data.goals.push({ id: "g", title: "x", metric: "hours", target: 100, startDate: "2026-11-01", deadline: "2026-11-30" });
    const card = scoreMonth(data, "2026-11", "2026-12-05");
    const s = card.tracks.flatMap((t) => t.subjects).find((x) => x.subject.id === calc.id)!;
    expect(card.rules).toBe("v1");
    expect(s.parts.results).toBeCloseTo(70);
    expect(s.parts.goals).toBeNull();
  });

  it("uses minute weighting and goals from December", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, minutes: 120, timedMinutes: 120, testPercent: 90 });
    logSession(data, { ...base, minutes: 30, timedMinutes: 30, testPercent: 60 });
    // On pace: 10-day goal, 5 days in, half done (hours goal of 5 h; 2.5 h logged above).
    data.goals.push({ id: "g", title: "x", subjectId: calc.id, metric: "hours", target: 5, startDate: "2026-12-01", deadline: "2026-12-11" });
    const card = scoreMonth(data, "2026-12", "2026-12-06");
    const s = card.tracks.flatMap((t) => t.subjects).find((x) => x.subject.id === calc.id)!;
    expect(card.rules).toBe("v2");
    expect(s.parts.results).toBeCloseTo(84);
    expect(s.parts.goals).toBeCloseTo(100);
  });

  it("gives partial credit for a missed goal", () => {
    const { data, calc, base } = setup();
    logSession(data, { ...base, minutes: 180, timedMinutes: 180, manualMastery: 3 }); // timed: 3 h of a 5 h goal = 60%
    data.goals.push({ id: "g", title: "x", subjectId: calc.id, metric: "hours", target: 5, startDate: "2026-12-01", deadline: "2026-12-03" });
    const s = scoreMonth(data, "2026-12", "2026-12-06").tracks.flatMap((t) => t.subjects).find((x) => x.subject.id === calc.id)!;
    expect(s.parts.goals).toBeCloseTo(60);
  });
});
