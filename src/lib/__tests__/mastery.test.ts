// The move from a 0–5 to a 0–10 mastery scale. Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { tidyData } from "../topics";
import { scoreMonth } from "../scoring";
import type { AppData } from "../../types";

/** Data as it looked on the old 0–5 scale (no masteryScale setting yet). */
function oldScaleData(): AppData {
  const data = createDefaultData();
  delete data.settings.masteryScale;
  data.settings.startDate = "2026-11-01";
  const calcTopics = data.topics.filter((t) => t.subjectId === data.subjects[0].id);
  calcTopics[0].masteryLog = [{ date: "2026-11-10", value: 3, source: "manual" }];
  calcTopics[0].mastery = 3;
  calcTopics[1].masteryLog = [{ date: "2026-12-02", value: 5, source: "test" }];
  calcTopics[1].mastery = 5;
  data.goals.push({ id: "g", title: "Mastery 4/5", metric: "mastery", target: 4, startDate: "2026-12-01", deadline: "2026-12-31" });
  return data;
}

describe("0–5 → 0–10 conversion", () => {
  it("doubles every rating and mastery goal, once", () => {
    const tidy = tidyData(oldScaleData());
    const rated = tidy.topics.filter((t) => t.masteryLog.length > 0);
    expect(rated.map((t) => t.mastery)).toEqual([6, 10]);
    expect(rated.map((t) => t.masteryLog[0].value)).toEqual([6, 10]);
    expect(tidy.goals[0].target).toBe(8);
    expect(tidy.settings.masteryScale).toBe(10);
    // Running it again changes nothing.
    const again = tidyData(tidy);
    expect(again.topics.filter((t) => t.masteryLog.length > 0).map((t) => t.mastery)).toEqual([6, 10]);
    expect(again.goals[0].target).toBe(8);
  });

  it("keeps every score exactly the same (3/5 = 6/10 = 60%)", () => {
    const old = oldScaleData();
    // Score the old data with the old meaning: level × 20 = level/5 as a %.
    // On the new scale the same topics are level × 10 – the same percentages.
    const before = scoreMonth({ ...old, topics: old.topics.map((t) => ({ ...t, masteryLog: t.masteryLog.map((e) => ({ ...e, value: e.value * 2 })) })) }, "2026-11", "2026-12-15");
    const after = scoreMonth(tidyData(old), "2026-11", "2026-12-15");
    expect(after.parts.mastery).toBe(before.parts.mastery);
    expect(after.overall).toBe(before.overall);
    // And concretely: Calculus has 5 topics, one at 6/10 by November → 12% average mastery.
    const calc = after.tracks.flatMap((t) => t.subjects)[0];
    expect(Math.round(calc.parts.mastery!)).toBe(12);
  });

  it("starts new accounts on the 10-point scale (no conversion)", () => {
    const fresh = createDefaultData();
    expect(fresh.settings.masteryScale).toBe(10);
    fresh.topics[0].masteryLog = [{ date: "2026-12-01", value: 7 }];
    expect(tidyData(fresh).topics[0].masteryLog[0].value).toBe(7);
  });
});
