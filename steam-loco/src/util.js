export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const frac = (x) => x - Math.floor(x);
export const mod = (x, m) => ((x % m) + m) % m;
export const smoothstep = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeInOutCubic = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeInCubic = (u) => { u = clamp(u); return u * u * u; };
export const easeOutBack = (u) => { u = clamp(u); const c = 1.6; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };

/** 0 → 1 across a [start, end] cue window, smoothstepped. */
export const ramp = (t, [a, b]) => smoothstep((t - a) / (b - a));
/** Linear 0 → 1 across a window (no easing). */
export const lin = (t, [a, b]) => clamp((t - a) / (b - a));

/** Deterministic hash → [0, 1). Accepts integers or half-integers. */
export function hash3(a, b = 0, c = 0) {
  let h = 0x811c9dc5 ^ Math.imul(Math.round(a * 2) | 0, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) ^ Math.imul(Math.round(b * 2) | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) ^ Math.imul(Math.round(c * 2) | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
