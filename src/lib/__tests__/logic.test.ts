import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { scoreMonth, weightedAverage } from "../scoring";
import { simulateRace, step } from "../rivals";
import { addDays } from "../dates";

describe("scoring", () => {
  it("skips missing parts instead of counting them as zero", () => {
    expect(weightedAverage([{ value: 80, weight: 0.4 }, { value: null, weight: 0.6 }])).toBe(80);
  });

  it("scores a subject from tests, hours and mastery", () => {
    const data = createDefaultData();
    const calc = data.subjects.find((s) => s.name === "Calculus")!;
    data.tests.push({ id: "t", subjectId: calc.id, title: "Quiz", date: "2026-11-10", score: 18, maxScore: 20 });
    for (let d = 1; d <= 30; d++) {
      data.sessions.push({ id: "s" + d, subjectId: calc.id, date: `2026-11-${String(d).padStart(2, "0")}`, minutes: 60 });
    }
    const card = scoreMonth(data, "2026-11", "2026-11-30");
    const s = card.tracks.flatMap((t) => t.subjects).find((x) => x.subject.id === calc.id)!;
    expect(s.parts.results).toBeCloseTo(90);
    expect(s.parts.consistency).toBe(100); // 30h vs 5h/week target
    expect(s.rating).toBeGreaterThan(60);
    expect(card.overall).not.toBeNull();
  });
});

describe("fair start", () => {
  it("does not punish days before the start date or unrated topics", () => {
    const data = createDefaultData();
    data.settings.startDate = "2026-11-28";
    const calc = data.subjects.find((s) => s.name === "Calculus")!;
    data.sessions.push({ id: "s", subjectId: calc.id, date: "2026-11-28", minutes: 60 });
    const s = scoreMonth(data, "2026-11", "2026-11-28").tracks.flatMap((t) => t.subjects).find((x) => x.subject.id === calc.id)!;
    expect(s.parts.mastery).toBeNull();
    expect(s.parts.consistency).toBe(100); // 1 h on day one beats 5 h/week ÷ 7
  });
});

describe("unfinished today", () => {
  it("has no rating on day one before any study", () => {
    const data = createDefaultData();
    data.settings.startDate = "2026-11-28";
    expect(scoreMonth(data, "2026-11", "2026-11-28").overall).toBeNull();
  });
});

describe("rivals", () => {
  it("learning slows down near the top", () => {
    expect(step(90, 1) - 90).toBeLessThan(step(30, 1) - 30);
  });

  it("orders rivals sensibly after a year", () => {
    const data = createDefaultData();
    data.settings.startDate = "2026-01-01";
    const race = simulateRace(data, 0, addDays("2026-01-01", 365));
    const last = race.rows[race.rows.length - 1];
    console.log("after 1 year:", Object.fromEntries(Object.entries(last).map(([k, v]) => [k, typeof v === "number" ? v.toFixed(1) : v])));
    expect(last.perfect).toBeGreaterThan(last.inconsistent);
    expect(last.inconsistent).toBeGreaterThan(last.quitter);
    expect(last.quitter).toBeGreaterThan(last.zero);
    expect(last.you).toBeCloseTo(last.zero, 0); // logged nothing = Zero You
  });
});
