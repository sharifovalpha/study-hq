// Automatic checks for rivals' player cards. Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { RIVAL_IDS, rivalLevel } from "../rivals";
import { scoreRivalMonth } from "../rivalCards";

function data(seed = "cards") {
  const d = createDefaultData();
  d.settings.rivalSeed = seed;
  d.settings.startDate = "2025-01-01";
  return d;
}

const MONTHS = ["2025-02", "2025-03", "2025-04", "2025-05", "2025-06", "2025-07", "2025-08", "2025-09", "2025-10", "2025-11"];

describe("rival player cards", () => {
  it("gives the same card every time (laptop and phone agree)", () => {
    const a = scoreRivalMonth(data(), "r2", "2025-06", "2026-01-01");
    const b = scoreRivalMonth(data(), "r2", "2025-06", "2026-01-01");
    expect(a).toEqual(b);
  });

  it("keeps every rating between 1 and 99", () => {
    for (const id of RIVAL_IDS) {
      for (const m of MONTHS) {
        const c = scoreRivalMonth(data(), id, m, "2026-01-01");
        for (const v of [c.overall, ...Object.values(c.parts)]) {
          if (v !== null) {
            expect(v).toBeGreaterThanOrEqual(1);
            expect(v).toBeLessThanOrEqual(99);
          }
        }
      }
    }
  });

  it("rates stronger rivals higher on average over many months", () => {
    const d = data("ranking");
    const avg = (id: (typeof RIVAL_IDS)[number]) =>
      MONTHS.reduce((s, m) => s + (scoreRivalMonth(d, id, m, "2026-01-01").overall ?? 0), 0) / MONTHS.length;
    const weakest = [...RIVAL_IDS].sort((a, b) => rivalLevel("ranking", a) - rivalLevel("ranking", b))[0];
    const strongest = [...RIVAL_IDS].sort((a, b) => rivalLevel("ranking", b) - rivalLevel("ranking", a))[0];
    expect(avg(strongest)).toBeGreaterThan(avg(weakest));
  });

  it("varies from month to month (not a fixed number)", () => {
    const values = new Set(MONTHS.map((m) => scoreRivalMonth(data(), "r1", m, "2026-01-01").overall));
    expect(values.size).toBeGreaterThan(2);
  });

  it("has no card before your start date and no GOL before December 2026", () => {
    expect(scoreRivalMonth(data(), "r1", "2024-12", "2026-01-01").overall).toBeNull();
    expect(scoreRivalMonth(data(), "r1", "2025-06", "2026-01-01").parts.goals).toBeNull();
    const d = data();
    d.settings.startDate = "2026-11-01";
    expect(scoreRivalMonth(d, "r1", "2026-12", "2026-12-20").parts.goals).not.toBeNull();
  });
});
