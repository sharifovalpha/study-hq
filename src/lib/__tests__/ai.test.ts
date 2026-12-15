// Automatic checks for the AI helper (the parts that run in the app). Run with: npm test
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultData } from "../defaults";
import { aiLineFor, aiRivals, raceFacts, studyingNow, suggestedPersona } from "../ai";
import { addDays } from "../dates";

afterEach(() => vi.useRealTimers());

function setup() {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 15, 18, 0));
  const data = createDefaultData();
  data.settings.rivalSeed = "facts";
  data.settings.startDate = "2026-11-20";
  data.settings.raceName = "Alpha";
  data.settings.rivalNames = { r1: "Einstein" };
  for (let i = 1; i <= 6; i++) data.sessions.push({ id: `s${i}`, subjectId: data.subjects[0].id, date: addDays("2026-12-15", -i), minutes: 60 });
  return data;
}

describe("race facts sent to the AI", () => {
  it("describe the race with real numbers and names", () => {
    const facts = raceFacts(setup(), "r1");
    expect(facts).toContain("Alpha studied 6 h");
    expect(facts).toContain("Einstein studied");
    expect(facts).toMatch(/Yesterday: Alpha 1 h, Einstein [\d.]+ h/);
  });

  it("never mention a rival's level", () => {
    const facts = raceFacts(setup(), "r1");
    expect(facts).not.toMatch(/level|perfect|above|below|%/i);
  });
});

describe("personas", () => {
  it("suggests personalities for the well-known names", () => {
    expect(suggestedPersona("Einstein")).toMatch(/physicist/);
    expect(suggestedPersona("Musk")).toMatch(/first principles/);
    expect(suggestedPersona("Demis")).toMatch(/chess/);
    expect(suggestedPersona("Dario")).toMatch(/calibrated/);
    expect(suggestedPersona("Rival 3")).toBeNull();
  });

  it("only uses AI for rivals where you switched it on", () => {
    const data = setup();
    data.settings.personas = { r1: { ai: true, description: "x" }, r2: { ai: false, description: "y" } };
    expect(aiRivals(data)).toEqual(["r1"]);
    data.aiTalk = { date: "2026-12-15", lines: { r1: "AI line", r2: "should not show" } };
    expect(aiLineFor(data, "r1")).toBe("AI line");
    expect(aiLineFor(data, "r2")).toBeNull(); // AI off: built-in lines
    data.aiTalk.date = "2026-12-14";
    expect(aiLineFor(data, "r1")).toBeNull(); // yesterday's AI line isn't reused
  });

  it("tells the AI only the subjects still in progress", () => {
    const data = setup();
    const airbus = data.subjects.find((s) => s.name === "Business idea")!;
    airbus.completedAt = "2026-12-09";
    expect(studyingNow(data)).toContain("Calculus");
    expect(studyingNow(data)).not.toContain("Business idea");
  });
});
