// Automatic checks for the unpredictable rivals and their trash talk. Run with: npm test
import { FAIR_POINTS_FROM, TOPIC_SIZES, levelPoints, setTopicSize, sizeMultiplier, sizeOn } from "../mastery";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDefaultData } from "../defaults";
import { addDays, weekdayIndex } from "../dates";
import {
  BASE_MASTERY_PER_HOUR, RIVAL_IDS, dayProgress, personName, raceTable, rivalEfficiency, rivalHistory, rivalLevel,
  yourMasteryGains, type RivalId
} from "../rivals";
import { tidyData } from "../topics";
import { allComebackLines, allLines, comebacks, dailyTalk } from "../trashTalk";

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
      for (const id of RIVAL_IDS) {
        expect(Math.abs(shareOfFree(seed, id) - rivalLevel(seed, id))).toBeLessThan(0.12);
      }
    }
  });

  it("ranks rivals by their secret level over time", () => {
    for (const seed of ["s1", "s2", "s3"]) {
      const byLevel = [...RIVAL_IDS].sort((a, b) => rivalLevel(seed, a) - rivalLevel(seed, b));
      const shares = byLevel.map((id) => shareOfFree(seed, id));
      for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeGreaterThan(shares[i - 1]);
    }
  });
});

describe("rivals are unpredictable day to day", () => {
  const data = dataWithSeed("delta");
  const h = rivalHistory(data, END);
  const weakest = [...RIVAL_IDS].sort((a, b) => rivalLevel("delta", a) - rivalLevel("delta", b))[0];
  const strongest = [...RIVAL_IDS].sort((a, b) => rivalLevel("delta", b) - rivalLevel("delta", a))[0];
  const plannedDays: string[] = [];
  for (let d = START; d <= END; d = addDays(d, 1)) if (data.settings.availability[weekdayIndex(d)] > 0) plannedDays.push(d);

  it("has off days for every rival", () => {
    for (const id of RIVAL_IDS) expect(plannedDays.some((d) => h[id].get(d) === 0)).toBe(true);
  });

  it("lets the weakest rival beat the strongest on some days", () => {
    const upsets = plannedDays.filter((d) => (h[weakest].get(d) ?? 0) > (h[strongest].get(d) ?? 0)).length;
    expect(upsets / plannedDays.length).toBeGreaterThan(0.05);
  });

  it("varies from day to day (not a flat line)", () => {
    const values = plannedDays.map((d) => h.r3.get(d) ?? 0);
    expect(new Set(values).size).toBeGreaterThan(20);
  });
});

describe("the secret seed", () => {
  it("gives the same history for the same seed (laptop and phone agree)", () => {
    const a = rivalHistory(dataWithSeed("same"), "2025-03-01").r1;
    const b = rivalHistory(dataWithSeed("same"), "2025-03-01").r1;
    expect([...a.entries()]).toEqual([...b.entries()]);
  });

  it("gives a different history for a different seed", () => {
    const a = [...rivalHistory(dataWithSeed("one"), "2025-03-01").r1.values()];
    const b = [...rivalHistory(dataWithSeed("two"), "2025-03-01").r1.values()];
    expect(a).not.toEqual(b);
  });
});

describe("today, live", () => {
  afterEach(() => vi.useRealTimers());

  it("starts the day at zero and builds up", () => {
    const data = dataWithSeed("echo");
    expect(dayProgress(data, "r3", new Date(2026, 11, 7, 5, 0))).toBe(0); // 5 am
    expect(dayProgress(data, "r3", new Date(2026, 11, 7, 23, 59))).toBe(1); // end of day
  });

  it("never shows more than the rival's full day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 7, 14, 0));
    const data = dataWithSeed("echo");
    data.settings.startDate = "2026-12-01";
    const table = raceTable(data, 7);
    const full = rivalHistory(data, "2026-12-07");
    for (const id of RIVAL_IDS) expect(table.daily[id][table.daily[id].length - 1] <= (full[id].get("2026-12-07") ?? 0)).toBe(true);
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

describe("levels stay secret", () => {
  it("every account gets all five levels, in its own secret order", () => {
    const order = (seed: string) => RIVAL_IDS.map((id) => rivalLevel(seed, id));
    for (const seed of ["k1", "k2", "k3"]) expect([...order(seed)].sort()).toEqual([0.7, 0.9, 1, 1.1, 1.3]);
    const orders = new Set(["k1", "k2", "k3", "k4", "k5", "k6"].map((s) => order(s).join(",")));
    expect(orders.size).toBeGreaterThan(1); // not the same order for everyone
  });

  it("uses neutral default names, or the names you choose", () => {
    const data = dataWithSeed("names");
    expect(RIVAL_IDS.map((id) => personName(data, id))).toEqual(["Rival 1", "Rival 2", "Rival 3", "Rival 4", "Rival 5"]);
    data.settings.rivalNames = { r2: "Night Owl" };
    expect(personName(data, "r2")).toBe("Night Owl");
  });

  it("never mentions levels in trash talk", () => {
    const data = dataWithSeed("quiet");
    data.settings.startDate = "2026-10-01";
    for (let i = 0; i < 30; i++) {
      for (const t of dailyTalk(data, addDays("2026-10-01", i))) {
        expect(t.text).not.toMatch(/%|perfect|above|below|level/i);
      }
    }
  });

  it("reshuffles older rivals once and keeps only your own photo", () => {
    const data = dataWithSeed("old-seed");
    delete data.settings.rivalsVersion;
    data.settings.photos = { you: "me.jpg", r1: "rival.jpg" };
    const tidy = tidyData(data);
    expect(tidy.settings.rivalSeed).not.toBe("old-seed");
    expect(tidy.settings.photos).toEqual({ you: "me.jpg" });
    expect(tidy.settings.rivalsVersion).toBe(2);
    // Running it again changes nothing (it only happens once).
    expect(tidyData(tidy).settings.rivalSeed).toBe(tidy.settings.rivalSeed);
  });
});

describe("mastery and efficiency race", () => {
  it("keeps ratings before the new rules on the old points (size ignored)", () => {
    const data = dataWithSeed("m");
    const t = data.topics[0];
    t.size = "huge"; // must NOT affect old ratings
    t.masteryLog = [
      { date: "2026-12-01", value: 2, source: "manual" }, // 0 → 2, self-rated: +1
      { date: "2026-12-02", value: 4, source: "test" }, //   2 → 4, test: +2
      { date: "2026-12-03", value: 3, source: "test" } //    4 → 3, test: −1
    ];
    const gains = yourMasteryGains(data);
    expect(gains.get("2026-12-01")).toBeCloseTo(1);
    expect(gains.get("2026-12-02")).toBeCloseTo(2);
    expect(gains.get("2026-12-03")).toBeCloseTo(-1);
  });

  it("uses the new points from 20 Dec 2026: tests fully, self-ratings at half", () => {
    const data = dataWithSeed("m2");
    const t = data.topics[0];
    t.masteryLog = [
      { date: "2026-12-20", value: 2, source: "manual" },
      { date: "2026-12-21", value: 4, source: "test" },
      { date: "2026-12-22", value: 3, source: "test" }
    ];
    const gains = yourMasteryGains(data);
    expect(FAIR_POINTS_FROM).toBe("2026-12-20");
    expect(gains.get("2026-12-20")).toBeCloseTo(levelPoints(2) * 0.5);
    expect(gains.get("2026-12-21")).toBeCloseTo(levelPoints(4) - levelPoints(2));
    expect(gains.get("2026-12-22")).toBeCloseTo(levelPoints(3) - levelPoints(4));
  });

  it("applies a size change only from its date, never to earlier points", () => {
    const data = dataWithSeed("sz");
    const t = data.topics[0];
    t.masteryLog = [
      { date: "2026-12-21", value: 5, source: "test" },
      { date: "2027-01-10", value: 10, source: "test" }
    ];
    const before = yourMasteryGains(data).get("2026-12-21")!;
    setTopicSize(t, "huge", "2027-01-05");
    const gains = yourMasteryGains(data);
    expect(gains.get("2026-12-21")).toBeCloseTo(before); // unchanged
    expect(gains.get("2027-01-10")).toBeCloseTo((levelPoints(10) - levelPoints(5)) * 4);
    expect(sizeOn(t, "2027-01-04")).toBe("medium");
    expect(sizeOn(t, "2027-01-05")).toBe("huge");
    // A topic with no ratings yet just gets a new starting size.
    const fresh = data.topics[1];
    fresh.masteryLog = [];
    setTopicSize(fresh, "large", "2027-02-01");
    expect(fresh.size).toBe("large");
    expect(fresh.sizeChanges).toBeUndefined();
  });

  it("makes higher levels worth more, with 0 → 10 still worth exactly 10", () => {
    expect(levelPoints(0)).toBe(0);
    expect(levelPoints(10)).toBeCloseTo(10);
    expect(levelPoints(1)).toBeCloseTo(0.5); //              first step
    expect(levelPoints(10) - levelPoints(9)).toBeCloseTo(1.5); // last step
    for (let k = 2; k <= 10; k++) {
      // each step is worth more than the one before
      expect(levelPoints(k) - levelPoints(k - 1)).toBeGreaterThan(levelPoints(k - 1) - levelPoints(k - 2));
    }
  });

  it("scales points by topic size (missing size = Medium)", () => {
    expect(sizeMultiplier(undefined)).toBe(1);
    expect(TOPIC_SIZES.map((z) => sizeMultiplier(z.id))).toEqual([0.5, 1, 2, 4]);
    const data = dataWithSeed("size");
    const [a, b] = data.topics;
    a.size = "huge";
    a.masteryLog = [{ date: "2026-12-21", value: 10, source: "test" }];
    b.size = "small";
    b.masteryLog = [{ date: "2026-12-22", value: 10, source: "test" }];
    const gains = yourMasteryGains(data);
    expect(gains.get("2026-12-21")).toBeCloseTo(40);
    expect(gains.get("2026-12-22")).toBeCloseTo(5);
  });

  it("no longer calls 5 h on a huge topic far less efficient than 20 min on a small one", () => {
    // Same result (0 → 10 by test) on both; efficiency = points per hour.
    const huge = (levelPoints(10) * sizeMultiplier("huge")) / 5; //   40 pts / 5 h   = 8 pts/h
    const small = (levelPoints(10) * sizeMultiplier("small")) / (20 / 60); // 5 pts / ⅓ h = 15 pts/h
    // Before: 2 vs 30 pts/h (15× apart). Now 8 vs 15 pts/h: the quick learner
    // still scores a bit higher, but the big topic is no longer crushed.
    expect(small / huge).toBeLessThan(2);
  });

  it("shuffles efficiency separately from hours (no single 'best' rival)", () => {
    // For some accounts, the rival with the most hours is NOT the most efficient.
    const differs = ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"].some((seed) => {
      const mostHours = [...RIVAL_IDS].sort((a, b) => rivalLevel(seed, b) - rivalLevel(seed, a))[0];
      const mostEfficient = [...RIVAL_IDS].sort((a, b) => rivalEfficiency(seed, b) - rivalEfficiency(seed, a))[0];
      return mostHours !== mostEfficient;
    });
    expect(differs).toBe(true);
    for (const seed of ["e1", "e2"]) {
      expect(RIVAL_IDS.map((id) => rivalEfficiency(seed, id)).sort()).toEqual([0.75, 0.9, 1, 1.15, 1.35]);
    }
  });

  it("works out each rival's efficiency close to its secret level over time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    const data = dataWithSeed("eff");
    data.settings.startDate = "2026-01-01";
    const table = raceTable(data, 365);
    for (const id of RIVAL_IDS) {
      const eff = table.efficiency[id][table.efficiency[id].length - 1]!;
      expect(Math.abs(eff - BASE_MASTERY_PER_HOUR * rivalEfficiency("eff", id))).toBeLessThan(0.05);
    }
    vi.useRealTimers();
  });
});

describe("trash talk about mastery and efficiency", () => {
  it("never uses level words anywhere in the bank", () => {
    for (const line of allLines()) expect(line).not.toMatch(/%|perfect|above|below|level/i);
  });

  it("talks about mastery when you learn a lot on few hours", () => {
    const data = dataWithSeed("smart");
    data.settings.startDate = "2026-11-01";
    const calc = data.subjects[0];
    const topic = data.topics.find((t) => t.subjectId === calc.id)!;
    // Short daily sessions, but a big test-based mastery jump each week.
    for (let i = 0; i < 36; i++) {
      const date = addDays("2026-11-01", i);
      data.sessions.push({ id: `s${i}`, subjectId: calc.id, topicId: topic.id, date, minutes: 30 });
    }
    for (let w = 0; w < 5; w++) topic.masteryLog.push({ date: addDays("2026-11-03", w * 7), value: 2 + 2 * w, source: "test" }); // 0–10 scale
    const topics = new Set<string>();
    for (let i = 10; i < 36; i++) for (const t of dailyTalk(data, addDays("2026-11-01", i))) topics.add(t.situation);
    const masteryTalk = ["masteryAhead", "youMasteryAhead", "efficiencyAhead", "youMoreEfficient", "lessHoursMoreMastery", "moreHoursLessMastery"];
    expect(masteryTalk.some((s) => topics.has(s as never))).toBe(true);
    expect(topics.has("lessHoursMoreMastery") || topics.has("youMoreEfficient")).toBe(true);
  });
});

describe("your daily trash talk", () => {
  it("never uses level words in any comeback", () => {
    for (const line of allComebackLines()) expect(line).not.toMatch(/%|perfect|above|below|level/i);
  });

  it("answers based on the race: a rival far ahead on hours throws it back at you", () => {
    const data = dataWithSeed("comeback");
    data.settings.startDate = "2026-11-01"; // you logged nothing: every rival is ahead
    const talks = RIVAL_IDS.map((id, i) => ({ id: `t${i}`, date: "2026-12-07", rivalId: id, text: "Catch me if you can" }));
    const replies = comebacks(data, talks);
    for (const t of talks) {
      const r = replies.get(t.id)!;
      expect(["hoursAhead", "masteryAhead"]).toContain(r.kind);
      expect(r.text).not.toMatch(/\{\w+\}/); // placeholders filled in
    }
  });

  it("admits it when you're ahead", () => {
    const data = dataWithSeed("comeback2");
    data.settings.startDate = "2026-11-01";
    data.settings.availability = [1, 1, 1, 1, 1, 1, 1]; // rivals have little free time to use
    for (let i = 1; i <= 7; i++) data.sessions.push({ id: `s${i}`, subjectId: data.subjects[0].id, date: addDays("2026-12-07", -i), minutes: 300 });
    const reply = comebacks(data, [{ id: "x", date: "2026-12-07", rivalId: "r1", text: "Too slow" }]).get("x")!;
    expect(["youHoursAhead", "youMasteryAhead", "youMoreEfficient", "masteryAhead", "moreEfficient"]).toContain(reply.kind);
    expect(reply.kind).not.toBe("hoursAhead");
  });

  it("gives the same reply every time, even after you edit your text", () => {
    const data = dataWithSeed("stable");
    data.settings.startDate = "2026-11-01";
    const a = comebacks(data, [{ id: "same", date: "2026-12-07", rivalId: "r2", text: "First version" }]).get("same");
    const b = comebacks(data, [{ id: "same", date: "2026-12-07", rivalId: "r2", text: "Edited version" }]).get("same");
    expect(a).toEqual(b);
  });
});
