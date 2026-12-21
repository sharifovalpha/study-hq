import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { planDay, subjectNeeds, updateChoices } from "../nextUp";
import type { AppData } from "../../types";

const DAY = "2027-01-06"; // a Wednesday

function base(): AppData {
  const d = createDefaultData();
  d.settings.startDate = "2026-12-01";
  d.settings.availability = [3, 3, 3, 3, 3, 3, 3]; // 3 h free every day
  return d;
}
const subject = (d: AppData, name: string) => d.subjects.find((s) => s.name === name)!;

describe("what to do now / today's plan", () => {
  it("fills today's free time with 50-min blocks, minus what you already studied", () => {
    const d = base();
    const any = d.subjects[0];
    d.sessions.push({ id: "s", subjectId: any.id, date: DAY, minutes: 60 });
    const plan = planDay(d, DAY);
    expect(plan.freeMinutes).toBe(180);
    expect(plan.leftMinutes).toBe(120);
    expect(plan.blocks.map((b) => b.minutes)).toEqual([50, 50, 20]);
  });

  it("puts a subject with a close deadline first, with the reason", () => {
    const d = base();
    const calc = subject(d, "Calculus");
    d.deadlines.push({ id: "dl", title: "Problem sheet 5", subjectId: calc.id, dueDate: "2027-01-07", estimatedHours: 4 });
    const top = subjectNeeds(d, DAY)[0];
    expect(top.subjectId).toBe(calc.id);
    expect(top.reasons.join()).toContain('"Problem sheet 5" due tomorrow');
    expect(planDay(d, DAY).blocks[0].subjectId).toBe(calc.id);
  });

  it("ranks a subject behind on its weekly target above one that met it", () => {
    const d = base();
    const [a, b] = d.subjects;
    a.weeklyTargetHours = 5;
    b.weeklyTargetHours = 5;
    d.tracks.forEach((t) => (t.weight = 1));
    d.sessions.push({ id: "met", subjectId: b.id, date: "2027-01-04", minutes: 300 }); // b: 5 of 5 h
    const needs = subjectNeeds(d, DAY);
    expect(needs.findIndex((n) => n.subjectId === a.id)).toBeLessThan(needs.findIndex((n) => n.subjectId === b.id));
    expect(needs.find((n) => n.subjectId === a.id)!.reasons).toContain("0 of 5 h this week");
  });

  it("suggests the weakest / stalest topic and says why", () => {
    const d = base();
    const calc = subject(d, "Calculus");
    const [t1, t2] = d.topics.filter((t) => t.subjectId === calc.id);
    t1.masteryLog = [{ date: "2027-01-05", value: 9, source: "test" }];
    t2.masteryLog = [{ date: "2026-12-20", value: 3, source: "manual" }];
    const n = subjectNeeds(d, DAY).find((x) => x.subjectId === calc.id)!;
    expect(n.topicId).toBe(t2.id);
    expect(n.reasons.join()).toContain(`${t2.name}: mastery 3, last studied 17 days ago`);
  });

  it("flags goals behind pace", () => {
    const d = base();
    const calc = subject(d, "Calculus");
    d.goals.push({ id: "g", title: "20 h Calculus", subjectId: calc.id, metric: "hours", target: 20, startDate: "2027-01-01", deadline: "2027-01-11" });
    const n = subjectNeeds(d, DAY).find((x) => x.subjectId === calc.id)!;
    expect(n.reasons.some((r) => r.startsWith('Goal "20 h Calculus"') && r.endsWith("behind pace"))).toBe(true);
  });

  it("lets YOU decide: picks go first, skips are left out", () => {
    const d = base();
    const [a, b] = d.subjects;
    updateChoices(d, (c) => { c.picks.push({ subjectId: b.id, minutes: 60 }); c.skips.push(a.id); }, DAY);
    const plan = planDay(d, DAY);
    expect(plan.blocks[0]).toMatchObject({ subjectId: b.id, kind: "pick", minutes: 50 });
    expect(plan.blocks[1]).toMatchObject({ subjectId: b.id, kind: "pick", minutes: 10 });
    expect(plan.blocks.some((x) => x.subjectId === a.id)).toBe(false);
    expect(plan.blocks.reduce((n, x) => n + x.minutes, 0)).toBe(180);
    // Studying the pick uses it up.
    d.sessions.push({ id: "s", subjectId: b.id, date: DAY, minutes: 60 });
    expect(planDay(d, DAY).blocks.some((x) => x.kind === "pick")).toBe(false);
  });

  it("uses your time override for today only", () => {
    const d = base();
    updateChoices(d, (c) => { c.minutes = 60; }, DAY);
    expect(planDay(d, DAY).freeMinutes).toBe(60);
    expect(planDay(d, "2027-01-07").freeMinutes).toBe(180); // tomorrow: back to Plan's hours
  });

  it("rotates subjects instead of planning one subject all day", () => {
    const d = base();
    d.settings.availability = [5, 5, 5, 5, 5, 5, 5];
    const subjects = new Set(planDay(d, DAY).blocks.map((b) => b.subjectId));
    expect(subjects.size).toBeGreaterThan(1);
  });
});
