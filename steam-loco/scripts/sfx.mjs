// ============================================================================
//  Procedural sound effects → audio/sfx.wav (48 kHz mono, 40 s).
//  Every sound is synthesised here (no samples, no copyright issues) and timed
//  from the SAME mechanics as the picture: chuffs come from the exhaust beats,
//  clanks from crank dead-centres, hiss from the slide-valve port state, etc.
//  Run: npm run sfx   (npm run render / npm run encode run it automatically)
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIDEO, CUES, LABELS, PULSES } from '../src/timelineConfig.js';
import { PUFFS, theta, rps, ports, GEO } from '../src/mechanics.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SR = 48000, N = Math.round(VIDEO.duration * SR);
const out = new Float32Array(N);

// ---- tiny DSP toolkit -------------------------------------------------------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const ramp = (t, [a, b]) => smooth((t - a) / (b - a));
class Biquad { // RBJ cookbook
  constructor(type, f, q = 0.707) { this.set(type, f, q); this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  set(type, f, q) {
    const w = (2 * Math.PI * f) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = al; b1 = 0; b2 = -al; } // band-pass
    a0 = 1 + al; a1 = -2 * c; a2 = 1 - al;
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
const at = (t) => Math.round(t * SR);
function addVoice(t0, dur, fn) { // fn(localTime, i) → sample
  const s0 = Math.max(0, at(t0)), s1 = Math.min(N, at(t0 + dur));
  for (let i = s0; i < s1; i++) out[i] += fn(i / SR - t0, i);
}

// ---- 1. CHUFF: one per exhaust beat (4 per wheel turn) -----------------------
for (const e of PUFFS) {
  if (e.t < -0.5 || e.t > VIDEO.duration) continue;
  const r = rng(e.seed * 7919 + 1), speed = rps(e.t);
  const dur = clamp(0.42 / Math.max(0.6, speed), 0.12, 0.5);
  const body = new Biquad('bp', 140 + 40 * r(), 1.2), air = new Biquad('bp', 900 + 500 * r(), 0.9), lp = new Biquad('lp', 3200);
  const g = (0.55 + 0.25 * r()) * (e.side ? 0.85 : 1);
  addVoice(e.t, dur, (lt) => {
    const env = Math.min(1, lt / 0.006) * Math.exp(-lt / (dur * 0.28));
    const n = r() * 2 - 1;
    return g * env * lp.run(1.6 * body.run(n) + 0.9 * air.run(n));
  });
}

// ---- 2. ROD CLANK: crank pins pass dead centre (2 per turn per side) ---------
{
  const step = 1 / 2000;
  for (const [side, ph] of [[0, 0], [1, GEO.rightPhase]]) {
    let prev = Math.floor((theta(0) + ph) / Math.PI);
    for (let t = step; t < VIDEO.duration; t += step) {
      const c = Math.floor((theta(t) + ph) / Math.PI);
      if (c === prev) continue;
      prev = c;
      const r = rng(c * 31 + side), parts = [[1840, 1], [2730, 0.6], [4110, 0.35], [620, 0.5]];
      const g = 0.09 * (0.7 + 0.6 * r()) * (side ? 0.8 : 1);
      addVoice(t, 0.09, (lt) => {
        let s = 0;
        for (const [f, a] of parts) s += a * Math.sin(2 * Math.PI * f * (1 + 0.01 * side) * lt);
        return g * s * Math.exp(-lt / 0.018);
      });
    }
  }
}

// ---- 3. RAIL CLICKETY-CLACK: 3 axles cross a rail joint every 2 wheel turns ---
{
  const joint = 2 * 2 * Math.PI * GEO.wheelR, dist = (t) => GEO.wheelR * theta(t), step = 1 / 2000;
  for (const ax of GEO.axles) {
    let prev = Math.floor((dist(0) + ax) / joint);
    for (let t = step; t < VIDEO.duration; t += step) {
      const c = Math.floor((dist(t) + ax) / joint);
      if (c === prev) continue;
      prev = c;
      const bp = new Biquad('bp', 2400, 3), lp = new Biquad('bp', 220, 2), r = rng(c * 97 + ax + 500);
      addVoice(t, 0.07, (lt) => { const n = r() * 2 - 1; return 0.22 * Math.exp(-lt / 0.012) * (bp.run(n) + 1.5 * lp.run(n)); });
    }
  }
}

// ---- 4. RUMBLE: wheels on rails, scales with speed ---------------------------
{
  const r = rng(4242), lp = new Biquad('lp', 90, 0.8), lp2 = new Biquad('lp', 400, 0.7);
  for (let i = 0; i < N; i++) {
    const t = i / SR, sp = clamp(rps(t) / 1.4, 0, 1.2);
    out[i] += (0.35 * lp.run(r() * 2 - 1) + 0.05 * lp2.run(r() * 2 - 1)) * (0.25 + 0.75 * sp);
  }
}

// ---- 5. FIRE: low roar + crackles while the boiler is cut open ---------------
{
  const r = rng(77), roar = new Biquad('lp', 260, 0.9), roar2 = new Biquad('bp', 700, 0.7);
  const open = (t) => ramp(t, CUES.boilerPeelOpen) * (1 - ramp(t, CUES.boilerPeelClose));
  for (let i = 0; i < N; i++) {
    const t = i / SR, a = open(t) * (0.4 + 0.6 * ramp(t, CUES.fireFlare));
    const n = r() * 2 - 1, y = roar.run(n), z = roar2.run(n);
    if (a > 0.001) out[i] += a * (0.5 * y + 0.12 * z);
  }
  const rc = rng(78);
  for (let t = CUES.boilerPeelOpen[0]; t < CUES.boilerPeelClose[1]; t += 0.02 + 0.09 * rc()) {
    const a = open(t) * ramp(t, CUES.fireFlare);
    if (a <= 0 || rc() > 0.6) continue;
    const hp = new Biquad('hp', 1500 + 3000 * rc()), g = 0.25 * a * (0.3 + rc()), d = 0.004 + 0.01 * rc(), rr = rng(Math.round(t * 1e4));
    addVoice(t, d * 6, (lt) => g * Math.exp(-lt / d) * hp.run(rr() * 2 - 1));
  }
}

// ---- 6. BOILING: little bubble pops (rising-pitch blips) ---------------------
{
  const rb = rng(91);
  const open = (t) => ramp(t, CUES.boilerPeelOpen) * (1 - ramp(t, CUES.boilerPeelClose));
  for (let t = CUES.boiling[0]; t < CUES.boilerPeelClose[1]; t += 0.025 + 0.06 * rb()) {
    const a = open(t) * ramp(t, CUES.boiling);
    if (a <= 0 || rb() > 0.7) continue;
    const f0 = 380 + 500 * rb(), g = 0.09 * a * (0.4 + rb());
    addVoice(t, 0.05, (lt) => g * Math.sin(2 * Math.PI * (f0 * lt + 0.5 * 9000 * lt * lt)) * Math.exp(-lt / 0.014));
  }
  // steam building in the dome: a slow rising hiss
  const r = rng(92), hp = new Biquad('hp', 3000);
  addVoice(CUES.domeFill[0], CUES.boilerPeelClose[1] - CUES.domeFill[0], (lt) => {
    const t = CUES.domeFill[0] + lt;
    return 0.08 * ramp(t, CUES.domeFill) * (1 - ramp(t, CUES.boilerPeelClose)) * hp.run(r() * 2 - 1);
  });
}

// ---- 7. STEAM HISS in the valve chest/cylinder: pulses with each admission ----
{
  const r = rng(55), hp = new Biquad('hp', 2200), bp = new Biquad('bp', 5000, 0.8);
  const open = (t) => ramp(t, CUES.valvePeelOpen) * (1 - ramp(t, CUES.valveCylPeelClose));
  let env = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, a = open(t);
    const n = r() * 2 - 1, y = hp.run(n), z = bp.run(n);
    if (a <= 0.001) { env = 0; continue; }
    const p = ports(theta(t));
    const target = p.front === 'admit' || p.back === 'admit' ? 1 : p.front === 'exhaust' || p.back === 'exhaust' ? 0.45 : 0.15;
    env += (target - env) * 0.0015;
    out[i] += a * env * (0.1 * y + 0.06 * z);
  }
}

// ---- 8. EXPLODE / REASSEMBLE / PEEL: whoosh, clunk and voxel sparkle ---------
function whoosh(t0, dur, up, g) {
  const r = rng(Math.round(t0 * 100)), bp = new Biquad('bp', 400, 1.2);
  addVoice(t0, dur, (lt) => {
    const u = lt / dur, f = up ? 300 + 2200 * u : 2500 - 2200 * u;
    if (((lt * SR) | 0) % 64 === 0) bp.set('bp', f, 1.2);
    return g * Math.sin(Math.PI * u) ** 2 * bp.run(r() * 2 - 1);
  });
}
function clunk(t0, g) {
  const r = rng(Math.round(t0 * 1000)), lp = new Biquad('lp', 180);
  addVoice(t0, 0.35, (lt) => g * Math.exp(-lt / 0.07) * (lp.run(r() * 2 - 1) * 2 + 0.6 * Math.sin(2 * Math.PI * 70 * lt)) + 0.3 * g * Math.exp(-lt / 0.03) * Math.sin(2 * Math.PI * 1500 * lt));
}
function sparkle(t0, dur, g) { // tiny clicks as voxels fly
  const r = rng(Math.round(t0 * 77));
  for (let k = 0; k < dur * 40; k++) {
    const t = t0 + r() * dur, f = 1800 + 2500 * r(), gg = g * (0.4 + 0.6 * r());
    addVoice(t, 0.02, (lt) => gg * Math.sin(2 * Math.PI * f * lt) * Math.exp(-lt / 0.004));
  }
}
whoosh(CUES.explode[0] - 0.1, CUES.explode[1] - CUES.explode[0] + 0.3, true, 0.5);
clunk(CUES.reassemble[1] - 0.05, 0.6);
whoosh(CUES.reassemble[0], CUES.reassemble[1] - CUES.reassemble[0], false, 0.35);
for (const c of ['boilerPeelOpen', 'boilerPeelClose', 'valvePeelOpen', 'cylPeelOpen', 'valveCylPeelClose']) sparkle(CUES[c][0], CUES[c][1] - CUES[c][0], 0.06);

// ---- 9. LABEL + WORD BLIPS: soft 8-bit pings --------------------------------
function blip(t0, f, g, dur = 0.09) {
  addVoice(t0, dur, (lt) => {
    const sq = Math.sign(Math.sin(2 * Math.PI * f * lt)) * 0.5 + Math.sin(2 * Math.PI * f * 2 * lt) * 0.3;
    return g * sq * Math.min(1, lt / 0.003) * Math.exp(-lt / (dur * 0.35));
  });
}
LABELS.forEach((l, i) => { blip(l.start, 660 * 2 ** (i * 2 / 12), 0.07); blip(l.start + 0.06, 990 * 2 ** (i * 2 / 12), 0.05); });
PULSES.forEach((p, i) => blip(p.t, 523 * 2 ** ((i * 4) / 12), 0.08, 0.14));

// ---- 10. WHISTLE after the last word --------------------------------------
{
  const t0 = CUES.whistle[0], dur = CUES.whistle[1] - CUES.whistle[0], r = rng(5), bp = new Biquad('bp', 1200, 2);
  addVoice(t0, dur, (lt) => {
    const env = smooth(lt / 0.12) * (1 - smooth((lt - (dur - 0.35)) / 0.35));
    const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * lt);
    let s = 0;
    for (const [f, a] of [[587, 1], [740, 0.8], [880, 0.6]]) s += a * Math.sin(2 * Math.PI * f * vib * lt);
    return 0.11 * env * (s + 0.8 * bp.run(r() * 2 - 1));
  });
}

// ---- normalise (peak −6 dBFS) and write 16-bit WAV ------------------------
let peak = 0;
for (const v of out) peak = Math.max(peak, Math.abs(v));
const gain = peak > 0 ? 0.5 / peak : 1;
const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(clamp(out[i] * gain, -1, 1) * 32767), 44 + i * 2);
fs.mkdirSync(path.join(root, 'audio'), { recursive: true });
fs.writeFileSync(path.join(root, 'audio', 'sfx.wav'), buf);
console.log('Wrote audio/sfx.wav');
