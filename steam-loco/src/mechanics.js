// ============================================================================
//  MECHANICS: everything that moves is derived from ONE crank angle theta(t).
//  Piston, crosshead, connecting-rod angle, wheel rotation, slide valve and
//  chimney exhaust beats are all exact functions of theta, so the linkage
//  geometry is correct on every frame.
//
//  Angle convention: theta grows as the loco moves forward (+x). The left crank
//  pin sits at (r·cosθ, −r·sinθ) relative to the axle (the wheel turns clockwise
//  seen from +z). The right side leads by 90° ("quartered"), as on real locos.
// ============================================================================
import { VIDEO, SPEED } from './timelineConfig.js';
import { smoothstep, mod } from './util.js';

export const GEO = {
  wheelR: 7,        // driving-wheel radius (voxels)
  axleY: 7,         // axle height above the rail top
  axles: [-16, 0, 16],
  mainAxle: 0,      // the connecting rod drives the middle axle
  crankR: 3.5,      // crank radius → piston stroke = 7
  rodL: 20,         // connecting-rod length (crank pin → crosshead pin)
  pistonRod: 12,    // crosshead pin → piston centre
  cylZ: 12,         // cylinder centre line |z|
  valveTravel: 1.6, // slide-valve eccentric throw e
  lap: 0.4,         // steam lap → cut-off at ~91 % of stroke
  advance: (20 * Math.PI) / 180, // angle of advance δ → lead + early release
  rightPhase: Math.PI / 2,       // right side leads by 90°
  valveRest: 32,    // x of valve centre at mid-travel
};

const D = VIDEO.duration;
const DT = 1 / 1200;
const N = Math.round(D / DT);

// ---- speed profile: rps(t) = a(t)·cruise + b(t) ----------------------------
function rpsParts(t) {
  const k = SPEED.keys;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1].t) i++;
  const k0 = k[i], k1 = k[i + 1];
  const u = smoothstep((t - k0.t) / Math.max(1e-6, k1.t - k0.t));
  const p = (key) => (key.rps === 'cruise' ? [1, 0] : [0, key.rps]);
  const [a0, b0] = p(k0), [a1, b1] = p(k1);
  return [a0 + (a1 - a0) * u, b0 + (b1 - b0) * u];
}

// Solve the cruise speed so total revolutions are a multiple of the scenery period.
let A = 0, B = 0;
const aTab = new Float64Array(N + 1), bTab = new Float64Array(N + 1);
for (let i = 0; i <= N; i++) { const [a, b] = rpsParts(i * DT); aTab[i] = a; bTab[i] = b; }
for (let i = 0; i < N; i++) { A += 0.5 * (aTab[i] + aTab[i + 1]) * DT; B += 0.5 * (bTab[i] + bTab[i + 1]) * DT; }
const m = SPEED.sceneryPeriodRevs;
export const TOTAL_REVS = Math.max(m, Math.round((A * SPEED.cruiseNominal + B) / m) * m);
export const CRUISE_RPS = (TOTAL_REVS - B) / A;

const thetaTab = new Float64Array(N + 1);
for (let i = 0; i < N; i++) {
  const r0 = aTab[i] * CRUISE_RPS + bTab[i], r1 = aTab[i + 1] * CRUISE_RPS + bTab[i + 1];
  thetaTab[i + 1] = thetaTab[i] + Math.PI * (r0 + r1) * DT; // 2π · avg(r) · dt
}
const THETA_LOOP = 2 * Math.PI * TOTAL_REVS;
thetaTab[N] = THETA_LOOP; // remove round-off: exact loop

/** Crank angle (rad), continuous and periodic-extended outside [0, D]. */
export function theta(t) {
  const n = Math.floor(t / D);
  const tt = t - n * D;
  const f = tt / DT, i = Math.min(N - 1, Math.floor(f)), u = f - i;
  return thetaTab[i] + (thetaTab[i + 1] - thetaTab[i]) * u + n * THETA_LOOP;
}
export function rps(t) { const [a, b] = rpsParts(mod(t, D)); return a * CRUISE_RPS + b; }

export const SCENERY_PERIOD = 2 * Math.PI * GEO.wheelR * m; // world units
export const distance = (t) => GEO.wheelR * theta(t);
export const groundSpeed = (t) => 2 * Math.PI * GEO.wheelR * rps(t);

// ---- slider-crank -----------------------------------------------------------
/** Crank pin relative to its axle centre. */
export function crankPin(th) { return { x: GEO.crankR * Math.cos(th), y: -GEO.crankR * Math.sin(th) }; }
/** Crosshead pin x (relative to main axle): exact slider-crank. */
export function crossheadX(th) {
  const r = GEO.crankR, L = GEO.rodL, s = Math.sin(th);
  return r * Math.cos(th) + Math.sqrt(L * L - r * r * s * s);
}
/** Valve displacement toward the BACK of the cylinder. Positive = front port side open. */
export function valveDisp(th) { return GEO.valveTravel * Math.sin(th + GEO.advance); }
/**
 * Port state for each end of a double-acting cylinder with an outside-admission D slide valve.
 * front: 'admit' | 'closed' | 'exhaust' (same for back).
 */
export function ports(th) {
  const v = valveDisp(th), l = GEO.lap;
  return {
    v,
    front: v > l ? 'admit' : v < 0 ? 'exhaust' : 'closed',
    back: v < -l ? 'admit' : v > 0 ? 'exhaust' : 'closed',
  };
}

/** Everything a frame needs, sampled once. */
export function sample(t) {
  const th = theta(t);
  const sides = [th, th + GEO.rightPhase].map((a) => ({
    theta: a,
    pin: crankPin(a),
    xh: crossheadX(a),
    ports: ports(a),
  }));
  return { t, theta: th, rps: rps(t), dist: distance(t), left: sides[0], right: sides[1] };
}

// ---- exhaust beats ------------------------------------------------------------
// An exhaust beat happens when either end of either cylinder opens to exhaust,
// i.e. when (θ_side + δ) crosses a multiple of π. That gives 4 beats per wheel turn.
export const PUFFS = (() => {
  const ev = [];
  const t0 = -4, t1 = D + 4, step = 1 / 600;
  const count = (t, ph) => Math.floor((theta(t) + ph + GEO.advance) / Math.PI);
  for (const [side, ph] of [[0, 0], [1, GEO.rightPhase]]) {
    let prev = count(t0, ph);
    for (let t = t0 + step; t <= t1; t += step) {
      const c = count(t, ph);
      if (c !== prev) {
        // bisection for an exact time
        let lo = t - step, hi = t;
        for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (count(mid, ph) === prev) lo = mid; else hi = mid; }
        const per = 2 * TOTAL_REVS; // beats per side per loop
        ev.push({ t: hi, side, seed: mod(c, per) * 2 + side });
        prev = c;
      }
    }
  }
  return ev.sort((a, b) => a.t - b.t);
})();
