// Automatic checks for the unpredictable rivals and their trash talk. Run with: npm test
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultData } from "../defaults";
import { addDays, weekdayIndex } from "../dates";
import { RIVALS, dayProgress, raceTable, rivalHistory, type RivalId } from "../rivals";
import { dailyTalk } from "../trashTalk";

const START = "2025-01-01";
const END = "2026-12-31"; // two years of rival history

function dataWithSeed(seed: string) {
  const data = createDefaultData();
  data.settings.rivalSeed = seed;
  data.settings.startDate = START;
  return data;
}

/** A rival's long-run share of the free hours. */
function shareOfFree(seed: string, id: RivalId): number {
  const data = dataWithSeed(seed);
  const h = rivalHistory(data, END)[id];
  let studied = 0;
  let free = 0;
  for (let d = START; d <= END; d = addDays(d, 1)) {
    const f = data.settings.availability[weekdayIndex(d)];
    if (f <= 0) continue;
    studied += h.get(d) ?? 0;
    free += f;
  }
  return studied / free;
}

describe("rival levels (certain over time)", () => {
  it("each rival averages close to its level over two years", () => {
    for (const seed of ["alpha", "bravo", "charlie"]) {
      for (const r of RIVALS) {
        expect(Math.abs(shareOfFree(seed, r.id) - r.level)).toBeLessThan(0.12);
      }
    }
  });

  it("is ordered Below < Near < Perfect < Above < Far on average", () => {
    const seeds = ["s1", "s2", "s3", "s4", "s5"];
    const avg = (id: RivalId) => seeds.reduce((s, seed) => s + shareOfFree(seed, id), 0) / seeds.length;
    const shares = RIVALS.map((r) => avg(r.id));
    for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeGreaterThan(shares[i - 1]);
  });
});

describe("rivals are unpredictable day to day", () => {
  const data = dataWithSeed("delta");
  const h = rivalHistory(data, END);
  const plannedDays: string[] = [];
  for (let d = START; d <= END; d = addDays(d, 1)) if (data.settings.availability[weekdayIndex(d)] > 0) plannedDays.push(d);

  it("has off days for every rival", () => {
    for (const r of RIVALS) expect(plannedDays.some((d) => h[r.id].get(d) === 0)).toBe(true);
  });

  it("lets Below Perfect beat Far Above on some days", () => {
    const upsets = plannedDays.filter((d) => (h.below.get(d) ?? 0) > (h.far.get(d) ?? 0)).length;
    expect(upsets / plannedDays.length).toBeGreaterThan(0.05);
  });

  it("varies from day to day (not a flat line)", () => {
    const values = plannedDays.map((d) => h.perfect.get(d) ?? 0);
    expect(new Set(values).size).toBeGreaterThan(20);
  });
});

describe("the secret seed", () => {
  it("gives the same history for the same seed (laptop and phone agree)", () => {
    const a = rivalHistory(dataWithSeed("same"), "2025-03-01").far;
    const b = rivalHistory(dataWithSeed("same"), "2025-03-01").far;
    expect([...a.entries()]).toEqual([...b.entries()]);
  });

  it("gives a different history for a different seed", () => {
    const a = [...rivalHistory(dataWithSeed("one"), "2025-03-01").far.values()];
    const b = [...rivalHistory(dataWithSeed("two"), "2025-03-01").far.values()];
    expect(a).not.toEqual(b);
  });
});

describe("today, live", () => {
  afterEach(() => vi.useRealTimers());

  it("starts the day at zero and builds up", () => {
    const data = dataWithSeed("echo");
    expect(dayProgress(data, "perfect", new Date(2026, 11, 7, 5, 0))).toBe(0); // 5 am
    expect(dayProgress(data, "perfect", new Date(2026, 11, 7, 23, 59))).toBe(1); // end of day
  });

  it("never shows more than the rival's full day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 14, 0));
    const data = dataWithSeed("echo");
    data.settings.startDate = "2026-12-01";
    const table = raceTable(data, 7);
    const full = rivalHistory(data, "2026-12-07");
    for (const r of RIVALS) expect(table.daily[r.id][table.daily[r.id].length - 1] <= (full[r.id].get("2026-12-07") ?? 0)).toBe(true);
  });
});

describe("trash talk", () => {
  it("never repeats: same rival 14 days, any rival 3 days, never the same day", () => {
    const data = dataWithSeed("foxtrot");
    data.settings.startDate = "2026-09-01";
    // Some real study so situations change.
    const calc = data.subjects[0];
    for (let i = 0; i < 60; i += 3) {
      data.sessions.push({ id: `s${i}`, subjectId: calc.id, date: addDays("2026-09-01", i), minutes: 120 });
    }
    const seen: { date: string; text: string; id: string }[] = [];
    for (let i = 0; i < 40; i++) {
      const date = addDays("2026-10-01", i);
      const talk = dailyTalk(data, date);
      expect(new Set(talk.map((t) => t.text)).size).toBe(talk.length); // no duplicates today
      for (const t of talk) {
        expect(t.text).not.toMatch(/\{\w+\}/); // every placeholder filled in
        seen.push({ date, text: t.text, id: t.id });
      }
    }
    // Check repeats by template: numbers differ, so compare text with digits removed.
    const strip = (s: string) => s.replace(/[\d.]+/g, "#");
    for (let i = 0; i < seen.length; i++) {
      for (let j = i + 1; j < seen.length; j++) {
        const gap = (Date.parse(seen[j].date) - Date.parse(seen[i].date)) / 86_400_000;
        if (gap <= 0 || strip(seen[i].text) !== strip(seen[j].text)) continue;
        const sameRival = seen[i].id === seen[j].id;
        if ((sameRival && gap < 14) || gap < 3) {
          throw new Error(`Repeated within ${gap} days (${sameRival ? "same rival" : "two rivals"}): "${seen[i].text}"`);
        }
      }
    }
  });

  it("calls out a skipped day", () => {
    const data = dataWithSeed("golf");
    data.settings.startDate = "2026-11-01";
    data.settings.availability = [3, 3, 3, 3, 3, 3, 3]; // every day planned
    // Nothing logged at all, so every one of these days follows a skipped day.
    const mentions = ["2026-12-05", "2026-12-06", "2026-12-07"]
      .flatMap((d) => dailyTalk(data, d))
      .filter((t) => t.situation === "youSkipped").length;
    expect(mentions).toBeGreaterThanOrEqual(3); // several rivals call it out, but not all of them every day
    expect(mentions).toBeLessThan(15);
  });
});
