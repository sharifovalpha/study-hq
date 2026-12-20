// Automatic checks for the topic helpers. Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData } from "../defaults";
import { activeTopics, cleanTopicName, removeTopic, renameTopic, resolveTopic, tidyData } from "../topics";

function setup() {
  const data = createDefaultData();
  const calc = data.subjects.find((s) => s.name === "Calculus")!;
  return { data, calc };
}

describe("topic names", () => {
  it("tidies spaces", () => {
    expect(cleanTopicName("  Fourier   series ")).toBe("Fourier series");
  });
});

describe("resolveTopic", () => {
  it("reuses an existing topic, ignoring spaces and capitals", () => {
    const { data, calc } = setup();
    const before = data.topics.length;
    const id = resolveTopic(data, calc.id, "  integration ");
    expect(data.topics.find((t) => t.id === id)!.name).toBe("Integration");
    expect(data.topics.length).toBe(before); // nothing new created
  });

  it("creates a new custom topic once, then reuses it", () => {
    const { data, calc } = setup();
    const a = resolveTopic(data, calc.id, "Taylor series");
    const b = resolveTopic(data, calc.id, "taylor  SERIES");
    expect(a).toBe(b);
    expect(data.topics.find((t) => t.id === a)!.custom).toBe(true);
  });

  it("returns nothing for an empty field (whole subject)", () => {
    const { data, calc } = setup();
    expect(resolveTopic(data, calc.id, "   ")).toBeUndefined();
  });

  it("keeps the same name in different subjects separate", () => {
    const { data, calc } = setup();
    const la = data.subjects.find((s) => s.name === "Linear Algebra")!;
    expect(resolveTopic(data, calc.id, "Proofs")).not.toBe(resolveTopic(data, la.id, "Proofs"));
  });
});

describe("removeTopic", () => {
  it("deletes an unused custom topic", () => {
    const { data, calc } = setup();
    const id = resolveTopic(data, calc.id, "Vectors in 3D")!;
    expect(removeTopic(data, id)).toBe("deleted");
    expect(data.topics.some((t) => t.id === id)).toBe(false);
  });

  it("archives a used topic and keeps the session's link to it", () => {
    const { data, calc } = setup();
    const id = resolveTopic(data, calc.id, "Vectors in 3D")!;
    data.sessions.push({ id: "s", subjectId: calc.id, topicId: id, date: "2026-12-01", minutes: 30 });
    expect(removeTopic(data, id)).toBe("archived");
    expect(data.sessions[0].topicId).toBe(id);
    expect(data.topics.find((t) => t.id === id)!.name).toBe("Vectors in 3D");
    expect(activeTopics(data, calc.id).some((t) => t.id === id)).toBe(false);
  });

  it("restores an archived topic when you type its name again", () => {
    const { data, calc } = setup();
    const id = resolveTopic(data, calc.id, "Vectors in 3D")!;
    data.sessions.push({ id: "s", subjectId: calc.id, topicId: id, date: "2026-12-01", minutes: 30 });
    removeTopic(data, id);
    expect(resolveTopic(data, calc.id, "vectors in 3d")).toBe(id);
    expect(data.topics.find((t) => t.id === id)!.archived).toBe(false);
  });

  it("never removes built-in topics", () => {
    const { data, calc } = setup();
    const builtIn = data.topics.find((t) => t.subjectId === calc.id)!;
    expect(removeTopic(data, builtIn.id)).toBe("not-allowed");
  });
});

describe("renameTopic", () => {
  it("refuses a name that already exists", () => {
    const { data, calc } = setup();
    const id = resolveTopic(data, calc.id, "Taylor series")!;
    expect(renameTopic(data, id, "integration")).toMatch(/already exists/);
  });

  it("renames to a new tidy name", () => {
    const { data, calc } = setup();
    const id = resolveTopic(data, calc.id, "Taylor series")!;
    expect(renameTopic(data, id, "  Maclaurin  series ")).toBeNull();
    expect(data.topics.find((t) => t.id === id)!.name).toBe("Maclaurin series");
  });
});

describe("tidyData (safe migration)", () => {
  it("marks topics you added before this update as yours, and deletes nothing", () => {
    const { data, calc } = setup();
    // A topic added in the old Settings screen: no `custom` flag.
    data.topics.push({ id: "old", subjectId: calc.id, name: "Partial fractions", mastery: 2, masteryLog: [] });
    // Very old data might even lack the mastery history.
    delete (data.topics[0] as { masteryLog?: unknown }).masteryLog;
    const tidy = tidyData(data);
    expect(tidy.topics.length).toBe(data.topics.length);
    expect(tidy.topics.find((t) => t.id === "old")!.custom).toBe(true);
    expect(tidy.topics.find((t) => t.name === "Integration")!.custom).toBeUndefined();
    expect(tidy.topics[0].masteryLog).toEqual([]);
  });
});

describe("topic size", () => {
  it("gives a brand-new topic the chosen size, and never changes an existing topic's size", () => {
    const d = createDefaultData();
    const subjectId = d.subjects[0].id;
    const id = resolveTopic(d, subjectId, "Fourier series", "huge")!;
    expect(d.topics.find((t) => t.id === id)!.size).toBe("huge");
    // Typing it again with another size: it's the same topic, size unchanged.
    expect(resolveTopic(d, subjectId, "fourier series", "small")).toBe(id);
    expect(d.topics.find((t) => t.id === id)!.size).toBe("huge");
    // Medium is the default, so it isn't stored.
    const m = resolveTopic(d, subjectId, "Laplace", "medium")!;
    expect(d.topics.find((t) => t.id === m)!.size).toBeUndefined();
  });
});

