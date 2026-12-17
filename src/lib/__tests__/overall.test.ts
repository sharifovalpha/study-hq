// Automatic checks for the new Overall (from December 2026). Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { scoreMonth } from "../scoring";
import { addDays } from "../dates";

/** Only Calculus and Linear Algebra have targets (5 h/week each); everything else is set to 0. */
function setup() {
  const data = createDefaultData();
  data.settings.startDate = "2026-11-01";
  const calc = data.subjects.find((s) => s.name === "Calculus")!;
  const la = data.subjects.find((s) => s.name === "Linear Algebra")!;
  for (const s of data.subjects) s.weeklyTargetHours = s === calc || s === la ? 5 : 0;
  return { data, calc, la };
}

/** Study `minutes` of a subject every day from 1 to 14 December. */
function studyDaily(data: ReturnType<typeof setup>["data"], subjectId: string, minutes: number) {
  for (let i = 0; i < 14; i++) {
    data.sessions.push({ id: `${subjectId}-${i}`, subjectId, date: addDays("2026-12-01", i), minutes });
  }
}

const DEC = "2026-12";
const NOW = "2026-12-15"; // 14 finished days → each 5 h/week target expects 10 h

describe("consistency counts all your hours together", () => {
  it("lets extra hours in one subject cover another (with the 30% safety net)", () => {
    const { data, calc } = setup();
    studyDaily(data, calc.id, 86); // ~20 h of Calculus, 0 h of Linear Algebra
    const card = scoreMonth(data, DEC, NOW);
    // Pooled: 20 h ÷ 20 h = 100%. Safety net: Calculus 100%, Linear Algebra 0% → 50%.
    // CON = 0.7 × 100 + 0.3 × 50 = 85 (the old per-subject average would be 50).
    expect(card.parts.consistency).toBe(85);
  });

  it("never goes above 100%", () => {
    const { data, calc, la } = setup();
    studyDaily(data, calc.id, 300);
    studyDaily(data, la.id, 300);
    expect(scoreMonth(data, DEC, NOW).parts.consistency).toBe(99); // ratings are shown 1–99
  });
});

describe("unstarted subjects", () => {
  it("can't drag your Overall down by averaging", () => {
    const { data, calc, la } = setup();
    studyDaily(data, calc.id, 43);
    studyDaily(data, la.id, 43);
    const before = scoreMonth(data, DEC, NOW).overall!;
    // Give an unstarted subject a target: only the CON safety net notices.
    data.subjects.find((s) => s.name === "Python")!.weeklyTargetHours = 1;
    const after = scoreMonth(data, DEC, NOW).overall!;
    expect(before - after).toBeLessThan(10);
  });
});

describe("track weights", () => {
  it("make heavier tracks count more", () => {
    const { data, calc } = setup();
    const py = data.subjects.find((s) => s.name === "Python")!;
    data.tests.push(
      { id: "u", subjectId: calc.id, title: "Calc", date: "2026-12-05", score: 90, maxScore: 100 },
      { id: "p", subjectId: py.id, title: "Py", date: "2026-12-05", score: 40, maxScore: 100 }
    );
    // University weight 5, Learning Path weight 2 → (90×5 + 40×2) ÷ 7 ≈ 76, not the plain 65.
    expect(scoreMonth(data, DEC, NOW).parts.results).toBe(76);
  });
});

describe("your past", () => {
  it("November keeps the original rules", () => {
    const { data } = setup();
    expect(scoreMonth(data, "2026-11", NOW).rules).toBe("v1");
  });
});
