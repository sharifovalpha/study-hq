// Ready-made Lab scenes to start from (Open… → Examples).
import { newScene, type LabObject, type Scene } from "./labScene";

type V3 = [string, string, string];
let n = 0;
const id = () => `ex${++n}`;
const base = (name: string, color: string) => ({ id: id(), name, color, visible: true });
const vec = (name: string, color: string, v: V3, tail: V3 = ["0", "0", "0"]): LabObject => ({ ...base(name, color), kind: "vector", v, tail });
const op = (name: string, color: string, kind: Extract<LabObject, { kind: "op" }>["op"], refs: string[], extra: { k?: string; coeffs?: number[] } = {}): LabObject =>
  ({ ...base(name, color), kind: "op", op: kind, refs, k: extra.k ?? "2", coeffs: extra.coeffs ?? [1, 1, 1] });

/** Each example builds a fresh copy (with new ids) when opened. */
export const EXAMPLES: { id: string; name: string; make: (sceneId: string) => Scene }[] = [
  {
    id: "basics", name: "Vector basics: u + v, u · v",
    make: (sid) => {
      const u = vec("u", "#38bdf8", ["3", "1", "0"]);
      const v = vec("v", "#f472b6", ["1", "3", "0"]);
      return { ...newScene(sid, "Vector basics", 2), objects: [u, v, op("u+v", "#a3e635", "sum", [u.id, v.id]), op("dot", "#fbbf24", "dot", [u.id, v.id])] };
    }
  },
  {
    id: "cross", name: "Cross product and area",
    make: (sid) => {
      const u = vec("u", "#38bdf8", ["2", "0", "0"]);
      const v = vec("v", "#f472b6", ["1", "2", "0"]);
      return { ...newScene(sid, "Cross product", 3), objects: [u, v, op("u×v", "#a3e635", "cross", [u.id, v.id])] };
    }
  },
  {
    id: "span", name: "Span and linear combinations",
    make: (sid) => {
      const u = vec("u", "#38bdf8", ["1", "0", "1"]);
      const v = vec("v", "#f472b6", ["0", "1", "1"]);
      return { ...newScene(sid, "Span of two vectors", 3), objects: [u, v, op("span", "#a78bfa", "span", [u.id, v.id]), op("au+bv", "#fbbf24", "combo", [u.id, v.id], { coeffs: [1.5, -1, 1] })] };
    }
  },
  {
    id: "triple", name: "Triple product and volume",
    make: (sid) => {
      const u = vec("u", "#38bdf8", ["2", "0", "0"]);
      const v = vec("v", "#f472b6", ["0", "2", "0"]);
      const w = vec("w", "#a3e635", ["1", "1", "2"]);
      return { ...newScene(sid, "Parallelepiped volume", 3), objects: [u, v, w, op("vol", "#fbbf24", "triple", [u.id, v.id, w.id])] };
    }
  },
  {
    id: "planes", name: "Two planes and a line",
    make: (sid) => {
      const p1: LabObject = { ...base("Π1", "#38bdf8"), kind: "plane", mode: "equation", a: ["1", "1", "1"], b: ["0", "0", "1"], c: ["0", "1", "0"], d: "2" };
      const p2: LabObject = { ...base("Π2", "#f472b6"), kind: "plane", mode: "equation", a: ["1", "-1", "0"], b: ["0", "0", "1"], c: ["0", "1", "0"], d: "0" };
      const l: LabObject = { ...base("L", "#a3e635"), kind: "line", mode: "pointDir", a: ["-2", "0", "-1"], b: ["1", "0", "1"] };
      const pt: LabObject = { ...base("A", "#fb923c"), kind: "point", v: ["3", "-2", "3"] };
      return {
        ...newScene(sid, "Planes, lines, distances", 3),
        objects: [p1, p2, l, pt, op("Π1∩Π2", "#fbbf24", "intersect", [p1.id, p2.id]), op("L∩Π1", "#2dd4bf", "intersect", [l.id, p1.id]), op("d(A,Π1)", "#f87171", "distance", [pt.id, p1.id])]
      };
    }
  }
];
