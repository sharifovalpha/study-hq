// Procedural sound effects → audio/sfx.wav (48 kHz mono), timed from the sound list the page
// exported (output/range.json: [time, kind] in narration seconds). Kinds: swell (section card),
// whoosh (new scene), blip (a line appears), error (a formula gets crossed out).
// Kept quiet on purpose: encode.mjs also ducks them under the voice.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = JSON.parse(fs.readFileSync(path.join(root, 'output', 'range.json'), 'utf8'));
const SR = 48000, D = v.frames / v.fps, N = Math.round(D * SR), out = new Float32Array(N);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
class Biquad {
  constructor(type, f, q = 0.707) { this.type = type; this.q = q; this.set(f); this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  set(f) {
    const w = (2 * Math.PI * Math.min(f, SR * 0.45)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * this.q);
    let b0, b1, b2;
    if (this.type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (this.type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al; this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = (-2 * c) / a0; this.a2 = (1 - al) / a0;
  }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
// local time lt is clamped at 0 (a negative time to a fractional power would give NaN)
function add(t0, dur, fn) { const s0 = Math.max(0, Math.round(t0 * SR)), s1 = Math.min(N, Math.round((t0 + dur) * SR)); for (let i = s0; i < s1; i++) out[i] += fn(Math.max(0, i / SR - t0)); }
let seed = 1;

function whoosh(tPeak, dur = 0.5, g = 0.16) {
  const r = rng(seed++), bp = new Biquad('bp', 500, 1.2);
  add(tPeak - dur, dur + 0.35, (lt) => {
    const u = lt / dur, env = u < 1 ? Math.pow(u, 2.2) : Math.exp(-(lt - dur) / 0.09);
    bp.set(250 + 3200 * Math.min(1, u) ** 2);
    return g * env * bp.run(r() * 2 - 1) * 2;
  });
}
function blip(t, f, g = 0.05, d = 0.07) { add(t, d * 4, (lt) => g * Math.sin(2 * Math.PI * f * lt) * Math.exp(-lt / d) * Math.min(1, lt / 0.003)); }
function chime(t, f = 660, g = 0.08) { for (const [m, a] of [[1, 1], [2, 0.35], [3.01, 0.15]]) add(t, 2.2, (lt) => g * a * Math.sin(2 * Math.PI * f * m * lt) * Math.exp(-lt / (0.8 / m)) * Math.min(1, lt / 0.004)); }
function pad(t, dur = 2.2, g = 0.07) { // soft low chord swelling in and out under a section card
  for (const f of [110, 164.8, 220]) add(t, dur, (lt) => g * Math.sin(2 * Math.PI * f * lt) * Math.sin(Math.PI * lt / dur) ** 2);
}
function buzz(t, g = 0.07) { const lp = new Biquad('lp', 700); add(t, 0.28, (lt) => g * lp.run(Math.sign(Math.sin(2 * Math.PI * 92 * lt))) * Math.exp(-lt / 0.1)); }

const NOTES = [880, 988, 1047, 1175, 1319]; // a small pentatonic-ish set so blips don't all sound the same
let k = 0, lastBlip = -9;
for (const [at, kind] of v.sounds) {
  const t = at - v.from;
  if (t < 0 || t > D) continue;
  if (kind === 'swell') { pad(t - 0.3); chime(t + 0.25, 523, 0.06); }
  else if (kind === 'whoosh') whoosh(t, 0.45, 0.13);
  else if (kind === 'error') buzz(t);
  else if (kind === 'blip') { if (t - lastBlip > 0.25) blip(t, NOTES[k++ % NOTES.length]); lastBlip = t; }
}

let peak = 0; for (const x of out) peak = Math.max(peak, Math.abs(x));
const g = peak > 0.89 ? 0.89 / peak : 1;
const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * g)) * 32767), 44 + i * 2);
fs.writeFileSync(path.join(root, 'audio', 'sfx.wav'), buf);
console.log(`sfx → audio/sfx.wav (${D.toFixed(1)} s, ${v.sounds.length} sounds, peak ${peak.toFixed(2)})`);
