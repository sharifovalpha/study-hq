// Automatic checks for the Lab's linear algebra maths. Run with: npm test
import { describe, expect, it } from "vitest";
import {
  angle, clipLineToBox, cross, distancePointLine, distancePointPlane, dot, independent, lineLine, linePlane, nice, niceAngle,
  parseNumber, planeEquation, planeFromPoints, planePlane, project, rank, span, triple, type Vec
} from "../linalg";

describe("reading numbers", () => {
  it("reads numbers, fractions, roots, pi and implicit multiplication", () => {
    expect(parseNumber("3")).toBe(3);
    expect(parseNumber("-1.5")).toBe(-1.5);
    expect(parseNumber("1/2")).toBe(0.5);
    expect(parseNumber("sqrt(2)")).toBeCloseTo(Math.SQRT2);
    expect(parseNumber("√3")).toBeCloseTo(Math.sqrt(3));
    expect(parseNumber("2pi/3")).toBeCloseTo((2 * Math.PI) / 3);
    expect(parseNumber("3sqrt(2)")).toBeCloseTo(3 * Math.SQRT2);
    expect(parseNumber("2^3")).toBe(8);
    expect(parseNumber("-(1+2)*3")).toBe(-9);
    expect(parseNumber("cos(pi)")).toBeCloseTo(-1);
  });
  it("refuses anything that isn't a number", () => {
    for (const bad of ["", "abc", "1+", "(2", "alert(1)", "1/0", "2..3"]) expect(parseNumber(bad)).toBeNull();
  });
});

describe("showing numbers exactly", () => {
  it("uses fractions and simplified roots", () => {
    expect(nice(3)).toBe("3");
    expect(nice(-0.5)).toBe("-1/2");
    expect(nice(1 / 3)).toBe("1/3");
    expect(nice(Math.sqrt(14))).toBe("√14");
    expect(nice(Math.sqrt(12))).toBe("2√3");
    expect(nice(Math.SQRT2 / 2)).toBe("√2/2");
    expect(nice(-Math.sqrt(3) / 3)).toBe("-√3/3");
    expect(nice(Math.PI)).toBe("3.142");
    expect(nice(1e-15)).toBe("0");
  });
  it("shows nice angles in degrees and as fractions of π", () => {
    expect(niceAngle(Math.PI / 3)).toBe("60° (π/3)");
    expect(niceAngle(Math.PI / 2)).toBe("90° (π/2)");
  });
});

describe("vector operations", () => {
  const u: Vec = [1, 2, 3], v: Vec = [4, 5, 6];
  it("dot, cross, triple product and angle", () => {
    expect(dot(u, v)).toBe(32);
    expect(cross(u, v)).toEqual([-3, 6, -3]);
    expect(dot(cross(u, v), u)).toBe(0); // the cross product is perpendicular to both
    expect(triple([1, 0, 0], [0, 1, 0], [0, 0, 1])).toBe(1);
    expect(angle([1, 0, 0], [0, 1, 0])).toBeCloseTo(Math.PI / 2);
    expect(angle([0, 0, 0], v)).toBeNull();
    expect(project([2, 3, 0], [1, 0, 0])).toEqual([2, 0, 0]);
  });
  it("rank, span and independence", () => {
    expect(rank([[1, 2, 3], [2, 4, 6]])).toBe(1);
    expect(rank([[1, 0, 0], [0, 1, 0], [1, 1, 0]])).toBe(2);
    expect(rank([[1, 0, 0], [0, 1, 0], [0, 0, 1]])).toBe(3);
    expect(span([[0, 0, 0]]).kind).toBe("point");
    expect(span([[1, 1, 0], [2, 2, 0]]).kind).toBe("line");
    const plane = span([[1, 0, 0], [0, 1, 0], [3, 4, 0]]);
    expect(plane.kind).toBe("plane");
    if (plane.kind === "plane") expect(Math.abs(plane.normal[2])).toBeGreaterThan(0);
    expect(independent([[1, 0, 0], [0, 1, 0]])).toBe(true);
    expect(independent([[1, 0, 0], [0, 1, 0], [1, 1, 0]])).toBe(false);
  });
});

describe("lines and planes", () => {
  it("distances", () => {
    expect(distancePointLine([0, 3, 0], { p: [0, 0, 0], d: [1, 0, 0] })).toBeCloseTo(3);
    expect(distancePointPlane([1, 1, 5], { n: [0, 0, 2], c: 2 })).toBeCloseTo(4); // plane z = 1
  });
  it("two lines: crossing, parallel, skew, same", () => {
    const x = { p: [0, 0, 0] as Vec, d: [1, 0, 0] as Vec };
    const r1 = lineLine(x, { p: [2, -1, 0], d: [0, 1, 0] });
    expect(r1.kind).toBe("intersect");
    if (r1.kind === "intersect") { expect(r1.point[0]).toBeCloseTo(2); expect(r1.angle).toBeCloseTo(Math.PI / 2); }
    expect(lineLine(x, { p: [0, 2, 0], d: [3, 0, 0] })).toEqual({ kind: "parallel", distance: 2 });
    const skew = lineLine(x, { p: [0, 0, 5], d: [0, 1, 0] });
    expect(skew.kind).toBe("skew");
    if (skew.kind === "skew") expect(skew.distance).toBeCloseTo(5);
    expect(lineLine(x, { p: [7, 0, 0], d: [-2, 0, 0] }).kind).toBe("same");
  });
  it("line and plane", () => {
    const z1 = { n: [0, 0, 1] as Vec, c: 1 };
    const hit = linePlane({ p: [0, 0, 0], d: [1, 1, 1] }, z1);
    expect(hit.kind).toBe("intersect");
    if (hit.kind === "intersect") expect(hit.point.map((n) => Math.round(n * 1e9) / 1e9)).toEqual([1, 1, 1]);
    expect(linePlane({ p: [0, 0, 3], d: [1, 0, 0] }, z1)).toEqual({ kind: "parallel", distance: 2 });
    expect(linePlane({ p: [0, 0, 1], d: [0, 1, 0] }, z1).kind).toBe("inPlane");
  });
  it("two planes", () => {
    const r = planePlane({ n: [1, 0, 0], c: 1 }, { n: [0, 1, 0], c: 2 });
    expect(r.kind).toBe("intersect");
    if (r.kind === "intersect") {
      expect(r.line.p[0]).toBeCloseTo(1);
      expect(r.line.p[1]).toBeCloseTo(2);
      expect(Math.abs(r.line.d[2])).toBeGreaterThan(0);
      expect(r.angle).toBeCloseTo(Math.PI / 2);
    }
    expect(planePlane({ n: [0, 0, 1], c: 1 }, { n: [0, 0, 2], c: 2 }).kind).toBe("same");
    const par = planePlane({ n: [0, 0, 1], c: 1 }, { n: [0, 0, -2], c: 6 }); // z = 1 and z = -3
    expect(par.kind).toBe("parallel");
    if (par.kind === "parallel") expect(par.distance).toBeCloseTo(4);
  });
  it("plane through 3 points, equation text, and clipping a line to the view", () => {
    const pl = planeFromPoints([1, 0, 0], [0, 1, 0], [0, 0, 1])!;
    expect(planeEquation(pl)).toBe("x + y + z = 1");
    expect(planeEquation({ n: [2, -1, 0], c: -3 })).toBe("2x − y = -3");
    expect(planeFromPoints([0, 0, 0], [1, 1, 1], [2, 2, 2])).toBeNull();
    const ends = clipLineToBox({ p: [0, 0, 0], d: [1, 0, 0] }, 5)!;
    expect(ends[0][0]).toBe(-5); expect(ends[1][0]).toBe(5);
    expect(clipLineToBox({ p: [0, 9, 0], d: [1, 0, 0] }, 5)).toBeNull();
  });
});

describe("drawing planes inside the visible box", () => {
  it("cuts a plane to the box", async () => {
    const { planeInBox } = await import("../linalg");
    const square = planeInBox({ n: [0, 0, 1], c: 2 }, [5, 5, 5]); // z = 2: a 10×10 square
    expect(square.length).toBe(4);
    for (const q of square) { expect(Math.abs(q[0])).toBeCloseTo(5); expect(q[2]).toBeCloseTo(2); }
    expect(planeInBox({ n: [0, 0, 1], c: 9 }, [5, 5, 5])).toEqual([]); // z = 9 is outside
    const hex = planeInBox({ n: [1, 1, 1], c: 0 }, [1, 1, 1]); // through the centre of a cube: a hexagon
    expect(hex.length).toBe(6);
  });
});
