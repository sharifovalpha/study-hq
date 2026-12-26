// ---------------------------------------------------------------------------
// Linear algebra maths for the Lab (pure functions, no drawing).
//
//  - Vec: a 3D vector [x, y, z] (2D mode just keeps z = 0).
//  - parseNumber: reads what you type: 3, -1.5, 1/2, sqrt(2), 2pi/3, 3^2 …
//  - nice: shows a number exactly when it can (1/3, √14, 2√3, π/4),
//    otherwise to 3 decimals.
//  - Lines and planes: intersections and distances.
//  - rank / span: what a set of vectors spans (a point, line, plane or space).
// ---------------------------------------------------------------------------

export type Vec = [number, number, number];

export const EPS = 1e-9;

// --- Basic vector operations ----------------------------------------------------------

export const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (k: number, a: Vec): Vec => [k * a[0], k * a[1], k * a[2]];
export const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
export const norm = (a: Vec): number => Math.sqrt(dot(a, a));
export const isZero = (a: Vec): boolean => norm(a) < EPS;
export const unit = (a: Vec): Vec | null => (isZero(a) ? null : scale(1 / norm(a), a));
/** Scalar triple product u · (v × w) = signed volume of the parallelepiped. */
export const triple = (u: Vec, v: Vec, w: Vec): number => dot(u, cross(v, w));

/** Angle between two vectors in radians (null if either is zero). */
export function angle(a: Vec, b: Vec): number | null {
  if (isZero(a) || isZero(b)) return null;
  const c = Math.max(-1, Math.min(1, dot(a, b) / (norm(a) * norm(b))));
  return Math.acos(c);
}

/** Projection of a onto b: (a·b / b·b) b. */
export function project(a: Vec, b: Vec): Vec | null {
  if (isZero(b)) return null;
  return scale(dot(a, b) / dot(b, b), b);
}

/** Direction angles α, β, γ (radians) between a vector and the x, y, z axes. */
export function directionAngles(a: Vec): Vec | null {
  if (isZero(a)) return null;
  const n = norm(a);
  return [Math.acos(a[0] / n), Math.acos(a[1] / n), Math.acos(a[2] / n)];
}

// --- Reading numbers you type ----------------------------------------------------------

/**
 * Reads a number expression safely (no eval): numbers, + - * / ^, brackets,
 * pi / π, e, sqrt(…) / √…, sin cos tan (radians). Implicit multiplication
 * like "2pi" or "3sqrt(2)" works. Returns null if it can't be read.
 */
export function parseNumber(input: string): number | null {
  const src = input.replace(/\s+/g, "").replace(/π/g, "pi").replace(/√/g, "sqrt").replace(/×/g, "*").replace(/−/g, "-").toLowerCase();
  if (!src) return null;
  let i = 0;
  const peek = () => src[i];
  const FUNCS: Record<string, (x: number) => number> = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan };

  function expr(): number {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = src[i++];
      const t = term();
      v = op === "+" ? v + t : v - t;
    }
    return v;
  }
  function term(): number {
    let v = power();
    for (;;) {
      if (peek() === "*" || peek() === "/") {
        const op = src[i++];
        const p = power();
        v = op === "*" ? v * p : v / p;
      } else if (peek() !== undefined && /[0-9.(a-z]/.test(peek())) {
        v *= power(); // implicit multiplication: 2pi, 3sqrt(2), 2(1+1)
      } else return v;
    }
  }
  function power(): number {
    const base = unary();
    if (peek() === "^") {
      i++;
      return Math.pow(base, power()); // right-associative
    }
    return base;
  }
  function unary(): number {
    if (peek() === "-") { i++; return -unary(); }
    if (peek() === "+") { i++; return unary(); }
    return atom();
  }
  function atom(): number {
    const c = peek();
    if (c === "(") {
      i++;
      const v = expr();
      if (src[i++] !== ")") throw new Error("bracket");
      return v;
    }
    const num = /^\d*\.?\d+(e-?\d+)?|^\d+\.?/.exec(src.slice(i));
    if (num && /[0-9.]/.test(c)) {
      i += num[0].length;
      return Number(num[0]);
    }
    const word = /^[a-z]+/.exec(src.slice(i));
    if (word) {
      // Longest known name first, so "pie" isn't read and "sqrt2" works.
      for (const name of ["sqrt", "sin", "cos", "tan", "pi", "e"]) {
        if (word[0].startsWith(name)) {
          i += name.length;
          if (name === "pi") return Math.PI;
          if (name === "e") return Math.E;
          return FUNCS[name](unary());
        }
      }
    }
    throw new Error("unexpected");
  }

  try {
    const v = expr();
    if (i !== src.length || !Number.isFinite(v)) return null;
    return v;
  } catch {
    return null;
  }
}

// --- Showing numbers nicely ------------------------------------------------------------

/** Closest fraction p/q with q ≤ maxDen, if it matches x almost exactly. */
export function toFraction(x: number, maxDen = 360): [number, number] | null {
  if (!Number.isFinite(x)) return null;
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return [p, q];
  }
  return null;
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function fractionText(p: number, q: number): string {
  return q === 1 ? String(p) : `${p}/${q}`;
}

/** √n simplified: √12 → [2, 3] (= 2√3). */
function simplifySqrt(n: number): [number, number] {
  let outside = 1;
  let inside = n;
  for (let k = 2; k * k <= inside; k++) {
    while (inside % (k * k) === 0) {
      inside /= k * k;
      outside *= k;
    }
  }
  return [outside, inside];
}

/**
 * A number shown exactly when possible: "3", "-1/2", "√14", "2√3", "√2/2",
 * otherwise rounded to 3 decimals. Tiny values show as 0.
 */
export function nice(x: number): string {
  if (!Number.isFinite(x)) return "–";
  if (Math.abs(x) < 1e-10) return "0";
  const f = toFraction(x);
  if (f) return fractionText(f[0], f[1]);
  // A square root of a fraction: x² = a/b  →  x = √(a·b)/b, simplified.
  const sq = toFraction(x * x, 100);
  if (sq && sq[0] <= 10000) {
    const [a, b] = sq;
    const [out, inside] = simplifySqrt(a * b); // √(a/b) = √(ab)/b
    if (inside > 1) {
      const g = gcd(out, b);
      const num = out / g;
      const den = b / g;
      const sign = x < 0 ? "-" : "";
      return `${sign}${num === 1 ? "" : num}√${inside}${den === 1 ? "" : `/${den}`}`;
    }
  }
  return String(Math.round(x * 1000) / 1000);
}

/** nice() plus "≈ decimal" when the exact form isn't a plain decimal: "√14 ≈ 3.742". */
export function niceApprox(x: number): string {
  const exact = nice(x);
  const dec = String(Math.round(x * 1000) / 1000);
  return /[√/]/.test(exact) ? `${exact} ≈ ${dec}` : exact;
}

/** An angle in degrees, plus radians as a fraction of π when it's a nice one: "60° (π/3)". */
export function niceAngle(rad: number): string {
  const deg = Math.round((rad * 180) / Math.PI * 100) / 100;
  const f = toFraction(rad / Math.PI, 12);
  const piText = f ? (f[0] === 0 ? "0" : `${f[0] === 1 ? "" : f[0]}π${f[1] === 1 ? "" : `/${f[1]}`}`) : `${Math.round(rad * 1000) / 1000} rad`;
  return `${deg}° (${piText})`;
}

/** A vector as text: "(1, -2, √3)" — or "(1, -2)" in 2D. */
export function niceVec(v: Vec, dim: 2 | 3 = 3): string {
  return `(${(dim === 2 ? v.slice(0, 2) : v).map(nice).join(", ")})`;
}

// --- Span, rank and linear independence --------------------------------------------------

/** Rank of a list of vectors (how many independent directions they give: 0–3). */
export function rank(vectors: Vec[]): number {
  const rows = vectors.map((v) => [...v]);
  let r = 0;
  for (let col = 0; col < 3 && r < rows.length; col++) {
    // Pick the row with the largest entry in this column (stable elimination).
    let pivot = r;
    for (let k = r + 1; k < rows.length; k++) if (Math.abs(rows[k][col]) > Math.abs(rows[pivot][col])) pivot = k;
    const scaleRef = Math.max(1, ...rows.map((row) => Math.max(...row.map(Math.abs))));
    if (Math.abs(rows[pivot][col]) < 1e-9 * scaleRef) continue;
    [rows[r], rows[pivot]] = [rows[pivot], rows[r]];
    for (let k = 0; k < rows.length; k++) {
      if (k === r) continue;
      const f = rows[k][col] / rows[r][col];
      for (let c = col; c < 3; c++) rows[k][c] -= f * rows[r][c];
    }
    r++;
  }
  return r;
}

export type SpanShape =
  | { kind: "point" }
  | { kind: "line"; direction: Vec }
  | { kind: "plane"; normal: Vec; basis: [Vec, Vec] }
  | { kind: "space" };

/** What the vectors span: {0}, a line, a plane or all of 3D space (all through the origin). */
export function span(vectors: Vec[]): SpanShape {
  const r = rank(vectors);
  if (r === 0) return { kind: "point" };
  if (r === 1) return { kind: "line", direction: vectors.find((v) => !isZero(v))! };
  if (r === 2) {
    // Two independent vectors from the list, and their normal.
    for (let i = 0; i < vectors.length; i++)
      for (let j = i + 1; j < vectors.length; j++) {
        const n = cross(vectors[i], vectors[j]);
        if (!isZero(n)) return { kind: "plane", normal: n, basis: [vectors[i], vectors[j]] };
      }
  }
  return { kind: "space" };
}

/** Linearly independent? (true when no vector is a combination of the others). */
export const independent = (vectors: Vec[]): boolean => vectors.length > 0 && rank(vectors) === vectors.length;

// --- Lines and planes ------------------------------------------------------------------

/** A line: every point p + t·d. */
export interface Line { p: Vec; d: Vec }
/** A plane: n · x = c (normal n). */
export interface Plane { n: Vec; c: number }

export const planeFromPointNormal = (point: Vec, n: Vec): Plane => ({ n, c: dot(n, point) });

/** The plane through three points (null if they are on one line). */
export function planeFromPoints(a: Vec, b: Vec, c: Vec): Plane | null {
  const n = cross(sub(b, a), sub(c, a));
  return isZero(n) ? null : planeFromPointNormal(a, n);
}

/** Distance from a point to a line. */
export function distancePointLine(q: Vec, l: Line): number {
  return norm(cross(sub(q, l.p), l.d)) / norm(l.d);
}

/** Distance from a point to a plane. */
export function distancePointPlane(q: Vec, pl: Plane): number {
  return Math.abs(dot(pl.n, q) - pl.c) / norm(pl.n);
}

/** The closest point of a line to a point (the foot of the perpendicular). */
export function footOnLine(q: Vec, l: Line): Vec {
  return add(l.p, scale(dot(sub(q, l.p), l.d) / dot(l.d, l.d), l.d));
}

/** The closest point of a plane to a point. */
export function footOnPlane(q: Vec, pl: Plane): Vec {
  return sub(q, scale((dot(pl.n, q) - pl.c) / dot(pl.n, pl.n), pl.n));
}

export type LineLine =
  | { kind: "same" }
  | { kind: "parallel"; distance: number }
  | { kind: "intersect"; point: Vec; angle: number }
  | { kind: "skew"; distance: number; closest: [Vec, Vec] };

/** How two lines meet: the same line, parallel, crossing at a point, or skew (with their distance). */
export function lineLine(a: Line, b: Line): LineLine {
  const n = cross(a.d, b.d);
  const w = sub(b.p, a.p);
  if (isZero(n)) {
    const dist = distancePointLine(b.p, a);
    return dist < 1e-9 ? { kind: "same" } : { kind: "parallel", distance: dist };
  }
  // Closest points: a.p + s a.d and b.p + t b.d.
  const aa = dot(a.d, a.d), bb = dot(b.d, b.d), ab = dot(a.d, b.d);
  const aw = dot(a.d, w), bw = dot(b.d, w);
  const den = aa * bb - ab * ab;
  const s = (aw * bb - ab * bw) / den;
  const t = (ab * aw - aa * bw) / den;
  const pa = add(a.p, scale(s, a.d));
  const pb = add(b.p, scale(t, b.d));
  const dist = norm(sub(pa, pb));
  const ang = angle(a.d, b.d)!;
  if (dist < 1e-7 * Math.max(1, norm(pa))) return { kind: "intersect", point: pa, angle: Math.min(ang, Math.PI - ang) };
  return { kind: "skew", distance: Math.abs(dot(w, n)) / norm(n), closest: [pa, pb] };
}

export type LinePlane =
  | { kind: "inPlane" }
  | { kind: "parallel"; distance: number }
  | { kind: "intersect"; point: Vec; angle: number };

/** How a line meets a plane: lies in it, is parallel to it, or crosses it at a point (and angle). */
export function linePlane(l: Line, pl: Plane): LinePlane {
  const den = dot(pl.n, l.d);
  if (Math.abs(den) < 1e-9 * norm(pl.n) * norm(l.d)) {
    const dist = distancePointPlane(l.p, pl);
    return dist < 1e-9 ? { kind: "inPlane" } : { kind: "parallel", distance: dist };
  }
  const t = (pl.c - dot(pl.n, l.p)) / den;
  // Angle between a line and a plane = 90° − angle between the line and the normal.
  const toNormal = angle(l.d, pl.n)!;
  return { kind: "intersect", point: add(l.p, scale(t, l.d)), angle: Math.abs(Math.PI / 2 - toNormal) };
}

export type PlanePlane =
  | { kind: "same" }
  | { kind: "parallel"; distance: number }
  | { kind: "intersect"; line: Line; angle: number };

/** How two planes meet: the same plane, parallel, or crossing in a line (with the angle between them). */
export function planePlane(a: Plane, b: Plane): PlanePlane {
  const d = cross(a.n, b.n);
  if (isZero(d)) {
    // Parallel: compare the planes after scaling b's normal to a's.
    const k = dot(a.n, b.n) / dot(b.n, b.n);
    const dist = Math.abs(a.c - k * b.c) / norm(a.n);
    return dist < 1e-9 ? { kind: "same" } : { kind: "parallel", distance: dist };
  }
  // A point on both planes: the one closest to the origin, from n1·x = c1, n2·x = c2, d·x = 0.
  const point = scale(1 / dot(d, d), add(scale(a.c, cross(b.n, d)), scale(b.c, cross(d, a.n))));
  const ang = angle(a.n, b.n)!;
  return { kind: "intersect", line: { p: point, d }, angle: Math.min(ang, Math.PI - ang) };
}

/** Text for a plane: "2x − y + 3z = 4" (2D: a line "2x − y = 4"). */
export function planeEquation(pl: Plane, dim: 2 | 3 = 3): string {
  const names = dim === 2 ? ["x", "y"] : ["x", "y", "z"];
  const terms: string[] = [];
  names.forEach((name, i) => {
    const k = pl.n[i];
    if (Math.abs(k) < 1e-10) return;
    const sign = k < 0 ? "−" : "+";
    const size = Math.abs(k);
    const coef = Math.abs(size - 1) < 1e-10 ? "" : nice(size);
    terms.push(`${terms.length === 0 ? (k < 0 ? "−" : "") : ` ${sign} `}${coef}${name}`);
  });
  return `${terms.join("") || "0"} = ${nice(pl.c)}`;
}

/** Text for a line: "(1, 0, 2) + t(3, −1, 1)". */
export function lineEquation(l: Line, dim: 2 | 3 = 3): string {
  return `${niceVec(l.p, dim)} + t${niceVec(l.d, dim)}`;
}

/**
 * Clips the line p + t·d to the box [-r, r]³ (the visible space; or one range per axis). Returns the
 * two ends of the visible part, or null if the line misses the box.
 */
export function clipLineToBox(l: Line, range: number | Vec): [Vec, Vec] | null {
  const box: Vec = typeof range === "number" ? [range, range, range] : range;
  let t0 = -Infinity;
  let t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    const r = box[k];
    if (Math.abs(l.d[k]) < 1e-12) {
      if (Math.abs(l.p[k]) > r + 1e-12) return null;
      continue;
    }
    let a = (-r - l.p[k]) / l.d[k];
    let b = (r - l.p[k]) / l.d[k];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
  }
  if (t0 > t1) return null;
  return [add(l.p, scale(t0, l.d)), add(l.p, scale(t1, l.d))];
}

/** Two unit vectors spanning a plane with normal n (for drawing it). */
export function planeBasis(n: Vec): [Vec, Vec] {
  const helper: Vec = Math.abs(n[0]) < 0.9 * norm(n) ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(n, helper))!;
  const v = unit(cross(n, u))!;
  return [u, v];
}

/**
 * The part of a plane inside the box [-rx, rx] × [-ry, ry] × [-rz, rz], as a
 * flat polygon (its corners in order), or [] if the plane misses the box.
 */
export function planeInBox(pl: Plane, box: Vec): Vec[] {
  if (isZero(pl.n)) return [];
  const foot = scale(pl.c / dot(pl.n, pl.n), pl.n); // the plane's point closest to the origin
  const [u, v] = planeBasis(pl.n);
  const R = 4 * Math.max(...box) + norm(foot);
  let poly: Vec[] = [
    add(foot, add(scale(R, u), scale(R, v))),
    add(foot, add(scale(-R, u), scale(R, v))),
    add(foot, add(scale(-R, u), scale(-R, v))),
    add(foot, add(scale(R, u), scale(-R, v)))
  ];
  // Cut the big square by each of the 6 faces of the box (Sutherland–Hodgman).
  for (let k = 0; k < 3; k++) {
    for (const sign of [1, -1]) {
      const inside = (q: Vec) => sign * q[k] <= box[k] + 1e-9;
      const next: Vec[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const ina = inside(a);
        const inb = inside(b);
        if (ina) next.push(a);
        if (ina !== inb) {
          const t = (sign * box[k] - a[k]) / (b[k] - a[k]);
          next.push(add(a, scale(t, sub(b, a))));
        }
      }
      poly = next;
      if (poly.length === 0) return [];
    }
  }
  return poly;
}
