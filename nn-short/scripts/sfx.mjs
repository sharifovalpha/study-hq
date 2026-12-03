// Procedural sound effects → audio/sfx.wav (48 kHz mono). No samples: everything is
// synthesised and timed from the same config as the picture. Mixed under the music by encode.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIDEO, SCENES, SCENE, HIT, HIT2 } from '../src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data', 'nn.json'), 'utf8'));
const SR = 48000, N = Math.round(VIDEO.duration * SR), out = new Float32Array(N);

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
function add(t0, dur, fn) { const s0 = Math.max(0, Math.round(t0 * SR)), s1 = Math.min(N, Math.round((t0 + dur) * SR)); for (let i = s0; i < s1; i++) out[i] += fn(Math.max(0, i / SR - t0)); }
let seed = 1;

// --- building blocks ---------------------------------------------------------
function whoosh(tEnd, dur = 0.45, g = 0.35, up = true) { // filtered-noise sweep peaking at tEnd
  const r = rng(seed++), bp = new Biquad('bp', 500, 1.4);
  add(tEnd - dur, dur + 0.25, (lt) => {
    const u = lt / dur, env = u < 1 ? Math.pow(u, 2.2) : Math.exp(-(lt - dur) / 0.06);
    bp.set(up ? 300 + 4200 * Math.min(1, u) ** 2 : 4500 - 4000 * Math.min(1, u));
    return g * env * bp.run(r() * 2 - 1) * 2.2;
  });
}
function blip(t, f = 1200, g = 0.18, d = 0.09) { add(t, d * 3, (lt) => g * Math.sin(2 * Math.PI * f * lt) * Math.exp(-lt / d) * Math.min(1, lt / 0.002)); }
function tick(t, g = 0.15) { const r = rng(seed++), hp = new Biquad('hp', 2500); add(t, 0.04, (lt) => g * hp.run(r() * 2 - 1) * Math.exp(-lt / 0.008)); }
function chime(t, f = 880, g = 0.16) { for (const [m, a] of [[1, 1], [2, 0.4], [3.01, 0.2]]) add(t, 1.4, (lt) => g * a * Math.sin(2 * Math.PI * f * m * lt) * Math.exp(-lt / (0.45 / m)) * Math.min(1, lt / 0.003)); }
function riser(t0, t1, g = 0.3) {
  const r = rng(seed++), bp = new Biquad('bp', 200, 2); let ph = 0;
  add(t0, t1 - t0, (lt) => {
    const u = lt / (t1 - t0); bp.set(200 + 5000 * u * u); ph += 2 * Math.PI * (80 + 340 * u * u) / SR;
    return g * u * u * (bp.run(r() * 2 - 1) * 1.6 + 0.35 * Math.sin(ph));
  });
}
function boom(t, g = 0.9) {
  const r = rng(seed++), lp = new Biquad('lp', 900); let ph = 0;
  add(t, 2.6, (lt) => {
    ph += 2 * Math.PI * (34 + 60 * Math.exp(-lt / 0.09)) / SR;
    return g * (Math.sin(ph) * Math.exp(-lt / 0.9) + 0.5 * lp.run(r() * 2 - 1) * Math.exp(-lt / 0.25)) * Math.min(1, lt / 0.004);
  });
}
function glitch(t, g = 0.25) {
  const r = rng(seed++); let hold = 0, v = 0;
  add(t, 0.16, (lt) => { if (hold-- <= 0) { v = r() * 2 - 1; hold = 20 + Math.floor(r() * 120); } return g * v * Math.exp(-lt / 0.06) * (Math.sin(2 * Math.PI * 140 * lt) > 0 ? 1 : 0.4); });
}
function bounce(t, f = 180, g = 0.35) { add(t, 0.35, (lt) => g * Math.sin(2 * Math.PI * (f + 260 * Math.exp(-lt / 0.03)) * lt) * Math.exp(-lt / 0.09)); }

// --- cue sheet (local times match src/scenes.js) ------------------------------
const S = (id) => SCENE[id].start;
for (const sc of SCENES) if (sc.index > 0) whoosh(sc.start, 0.42, sc.id === 'huge' ? 0.25 : 0.33);
// hook: the title lands, the ball rolls into the valley
blip(S('hook') + 0.05, 660, 0.12, 0.2); chime(S('hook') + 1.5, 784, 0.14);
{ const r = rng(77), lp = new Biquad('lp', 380); add(S('hook') + 1.7, 2.0, (lt) => 0.22 * lp.run(r() * 2 - 1) * Math.sin(Math.PI * lt / 2.0)); }
// neuron: signals arrive, it fires, output appears
tick(S('neuron') + 1.25, 0.2); blip(S('neuron') + 1.22, 520, 0.2, 0.15); blip(S('neuron') + 1.9, 1046, 0.16);
// line: the line draws, three students pop in
whoosh(S('line') + 1.05, 0.6, 0.2); [1.2, 1.5, 1.8].forEach((d, i) => blip(S('line') + d, 880 + 220 * i, 0.15));
// layers: a soft tick on each neuron column
[0.05, 0.35, 0.65, 0.95].forEach((d) => tick(S('layers') + d, 0.14));
// bend: the border sweeps into a curve
whoosh(S('bend') + 1.4, 0.85, 0.3); chime(S('bend') + 1.45, 660, 0.1);
// wrong: squares appear, then the line settles
blip(S('wrong') + 0.5, 440, 0.12, 0.12); whoosh(S('wrong') + 4.4, 2.1, 0.12, false);
// landscape: the surface rises
riser(S('landscape'), S('landscape') + 1.3, 0.16);
// downhill: one tick per gradient-descent step
for (let i = 1; i <= 26; i++) tick(S('downhill') + 0.3 + i * 3.3 / 26, 0.12 * (1 - i / 34));
// backprop: forward ticks down, rising blips back up, a chime when the gradient arrives
[0, 1, 2].forEach((e) => { tick(S('backprop') + 0.15 + (e + 1) * 0.3, 0.13); blip(S('backprop') + 1.25 + (e + 1) * 0.45, 700 + 200 * e, 0.15); });
chime(S('backprop') + 2.65, 988, 0.15);
// chaos: each overshoot bounces harder, then glitches
for (let i = 1; i < data.fit.bad.length; i++) { const t = S('chaos') + 0.25 + i * 3 / (data.fit.bad.length - 1); bounce(t, 160 + 25 * i, Math.min(0.5, 0.12 + 0.035 * i)); if (i >= 7) glitch(t + 0.02, 0.06 * (i - 5)); }
// learn: accelerating ticks through the training snapshots, a chime at 100%
{
  const D = SCENE.learn.end - SCENE.learn.start, snaps = data.spiral.snaps, L = Math.log10(snaps[snaps.length - 1].epoch + 1);
  const tOf = (ep) => S('learn') + 0.3 + (Math.log10(ep + 1) / L) * (D - 0.75);
  let last = -1; for (const s of snaps) { const t = tOf(s.epoch); if (t - last > 0.07) { tick(t, 0.09); last = t; } }
  chime(tOf(snaps.find((s) => s.acc >= 0.999).epoch), 1318, 0.16);
}
// huge: riser into the hit, a deep boom on 175 billion, another on "even larger"
riser(S('huge') + 0.3, HIT, 0.32); boom(HIT, 0.85); boom(HIT2, 0.6);

// --- write -------------------------------------------------------------------
let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
const k = peak > 0.89 ? 0.89 / peak : 1;
const buf = Buffer.alloc(44 + N * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * k)) * 32767), 44 + i * 2);
fs.mkdirSync(path.join(root, 'audio'), { recursive: true });
fs.writeFileSync(path.join(root, 'audio', 'sfx.wav'), buf);
console.log(`sfx → audio/sfx.wav (${VIDEO.duration} s, peak ${peak.toFixed(2)})`);
