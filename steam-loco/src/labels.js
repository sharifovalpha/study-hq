// Crisp pixel-font labels + preview HUD, drawn on the full-res 2D canvas.
import { LABELS, SAFE_ZONE, BEATS, CUES, VIDEO } from './timelineConfig.js';
import { clamp } from './util.js';
import { CAPTIONS, CAPTION_CHUNKS } from './captions.js';

// 5×7 bitmap font (deterministic on every machine; no web fonts needed).
const G = {
  A: '01110,10001,10001,11111,10001,10001,10001', B: '11110,10001,10001,11110,10001,10001,11110',
  C: '01110,10001,10000,10000,10000,10001,01110', D: '11110,10001,10001,10001,10001,10001,11110',
  E: '11111,10000,10000,11110,10000,10000,11111', F: '11111,10000,10000,11110,10000,10000,10000',
  G: '01110,10001,10000,10111,10001,10001,01111', H: '10001,10001,10001,11111,10001,10001,10001',
  I: '01110,00100,00100,00100,00100,00100,01110', J: '00111,00010,00010,00010,00010,10010,01100',
  K: '10001,10010,10100,11000,10100,10010,10001', L: '10000,10000,10000,10000,10000,10000,11111',
  M: '10001,11011,10101,10101,10001,10001,10001', N: '10001,10001,11001,10101,10011,10001,10001',
  O: '01110,10001,10001,10001,10001,10001,01110', P: '11110,10001,10001,11110,10000,10000,10000',
  Q: '01110,10001,10001,10001,10101,10010,01101', R: '11110,10001,10001,11110,10100,10010,10001',
  S: '01111,10000,10000,01110,00001,00001,11110', T: '11111,00100,00100,00100,00100,00100,00100',
  U: '10001,10001,10001,10001,10001,10001,01110', V: '10001,10001,10001,10001,10001,01010,00100',
  W: '10001,10001,10001,10101,10101,10101,01010', X: '10001,10001,01010,00100,01010,10001,10001',
  Y: '10001,10001,01010,00100,00100,00100,00100', Z: '11111,00001,00010,00100,01000,10000,11111',
  0: '01110,10001,10011,10101,11001,10001,01110', 1: '00100,01100,00100,00100,00100,00100,01110',
  2: '01110,10001,00001,00010,00100,01000,11111', 3: '11111,00010,00100,00010,00001,10001,01110',
  4: '00010,00110,01010,10010,11111,00010,00010', 5: '11111,10000,11110,00001,00001,10001,01110',
  6: '00110,01000,10000,11110,10001,10001,01110', 7: '11111,00001,00010,00100,01000,01000,01000',
  8: '01110,10001,10001,01110,10001,10001,01110', 9: '01110,10001,10001,01111,00001,00010,01100',
  '&': '01100,10010,10100,01000,10101,10010,01101', ':': '00000,01100,01100,00000,01100,01100,00000',
  '.': '00000,00000,00000,00000,00000,01100,01100', '-': '00000,00000,00000,11111,00000,00000,00000',
  '/': '00001,00010,00010,00100,01000,01000,10000', '>': '01000,00100,00010,00001,00010,00100,01000',
  ' ': '00000,00000,00000,00000,00000,00000,00000',
  ',': '00000,00000,00000,00000,01100,00100,01000', '?': '01110,10001,00001,00010,00100,00000,00100',
  '!': '00100,00100,00100,00100,00100,00000,00100', "'": '00100,00100,01000,00000,00000,00000,00000',
};
const GLYPH = Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.split(',')]));

export function textWidth(str, s) { return str.length * 6 * s - s; }
export function drawText(ctx, str, x, y, s, color) {
  ctx.fillStyle = color;
  let cx = x;
  for (const ch of str.toUpperCase()) {
    const g = GLYPH[ch] || GLYPH[' '];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '1') ctx.fillRect(cx + c * s, y + r * s, s, s);
    cx += 6 * s;
  }
}
const snap = (v, g = 3) => Math.round(v / g) * g;

/**
 * Draw the mechanical labels.
 * anchors: { [assembly]: {x, y} } in output pixels.
 */
export function drawLabels(ctx, t, anchors) {
  const S = 6, pad = 21, border = 6;
  for (const lb of LABELS) {
    if (t < lb.start || t > lb.end + 0.05) continue;
    const inP = clamp((t - lb.start) / 0.24), outP = clamp((t - (lb.end - 0.16)) / 0.16);
    const show = Math.floor(inP * 6) / 6 * (1 - Math.ceil(outP * 6) / 6); // stepped pixel wipe
    if (show <= 0) continue;
    const a = anchors[lb.assembly];
    const tw = textWidth(lb.text, S), w = tw + pad * 2, h = 7 * S + pad * 2;
    // place above the anchor, clamped into the Shorts safe zone
    let x = (a ? a.x : 540) - w / 2 + (lb.offset?.[0] ?? 0);
    let y = (a ? a.y : 700) - h - 150 + (lb.offset?.[1] ?? 0);
    x = snap(clamp(x, SAFE_ZONE.left, SAFE_ZONE.right - w));
    y = snap(clamp(y, SAFE_ZONE.top, SAFE_ZONE.bottom - h));
    // leader line (pixel dots) + anchor marker
    if (a) {
      const lx = x + w / 2, ly = y + h, n = Math.max(1, Math.floor(Math.hypot(a.x - lx, a.y - ly) / 15));
      const vis = Math.floor(n * show);
      for (let i = 0; i <= vis; i++) {
        const px = snap(lx + (a.x - lx) * (i / n)), py = snap(ly + (a.y - ly) * (i / n));
        ctx.fillStyle = 'rgba(8,12,22,0.8)'; ctx.fillRect(px - 3, py - 3, 12, 12);
        ctx.fillStyle = lb.color; ctx.fillRect(px, py, 6, 6);
      }
      if (show >= 1) {
        const pulse = 3 * Math.round(2 + 2 * Math.sin(t * 12));
        ctx.fillStyle = lb.color;
        const ax = snap(a.x), ay = snap(a.y), R = 15 + pulse;
        ctx.fillRect(ax - R, ay - R, 2 * R, 6); ctx.fillRect(ax - R, ay + R - 6, 2 * R, 6);
        ctx.fillRect(ax - R, ay - R, 6, 2 * R); ctx.fillRect(ax + R - 6, ay - R, 6, 2 * R);
      }
    }
    // plate (wipes open left → right in 6 steps)
    const ww = snap(w * show);
    ctx.save();
    ctx.beginPath(); ctx.rect(x - border, y - border, ww + border * 2, h + border * 2 + 6); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 6, y + 6 + border, w + border, h + border);
    ctx.fillStyle = lb.color; ctx.fillRect(x - border, y - border, w + border * 2, h + border * 2);
    ctx.fillStyle = '#0d1424'; ctx.fillRect(x, y, w, h);
    drawText(ctx, lb.text, x + pad + S, y + pad + S, S, '#05070d');
    drawText(ctx, lb.text, x + pad, y + pad, S, '#ffffff');
    ctx.restore();
  }
}

/** Preview-only HUD: timecode, frame, beat and active cues. Never drawn in renders. */
export function drawHUD(ctx, t, { audio = 'NO AUDIO', safe = true } = {}) {
  const s = 4, x = 24, y = 24;
  const beat = BEATS.find((b) => t >= b.start && t < b.end) || BEATS[BEATS.length - 1];
  const bi = BEATS.indexOf(beat) + 1;
  const frame = Math.floor(t * VIDEO.fps + 1e-6);
  const active = [
    ...Object.entries(CUES).filter(([, [a, b]]) => t >= a && t <= b).map(([k]) => k.replace(/([A-Z])/g, ' $1')),
    ...LABELS.filter((l) => t >= l.start && t < l.end).map((l) => 'LABEL ' + l.text),
  ].slice(0, 3);
  const lines = [
    `${t.toFixed(3).padStart(6, '0')}S  F${String(frame).padStart(4, '0')}`,
    `BEAT ${bi}: ${beat.name}`,
    `> ${audio}`,
    ...active.map((a) => `- ${a}`),
  ];
  const w = Math.max(...lines.map((l) => textWidth(l, s))) + 36, h = lines.length * 9 * s + 24;
  ctx.fillStyle = 'rgba(5,8,16,0.72)'; ctx.fillRect(x, y, w, h);
  lines.forEach((l, i) => drawText(ctx, l, x + 18, y + 14 + i * 9 * s, s, i === 0 ? '#7dffb0' : i === 1 ? '#ffd36e' : '#d8e6ff'));
  // beat progress bar
  ctx.fillStyle = '#ffd36e';
  ctx.fillRect(0, VIDEO.height - 12, (t / VIDEO.duration) * VIDEO.width, 12);
  for (const b of BEATS) { ctx.fillStyle = '#05070d'; ctx.fillRect((b.start / VIDEO.duration) * VIDEO.width, VIDEO.height - 24, 6, 24); }
  if (safe) {
    ctx.strokeStyle = 'rgba(255,80,80,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([18, 12]);
    ctx.strokeRect(SAFE_ZONE.left, SAFE_ZONE.top, SAFE_ZONE.right - SAFE_ZONE.left, SAFE_ZONE.bottom - SAFE_ZONE.top);
    ctx.setLineDash([]);
  }
}

/** Burned-in word-by-word captions (bottom of the Shorts safe zone). */
export function drawCaptions(ctx, t) {
  if (!CAPTIONS.enabled) return;
  const S = CAPTIONS.scale;
  for (let i = 0; i < CAPTION_CHUNKS.length; i++) {
    const words = CAPTION_CHUNKS[i];
    const start = words[0][1] - 0.04;
    const lastEnd = words[words.length - 1][2];
    const next = CAPTION_CHUNKS[i + 1]?.[0][1] ?? Infinity;
    const end = Math.min(next - 0.04, lastEnd + 0.35);
    if (t < start || t >= end) continue;
    const line = words.map((w) => w[0]).join(' ');
    const w = textWidth(line, S);
    const x = snap(540 - w / 2);
    const rise = t - start < 0.05 ? 2 * S : 0; // one-step pop-up
    const y = snap(CAPTIONS.y + rise);
    // backing shadow + thick pixel outline for readability on any background
    const O = S;
    for (const [dx, dy] of [[-O, 0], [O, 0], [0, -O], [0, O], [-O, -O], [O, -O], [-O, O], [O, O], [O, 2 * O], [0, 2 * O], [-O, 2 * O]]) drawText(ctx, line, x + dx, y + dy, S, '#06080f');
    let cx = x;
    for (const [word, ws, we] of words) {
      const on = t >= ws - 0.03 && t < Math.max(we, ws + 0.12);
      drawText(ctx, word, cx, y, S, on ? CAPTIONS.active : CAPTIONS.color);
      cx += (word.length + 1) * 6 * S;
    }
  }
}

/** YouTube cover: big pixel-font title (lines = [[text, scale, color], ...]) centred around y. */
export function drawCoverTitle(ctx, lines, y) {
  let cy = y;
  for (const [text, S, color] of lines) {
    const w = textWidth(text, S), x = snap(540 - w / 2), O = Math.max(6, Math.round(S * 0.75));
    for (let dx = -O; dx <= O; dx += O) for (let dy = -O; dy <= 2 * O; dy += O) drawText(ctx, text, x + dx, cy + dy, S, '#06080f');
    drawText(ctx, text, x, cy, S, color);
    cy += 7 * S + 2 * S + 18;
  }
}
