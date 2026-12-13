// Automatic checks for completing subjects and tracks. Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { scoreMonth } from "../scoring";
import { activeSubjects, expectedDays, isActiveOn, subjectHasData, weeklyTargetOn } from "../subjects";
import { addDays } from "../dates";

function setup() {
  const data = createDefaultData();
  data.settings.startDate = "2026-11-01";
  const airbus = data.subjects.find((s) => s.name === "Business idea")!;
  // Two weeks of real work on Airbus in November.
  for (let i = 0; i < 14; i++) {
    data.sessions.push({ id: `a${i}`, subjectId: airbus.id, date: addDays("2026-11-10", i), minutes: 90 });
  }
  data.tests.push({ id: "t", subjectId: airbus.id, title: "Pitch", date: "2026-11-20", score: 80, maxScore: 100 });
  return { data, airbus };
}

describe("completing a subject", () => {
  it("keeps every hour, test and session (nothing is deleted)", () => {
    const { data, airbus } = setup();
    airbus.completedAt = "2026-12-09";
    expect(data.sessions.filter((s) => s.subjectId === airbus.id).length).toBe(14);
    expect(data.tests.length).toBe(1);
  });

  it("leaves past months' cards exactly as they were", () => {
    const { data, airbus } = setup();
    // Compare the numbers on the card (not the subject details, which now carry the completion date).
    const numbers = () => {
      const c = scoreMonth(data, "2026-11", "2026-12-13");
      return {
        overall: c.overall, parts: c.parts, hours: c.totalHours,
        tracks: c.tracks.map((t) => ({ t: t.trackId, r: t.rating, s: t.subjects.map((x) => [x.subject.id, x.rating, x.parts, x.hours]) }))
      };
    };
    const before = numbers();
    airbus.completedAt = "2026-12-09";
    expect(numbers()).toEqual(before);
  });

  it("stops counting from the completion day (no penalty after it)", () => {
    const { data, airbus } = setup();
    airbus.completedAt = "2026-12-09";
    // Expected days in December: 1st–8th only.
    expect(expectedDays(data, airbus, "2026-12-01", "2026-12-31", "2027-01-05")).toBe(8);
    // Not in January's card at all.
    const jan = scoreMonth(data, "2027-01", "2027-01-20");
    expect(jan.tracks.flatMap((t) => t.subjects).some((s) => s.subject.id === airbus.id)).toBe(false);
    // Still on December's card (it was worked on until the 9th).
    const dec = scoreMonth(data, "2026-12", "2026-12-20");
    expect(dec.tracks.flatMap((t) => t.subjects).some((s) => s.subject.id === airbus.id)).toBe(true);
  });

  it("disappears from the pickers and from weekly targets, and can be reopened", () => {
    const { data, airbus } = setup();
    const target = weeklyTargetOn(data, "2026-12-13");
    airbus.completedAt = "2026-12-09";
    expect(activeSubjects(data, "2026-12-13").some((s) => s.id === airbus.id)).toBe(false);
    expect(weeklyTargetOn(data, "2026-12-13")).toBe(target - airbus.weeklyTargetHours);
    delete airbus.completedAt; // reopen
    expect(isActiveOn(data, airbus, "2026-12-13")).toBe(true);
  });
});

describe("completing a track", () => {
  it("completes all its subjects at once, history kept", () => {
    const { data, airbus } = setup();
    const track = data.tracks.find((t) => t.id === airbus.trackId)!;
    track.completedAt = "2026-12-09";
    expect(isActiveOn(data, airbus, "2026-12-13")).toBe(false);
    expect(isActiveOn(data, airbus, "2026-12-08")).toBe(true);
    expect(data.sessions.length).toBe(14);
  });
});

describe("deleting", () => {
  it("is only possible for subjects with nothing logged", () => {
    const { data, airbus } = setup();
    expect(subjectHasData(data, airbus.id)).toBe(true);
    const empty = data.subjects.find((s) => s.name === "ROS 2")!;
    expect(subjectHasData(data, empty.id)).toBe(false);
    data.topics.find((t) => t.subjectId === empty.id)!.masteryLog.push({ date: "2026-12-01", value: 2 });
    expect(subjectHasData(data, empty.id)).toBe(true); // a mastery rating counts as history too
  });
});
