// ---------------------------------------------------------------------------
// Lab scenes: what's in your 2D/3D space, and everything worked out from it.
//
// A scene is a list of OBJECTS you add (vectors, points, lines, planes) and
// OPERATIONS on them (u + v, u × v, a·u + b·v, span, intersections…).
// Numbers are kept as the text you typed ("1/2", "sqrt(3)"), so they show
// exactly as you wrote them.
//
// evaluateScene() turns the scene into:
//  - DRAWINGS: arrows, points, lines, polygons… (lib-agnostic; LabCanvas draws them)
//  - INFO: rows of results for each object (length, angle, equation…)
// Operations can use earlier results (e.g. the cross product of a sum).
// ---------------------------------------------------------------------------

import {
  add, angle, clipLineToBox, cross, directionAngles, distancePointLine, distancePointPlane, dot, footOnLine, footOnPlane,
  independent, isZero, lineEquation, lineLine, linePlane, nice, niceAngle, niceApprox, niceVec, norm, parseNumber,
  planeEquation, planeFromPointNormal, planeFromPoints, planeInBox, planePlane, project, rank, scale, span, sub, triple,
  unit, type Line, type Plane, type Vec
} from "./linalg";

export type Dim = 2 | 3;
type V3 = [string, string, string];

export interface AxesSettings {
  /** Half-width of the visible space on each axis: x from -range[0] to range[0], … */
  range: [number, number, number];
  /** Distance between grid lines / tick marks. */
  step: number;
  grid: boolean;
  /** Numbers along the axes. */
  ticks: boolean;
  /** Axis names x, y, z. */
  labels: boolean;
  /** 3D only: which axis points up on screen (maths books usually use z). */
  up: "z" | "y";
  /** 3D only: show the edges of the visible box. */
  box: boolean;
}

interface Base { id: string; name: string; color: string; visible: boolean }

export type LabObject =
  | (Base & { kind: "vector"; v: V3; tail: V3 })
  | (Base & { kind: "point"; v: V3 })
  | (Base & { kind: "line"; mode: "pointDir" | "twoPoints"; a: V3; b: V3 })
  | (Base & { kind: "plane"; mode: "equation" | "pointNormal" | "threePoints"; a: V3; b: V3; c: V3; d: string })
  | (Base & { kind: "op"; op: OpKind; refs: string[]; k: string; coeffs: number[] });

export type OpKind = "sum" | "diff" | "scale" | "dot" | "cross" | "triple" | "combo" | "span" | "intersect" | "distance";

export interface Scene {
  id: string;
  name: string;
  dim: Dim;
  axes: AxesSettings;
  objects: LabObject[];
}

export const OPS: { id: OpKind; label: string; help: string; needs: string; dims: Dim[] }[] = [
  { id: "sum", label: "u + v", help: "Sum, drawn tip-to-tail (parallelogram rule).", needs: "2 vectors", dims: [2, 3] },
  { id: "diff", label: "u − v", help: "Difference: the vector from v's tip to u's tip.", needs: "2 vectors", dims: [2, 3] },
  { id: "scale", label: "k · u", help: "Scalar multiple: stretches, shrinks or flips u.", needs: "1 vector + k", dims: [2, 3] },
  { id: "dot", label: "u · v", help: "Dot product, the angle between u and v, and the projection of u onto v.", needs: "2 vectors", dims: [2, 3] },
  { id: "cross", label: "u × v", help: "Cross product: perpendicular to both; its length is the parallelogram's area.", needs: "2 vectors", dims: [3] },
  { id: "triple", label: "u · (v × w)", help: "Scalar triple product: the signed volume of the parallelepiped.", needs: "3 vectors", dims: [3] },
  { id: "combo", label: "a·u + b·v (+ c·w)", help: "Linear combination with sliders, drawn tip-to-tail.", needs: "2–3 vectors", dims: [2, 3] },
  { id: "span", label: "Span", help: "Everything you can reach with combinations: a line, a plane or all of space.", needs: "1–4 vectors", dims: [2, 3] },
  { id: "intersect", label: "Intersection", help: "Where two lines/planes meet (or why they don't), and the angle.", needs: "2 lines/planes", dims: [2, 3] },
  { id: "distance", label: "Distance", help: "Shortest distance between a point and a point, line or plane.", needs: "point + point/line/plane", dims: [2, 3] }
];

/** Colours offered for new objects (picked in turn). */
export const PALETTE = ["#38bdf8", "#f472b6", "#a3e635", "#fbbf24", "#a78bfa", "#fb923c", "#2dd4bf", "#f87171"];

export const DEFAULT_AXES: AxesSettings = { range: [5, 5, 5], step: 1, grid: true, ticks: true, labels: true, up: "z", box: false };

// --- Drawings (what LabCanvas draws) ----------------------------------------------------

export type Drawing =
  | { type: "arrow"; from: Vec; to: Vec; color: string; label?: string; dashed?: boolean; thin?: boolean }
  | { type: "point"; at: Vec; color: string; label?: string }
  | { type: "segment"; a: Vec; b: Vec; color: string; dashed?: boolean }
  | { type: "polygon"; points: Vec[]; color: string; opacity: number }
  | { type: "arc"; center: Vec; a: Vec; b: Vec; radius: number; color: string; label?: string };

export interface InfoRow { label: string; value: string }

export interface Evaluated {
  drawings: Drawing[];
  /** Results per object id. */
  info: Record<string, InfoRow[]>;
  /** A problem per object id (bad number, missing input…): shown instead of results. */
  errors: Record<string, string>;
}

/** What an object or operation produced, for later operations to use. */
type Value =
  | { kind: "vector"; v: Vec; tail: Vec }
  | { kind: "point"; v: Vec }
  | { kind: "line"; line: Line }
  | { kind: "plane"; plane: Plane }
  | { kind: "none" };

/** Reads a typed vector; in 2D the z part is always 0. */
function readV3(v: V3, dim: Dim, what: string): Vec {
  const out = v.map((t, i) => (dim === 2 && i === 2 ? 0 : parseNumber(t)));
  const bad = out.findIndex((n) => n === null);
  if (bad >= 0) throw new Error(`${what}: "${v[bad]}" isn't a number (try 3, -1/2, sqrt(2), 2pi).`);
  return out as Vec;
}

/** Turns the scene into drawings and results. Never throws: problems go into `errors`. */
export function evaluateScene(scene: Scene): Evaluated {
  const { dim } = scene;
  const box: Vec = dim === 2 ? [scene.axes.range[0], scene.axes.range[1], 0] : scene.axes.range;
  const size = Math.max(...box.slice(0, dim));
  const drawings: Drawing[] = [];
  const info: Record<string, InfoRow[]> = {};
  const errors: Record<string, string> = {};
  const values = new Map<string, Value>();
  const objName = new Map(scene.objects.map((o) => [o.id, o.name]));

  const drawLine = (line: Line, color: string, dashed = false) => {
    const ends = clipLineToBox(line, box);
    if (ends) drawings.push({ type: "segment", a: ends[0], b: ends[1], color, dashed });
  };
  const drawPlane = (plane: Plane, color: string, opacity = 0.28) => {
    const poly = planeInBox(plane, box);
    if (poly.length >= 3) drawings.push({ type: "polygon", points: poly, color, opacity });
  };

  for (const o of scene.objects) {
    try {
      const rows: InfoRow[] = [];
      let value: Value = { kind: "none" };
      const show = o.visible;

      if (o.kind === "vector") {
        const v = readV3(o.v, dim, "Vector");
        const tail = readV3(o.tail, dim, "Start point");
        value = { kind: "vector", v, tail };
        if (show) drawings.push({ type: "arrow", from: tail, to: add(tail, v), color: o.color, label: o.name });
        rows.push({ label: "Components", value: niceVec(v, dim) });
        rows.push({ label: "Length |" + o.name + "|", value: niceApprox(norm(v)) });
        const u = unit(v);
        if (u) rows.push({ label: "Unit vector", value: niceVec(u, dim) });
        if (!isZero(tail)) rows.push({ label: "From → to", value: `${niceVec(tail, dim)} → ${niceVec(add(tail, v), dim)}` });
        const ang = directionAngles(v);
        if (ang) {
          rows.push(dim === 2
            ? { label: "Angle to x-axis", value: niceAngle(Math.atan2(v[1], v[0])) }
            : { label: "Angles to x, y, z", value: ang.map((a) => `${Math.round((a * 180) / Math.PI * 10) / 10}°`).join(", ") });
        }
      } else if (o.kind === "point") {
        const v = readV3(o.v, dim, "Point");
        value = { kind: "point", v };
        if (show) drawings.push({ type: "point", at: v, color: o.color, label: o.name });
        rows.push({ label: "Coordinates", value: niceVec(v, dim) });
        rows.push({ label: "Distance from origin", value: niceApprox(norm(v)) });
      } else if (o.kind === "line") {
        const a = readV3(o.a, dim, o.mode === "pointDir" ? "Point" : "Point A");
        const b = readV3(o.b, dim, o.mode === "pointDir" ? "Direction" : "Point B");
        const d = o.mode === "pointDir" ? b : sub(b, a);
        if (isZero(d)) throw new Error(o.mode === "pointDir" ? "The direction can't be the zero vector." : "Pick two different points.");
        const line = { p: a, d };
        value = { kind: "line", line };
        if (show) {
          drawLine(line, o.color);
          drawings.push({ type: "point", at: a, color: o.color, label: o.name });
          if (o.mode === "twoPoints") drawings.push({ type: "point", at: b, color: o.color });
          else drawings.push({ type: "arrow", from: a, to: add(a, d), color: o.color, thin: true });
        }
        rows.push({ label: "Vector form", value: lineEquation(line, dim) });
        if (dim === 2 && Math.abs(d[0]) > 1e-12) {
          const m = d[1] / d[0];
          rows.push({ label: "y = mx + c", value: `y = ${nice(m)}x + ${nice(a[1] - m * a[0])}` });
        } else if (dim === 2) rows.push({ label: "Equation", value: `x = ${nice(a[0])}` });
        if (dim === 3) {
          const parts = [0, 1, 2].map((k) => (Math.abs(d[k]) < 1e-12 ? null : `(${"xyz"[k]} − ${nice(a[k])})/${nice(d[k])}`));
          if (parts.every(Boolean)) rows.push({ label: "Symmetric form", value: parts.join(" = ") });
        }
        rows.push({ label: "Distance from origin", value: niceApprox(distancePointLine([0, 0, 0], line)) });
      } else if (o.kind === "plane") {
        if (dim === 2) throw new Error("Planes need 3D: switch to 3D at the top.");
        let plane: Plane | null;
        if (o.mode === "equation") {
          const n = readV3(o.a, dim, "Coefficients");
          const c = parseNumber(o.d);
          if (c === null) throw new Error(`"${o.d}" isn't a number.`);
          plane = { n, c };
        } else if (o.mode === "pointNormal") {
          plane = planeFromPointNormal(readV3(o.a, dim, "Point"), readV3(o.b, dim, "Normal"));
        } else {
          plane = planeFromPoints(readV3(o.a, dim, "Point A"), readV3(o.b, dim, "Point B"), readV3(o.c, dim, "Point C"));
          if (!plane) throw new Error("The three points are on one line, so they don't fix a plane.");
        }
        if (isZero(plane.n)) throw new Error("The normal (a, b, c) can't be all zeros.");
        value = { kind: "plane", plane };
        if (show) {
          drawPlane(plane, o.color);
          const foot = scale(plane.c / dot(plane.n, plane.n), plane.n);
          const nLen = Math.min(size * 0.35, 2);
          drawings.push({ type: "arrow", from: foot, to: add(foot, scale(nLen / norm(plane.n), plane.n)), color: o.color, label: `n`, thin: true });
          if (o.mode === "threePoints") for (const p of [o.a, o.b, o.c]) drawings.push({ type: "point", at: readV3(p, dim, "Point"), color: o.color });
        }
        rows.push({ label: "Equation", value: planeEquation(plane) });
        rows.push({ label: "Normal n", value: niceVec(plane.n) });
        rows.push({ label: "Distance from origin", value: niceApprox(distancePointPlane([0, 0, 0], plane)) });
      } else {
        value = evaluateOp(o, dim, values, objName, rows, show ? drawings : [], { drawLine, drawPlane, size, box });
      }

      values.set(o.id, value);
      info[o.id] = rows;
    } catch (e) {
      errors[o.id] = (e as Error).message;
      values.set(o.id, { kind: "none" });
    }
  }
  return { drawings, info, errors };
}

interface Helpers {
  drawLine: (l: Line, color: string, dashed?: boolean) => void;
  drawPlane: (p: Plane, color: string, opacity?: number) => void;
  size: number;
  box: Vec;
}

/** Works out one operation (see OPS). Returns its result for later operations. */
function evaluateOp(
  o: Extract<LabObject, { kind: "op" }>,
  dim: Dim,
  values: Map<string, Value>,
  names: Map<string, string | undefined>,
  rows: InfoRow[],
  drawings: Drawing[],
  h: Helpers
): Value {
  // Names like "u+v" get brackets inside formulas: (u+v) × w.
  const name = (id: string) => { const n = names.get(id) ?? "?"; return /[+\-−×·∩ ]/.test(n) ? `(${n})` : n; };
  const vecs = o.refs.map((id) => {
    const val = values.get(id);
    if (!val) throw new Error("Choose the inputs (they must be listed above this operation).");
    return { id, val };
  });
  const needVectors = (n: number, max = n) => {
    if (vecs.length < n || vecs.length > max) throw new Error(`Choose ${n === max ? n : `${n}–${max}`} vector${max > 1 ? "s" : ""}.`);
    return vecs.map(({ id, val }) => {
      if (val.kind === "vector") return { id, v: val.v, tail: val.tail };
      if (val.kind === "point") return { id, v: val.v, tail: [0, 0, 0] as Vec }; // a point works as its position vector
      throw new Error(`${name(id)} isn't a vector.`);
    });
  };
  const color = o.color;
  const O: Vec = [0, 0, 0];

  switch (o.op) {
    case "sum":
    case "diff": {
      const [u, v] = needVectors(2);
      const r = o.op === "sum" ? add(u.v, v.v) : sub(u.v, v.v);
      if (o.op === "sum") {
        // Tip-to-tail: v moved to u's tip (and u to v's tip, dashed: the parallelogram).
        drawings.push({ type: "arrow", from: u.v, to: r, color: "#94a3b8", dashed: true, thin: true });
        drawings.push({ type: "arrow", from: v.v, to: r, color: "#94a3b8", dashed: true, thin: true });
      } else {
        drawings.push({ type: "arrow", from: v.v, to: u.v, color: "#94a3b8", dashed: true, thin: true });
      }
      drawings.push({ type: "arrow", from: O, to: r, color, label: o.name });
      rows.push({ label: `${name(u.id)} ${o.op === "sum" ? "+" : "−"} ${name(v.id)}`, value: niceVec(r, dim) });
      rows.push({ label: "Length", value: niceApprox(norm(r)) });
      return { kind: "vector", v: r, tail: O };
    }
    case "scale": {
      const [u] = needVectors(1);
      const k = parseNumber(o.k);
      if (k === null) throw new Error(`k = "${o.k}" isn't a number.`);
      const r = scale(k, u.v);
      drawings.push({ type: "arrow", from: O, to: r, color, label: o.name });
      rows.push({ label: `${nice(k)} · ${name(u.id)}`, value: niceVec(r, dim) });
      rows.push({ label: "Length", value: `${niceApprox(norm(r))} (|k| = ${nice(Math.abs(k))} × ${niceApprox(norm(u.v))})` });
      if (k < 0) rows.push({ label: "Direction", value: "Flipped (k < 0)" });
      return { kind: "vector", v: r, tail: O };
    }
    case "dot": {
      const [u, v] = needVectors(2);
      const d = dot(u.v, v.v);
      rows.push({ label: `${name(u.id)} · ${name(v.id)}`, value: niceApprox(d) });
      const ang = angle(u.v, v.v);
      if (ang !== null) {
        rows.push({ label: "Angle between", value: niceAngle(ang) });
        rows.push({ label: "Meaning", value: Math.abs(d) < 1e-10 ? "Perpendicular (dot = 0)" : d > 0 ? "Angle under 90° (dot > 0)" : "Angle over 90° (dot < 0)" });
        drawings.push({ type: "arc", center: O, a: u.v, b: v.v, radius: Math.min(norm(u.v), norm(v.v), h.size * 0.3) * 0.4, color, label: `${Math.round((ang * 180) / Math.PI)}°` });
      }
      const p = project(u.v, v.v);
      if (p) {
        rows.push({ label: `Projection of ${name(u.id)} onto ${name(v.id)}`, value: niceVec(p, dim) });
        rows.push({ label: "Scalar projection", value: niceApprox(d / norm(v.v)) });
        drawings.push({ type: "arrow", from: O, to: p, color, label: `proj`, thin: true });
        drawings.push({ type: "segment", a: u.v, b: p, color: "#94a3b8", dashed: true });
      }
      return { kind: "none" };
    }
    case "cross": {
      if (dim === 2) throw new Error("The cross product needs 3D.");
      const [u, v] = needVectors(2);
      const r = cross(u.v, v.v);
      drawings.push({ type: "polygon", points: [O, u.v, add(u.v, v.v), v.v], color, opacity: 0.22 });
      drawings.push({ type: "arrow", from: O, to: r, color, label: o.name });
      rows.push({ label: `${name(u.id)} × ${name(v.id)}`, value: niceVec(r) });
      rows.push({ label: "Length = parallelogram area", value: niceApprox(norm(r)) });
      rows.push({ label: "Check: perpendicular", value: `· ${name(u.id)} = ${nice(dot(r, u.v))}, · ${name(v.id)} = ${nice(dot(r, v.v))}` });
      if (isZero(r)) rows.push({ label: "Meaning", value: "Parallel vectors: no area, zero vector" });
      return { kind: "vector", v: r, tail: O };
    }
    case "triple": {
      if (dim === 2) throw new Error("The triple product needs 3D.");
      const [u, v, w] = needVectors(3);
      const t = triple(u.v, v.v, w.v);
      // The parallelepiped's six faces.
      const P = (a: number, b: number, c: number) => add(add(scale(a, u.v), scale(b, v.v)), scale(c, w.v));
      const faces: Vec[][] = [
        [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], [P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)],
        [P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)],
        [P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1)], [P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)]
      ];
      for (const f of faces) drawings.push({ type: "polygon", points: f, color, opacity: 0.14 });
      rows.push({ label: `${name(u.id)} · (${name(v.id)} × ${name(w.id)})`, value: niceApprox(t) });
      rows.push({ label: "Volume", value: niceApprox(Math.abs(t)) });
      rows.push({ label: "Meaning", value: Math.abs(t) < 1e-10 ? "Volume 0: the vectors lie in one plane (dependent)" : t > 0 ? "Right-handed order" : "Left-handed order (negative)" });
      return { kind: "none" };
    }
    case "combo": {
      const vs = needVectors(2, 3);
      let tip: Vec = O;
      const parts: string[] = [];
      vs.forEach((x, i) => {
        const c = o.coeffs[i] ?? 1;
        const step = scale(c, x.v);
        if (!isZero(step)) drawings.push({ type: "arrow", from: tip, to: add(tip, step), color: "#94a3b8", thin: true, dashed: true });
        tip = add(tip, step);
        const term = `${nice(Math.abs(c))}·${name(x.id)}`;
        parts.push(i === 0 ? `${c < 0 ? "−" : ""}${term}` : `${c < 0 ? "−" : "+"} ${term}`);
      });
      drawings.push({ type: "arrow", from: O, to: tip, color, label: o.name });
      rows.push({ label: parts.join(" "), value: niceVec(tip, dim) });
      rows.push({ label: "Length", value: niceApprox(norm(tip)) });
      return { kind: "vector", v: tip, tail: O };
    }
    case "span": {
      const vs = needVectors(1, 4);
      const list = vs.map((x) => x.v);
      const sp = span(list);
      // Show the plane's equation with a positive first coefficient (x + y − z = 0, not −x − y + z = 0).
      if (sp.kind === "plane") {
        const first = sp.normal.find((k) => Math.abs(k) > 1e-12) ?? 1;
        if (first < 0) sp.normal = scale(-1, sp.normal);
      }
      const r = rank(list);
      const names = vs.map((x) => name(x.id)).join(", ");
      if (sp.kind === "line") h.drawLine({ p: O, d: sp.direction }, color);
      if (sp.kind === "plane") {
        if (dim === 2) h.drawPlane({ n: [0, 0, 1], c: 0 }, color, 0.12);
        else h.drawPlane({ n: sp.normal, c: 0 }, color, 0.22);
      }
      if (sp.kind === "space") {
        const [x, y, z] = h.box;
        for (const zz of [-z, z]) drawings.push({ type: "polygon", points: [[-x, -y, zz], [x, -y, zz], [x, y, zz], [-x, y, zz]], color, opacity: 0.07 });
      }
      const shape = { point: "Just the origin {0}", line: "A line through the origin", plane: dim === 2 ? "The whole plane ℝ²" : "A plane through the origin", space: "All of 3D space ℝ³" }[sp.kind];
      rows.push({ label: `span{${names}}`, value: shape });
      rows.push({ label: "Dimension (rank)", value: String(r) });
      rows.push({ label: "Linearly independent?", value: independent(list) ? "Yes" : `No: ${list.length - r} of them ${list.length - r === 1 ? "is a combination" : "are combinations"} of the others` });
      if (sp.kind === "plane" && dim === 3) rows.push({ label: "Plane equation", value: planeEquation({ n: sp.normal, c: 0 }) });
      return { kind: "none" };
    }
    case "intersect": {
      if (vecs.length !== 2) throw new Error("Choose 2 lines or planes.");
      const [A, B] = vecs.map(({ id, val }) => {
        if (val.kind !== "line" && val.kind !== "plane") throw new Error(`${name(id)} isn't a line or plane.`);
        return val;
      });
      const angleRow = (a: number) => rows.push({ label: "Angle", value: niceAngle(a) });
      if (A.kind === "line" && B.kind === "line") {
        const r = lineLine(A.line, B.line);
        if (r.kind === "intersect") {
          drawings.push({ type: "point", at: r.point, color, label: o.name });
          rows.push({ label: "They meet at", value: niceVec(r.point, dim) });
          angleRow(r.angle);
        } else if (r.kind === "skew") {
          drawings.push({ type: "segment", a: r.closest[0], b: r.closest[1], color, dashed: true });
          rows.push({ label: "Result", value: "Skew: not parallel, but they never meet" });
          rows.push({ label: "Shortest distance", value: niceApprox(r.distance) });
        } else if (r.kind === "parallel") {
          rows.push({ label: "Result", value: "Parallel: they never meet" });
          rows.push({ label: "Distance apart", value: niceApprox(r.distance) });
        } else rows.push({ label: "Result", value: "The same line" });
      } else if (A.kind === "plane" && B.kind === "plane") {
        const r = planePlane(A.plane, B.plane);
        if (r.kind === "intersect") {
          h.drawLine(r.line, color);
          rows.push({ label: "They meet in the line", value: lineEquation(r.line) });
          angleRow(r.angle);
        } else if (r.kind === "parallel") {
          rows.push({ label: "Result", value: "Parallel planes: they never meet" });
          rows.push({ label: "Distance apart", value: niceApprox(r.distance) });
        } else rows.push({ label: "Result", value: "The same plane" });
      } else {
        const line = (A.kind === "line" ? A : B) as Extract<Value, { kind: "line" }>;
        const plane = (A.kind === "plane" ? A : B) as Extract<Value, { kind: "plane" }>;
        const r = linePlane(line.line, plane.plane);
        if (r.kind === "intersect") {
          drawings.push({ type: "point", at: r.point, color, label: o.name });
          rows.push({ label: "The line hits the plane at", value: niceVec(r.point) });
          angleRow(r.angle);
        } else if (r.kind === "parallel") {
          rows.push({ label: "Result", value: "Parallel: the line never hits the plane" });
          rows.push({ label: "Distance", value: niceApprox(r.distance) });
        } else rows.push({ label: "Result", value: "The line lies in the plane" });
      }
      return { kind: "none" };
    }
    case "distance": {
      if (vecs.length !== 2) throw new Error("Choose a point and a point, line or plane.");
      const pt = vecs.find(({ val }) => val.kind === "point");
      if (!pt || pt.val.kind !== "point") throw new Error("One of the two must be a point.");
      const q = pt.val.v;
      const other = vecs.find((x) => x !== pt)!.val;
      let foot: Vec;
      let dist: number;
      if (other.kind === "point") { foot = other.v; dist = norm(sub(q, foot)); }
      else if (other.kind === "line") { foot = footOnLine(q, other.line); dist = distancePointLine(q, other.line); }
      else if (other.kind === "plane") { foot = footOnPlane(q, other.plane); dist = distancePointPlane(q, other.plane); }
      else throw new Error("The second one must be a point, line or plane.");
      drawings.push({ type: "segment", a: q, b: foot, color, dashed: true });
      drawings.push({ type: "point", at: foot, color, label: o.name });
      rows.push({ label: "Distance", value: niceApprox(dist) });
      if (other.kind !== "point") rows.push({ label: "Closest point", value: niceVec(foot, dim) });
      return { kind: "none" };
    }
  }
}

/** A new, empty scene. */
export function newScene(id: string, name = "Untitled scene", dim: Dim = 3): Scene {
  return { id, name, dim, axes: { ...DEFAULT_AXES, range: [...DEFAULT_AXES.range] as [number, number, number] }, objects: [] };
}
