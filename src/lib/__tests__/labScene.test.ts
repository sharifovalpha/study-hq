// Automatic checks for Lab scenes (objects + operations → drawings and results).
import { describe, expect, it } from "vitest";
import { evaluateScene, newScene, type LabObject, type Scene } from "../labScene";

const base = { color: "#fff", visible: true };
const vec = (id: string, v: [string, string, string]): LabObject => ({ ...base, id, name: id, kind: "vector", v, tail: ["0", "0", "0"] });
const op = (id: string, kind: string, refs: string[], extra: Partial<LabObject> = {}): LabObject =>
  ({ ...base, id, name: id, kind: "op", op: kind, refs, k: "2", coeffs: [1, 1, 1], ...extra }) as LabObject;
const scene = (objects: LabObject[], dim: 2 | 3 = 3): Scene => ({ ...newScene("s", "Test", dim), objects });
const value = (ev: ReturnType<typeof evaluateScene>, id: string, label: string) => ev.info[id]?.find((r) => r.label.startsWith(label))?.value;

describe("Lab scenes", () => {
  it("vectors show exact length, unit vector and typed fractions", () => {
    const ev = evaluateScene(scene([vec("u", ["1", "2", "3"]), vec("h", ["1/2", "sqrt(3)/2", "0"])]));
    expect(value(ev, "u", "Length")).toBe("√14 ≈ 3.742");
    expect(value(ev, "h", "Components")).toBe("(1/2, √3/2, 0)");
    expect(value(ev, "h", "Length")).toBe("1");
    expect(ev.drawings.filter((d) => d.type === "arrow").length).toBe(2);
  });

  it("operations can use earlier results (cross product of a sum)", () => {
    const ev = evaluateScene(scene([
      vec("u", ["1", "0", "0"]), vec("v", ["0", "1", "0"]), vec("w", ["0", "0", "1"]),
      op("s", "sum", ["u", "v"]), op("c", "cross", ["s", "w"]), op("t", "triple", ["u", "v", "w"]), op("d", "dot", ["u", "v"])
    ]));
    expect(value(ev, "s", "u + v")).toBe("(1, 1, 0)");
    expect(value(ev, "c", "s × w")).toBe("(1, -1, 0)");
    expect(value(ev, "t", "Volume")).toBe("1");
    expect(value(ev, "d", "Meaning")).toBe("Perpendicular (dot = 0)");
    expect(value(ev, "d", "Angle")).toBe("90° (π/2)");
  });

  it("span: line, plane, space and independence", () => {
    const ev = evaluateScene(scene([
      vec("a", ["1", "1", "0"]), vec("b", ["2", "2", "0"]), vec("c", ["0", "0", "1"]), vec("d", ["1", "0", "0"]),
      op("s1", "span", ["a", "b"]), op("s2", "span", ["a", "b", "c"]), op("s3", "span", ["a", "c", "d"])
    ]));
    expect(value(ev, "s1", "span")).toBe("A line through the origin");
    expect(value(ev, "s2", "span")).toBe("A plane through the origin");
    expect(value(ev, "s2", "Linearly independent")).toMatch(/^No: 1 of them/);
    expect(value(ev, "s3", "span")).toBe("All of 3D space ℝ³");
    expect(value(ev, "s3", "Linearly independent")).toBe("Yes");
  });

  it("lines, planes, intersections and distances", () => {
    const objs: LabObject[] = [
      { ...base, id: "L", name: "L", kind: "line", mode: "pointDir", a: ["0", "0", "0"], b: ["1", "1", "1"] },
      { ...base, id: "P", name: "P", kind: "plane", mode: "equation", a: ["0", "0", "1"], b: ["0", "0", "0"], c: ["0", "0", "0"], d: "2" },
      { ...base, id: "Q", name: "Q", kind: "point", v: ["0", "0", "5"] },
      op("i", "intersect", ["L", "P"]), op("dist", "distance", ["Q", "P"])
    ];
    const ev = evaluateScene(scene(objs));
    expect(value(ev, "P", "Equation")).toBe("z = 2");
    expect(value(ev, "i", "The line hits the plane at")).toBe("(2, 2, 2)");
    expect(value(ev, "dist", "Distance")).toBe("3");
    expect(value(ev, "dist", "Closest point")).toBe("(0, 0, 2)");
    expect(ev.drawings.some((d) => d.type === "polygon")).toBe(true); // the plane is drawn
  });

  it("explains problems instead of crashing", () => {
    const ev = evaluateScene(scene([vec("u", ["1", "abc", "0"]), op("c", "cross", ["u"]), op("x", "sum", ["missing", "u"])]));
    expect(ev.errors.u).toMatch(/isn't a number/);
    expect(ev.errors.c).toMatch(/Choose 2 vectors/);
    expect(ev.errors.x).toBeDefined();
  });

  it("2D mode ignores z and refuses 3D-only things", () => {
    const ev = evaluateScene(scene([
      vec("u", ["3", "4", "99"]),
      { ...base, id: "P", name: "P", kind: "plane", mode: "equation", a: ["0", "0", "1"], b: ["0", "0", "0"], c: ["0", "0", "0"], d: "2" },
      { ...base, id: "L", name: "L", kind: "line", mode: "twoPoints", a: ["0", "1", "0"], b: ["1", "3", "0"] }
    ], 2));
    expect(value(ev, "u", "Components")).toBe("(3, 4)");
    expect(value(ev, "u", "Length")).toBe("5");
    expect(ev.errors.P).toMatch(/3D/);
    expect(value(ev, "L", "y = mx + c")).toBe("y = 2x + 1");
  });
});

describe("Lab examples", () => {
  it("every example opens without problems", async () => {
    const { EXAMPLES } = await import("../labExamples");
    for (const ex of EXAMPLES) {
      const ev = evaluateScene(ex.make("x"));
      expect(ev.errors, ex.name).toEqual({});
      expect(ev.drawings.length, ex.name).toBeGreaterThan(0);
    }
  });
  it("combinations read naturally with negative numbers", () => {
    const ev = evaluateScene(scene([vec("u", ["1", "0", "0"]), vec("v", ["0", "1", "0"]), op("c", "combo", ["u", "v"], { coeffs: [1.5, -1, 1] } as Partial<LabObject>)]));
    expect(ev.info.c[0].label).toBe("3/2·u − 1·v");
  });
});
