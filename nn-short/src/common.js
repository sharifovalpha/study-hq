// Shared drawing: background, kicker, titles, equations, sub-lines, fields, beats.
import { VIDEO, COLORS, SCENES, BEATS, HANDLE, NUMBERED } from './config.js';
import { clamp, lerp, easeOut, ramp, hash, rgba, hexRgb } from './util.js';

export const W = VIDEO.width, H = VIDEO.height;
export const VIS = { x0: 80, x1: 1000, y0: 455, y1: 1115, cx: 540, cy: 785 };
export const SERIF = 'Newsreader', MONO = '"JetBrains Mono"';
export const FLAGS = { cover: false }; // cover mode: picture only, no header/captions/equations

// ---------------------------------------------------------------- assets
const eqImg = {}; let eqMeta = {};
export async function loadAssets() {
  eqMeta = await (await fetch('/eq/manifest.json')).json();
  await Promise.all(Object.keys(eqMeta).map((id) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { eqImg[id] = im; res(); }; im.onerror = rej; im.src = `/eq/${id}.svg`;
  })));
  await Promise.all([`500 80px ${SERIF}`, `italic 500 80px ${SERIF}`, `600 80px ${SERIF}`, `italic 400 40px ${SERIF}`, `500 30px ${MONO}`, `700 30px ${MONO}`].map((f) => document.fonts.load(f)));
  await document.fonts.ready;
}

// ---------------------------------------------------------------- beats
/** 1 right on a beat, decaying to 0 over ~0.25 s. */
export function beatPulse(t, decay = 0.16) {
  let last = -1e9;
  for (const b of BEATS) { if (b <= t) last = b; else break; }
  return Math.exp(-(t - last) / decay);
}

// ---------------------------------------------------------------- background
const STARS = Array.from({ length: 340 }, (_, i) => ({
  x: hash(i, 1) * W, y: hash(i, 2) * H, r: hash(i, 3) < 0.9 ? 1.6 : 2.8, tw: hash(i, 4) * 6.28, sp: 0.6 + hash(i, 5) * 2, d: 4 + hash(i, 6) * 14,
}));
export function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, COLORS.bgTop); g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    const y = ((s.y - t * s.d) % H + H) % H;
    const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw));
    ctx.fillStyle = `rgba(220,232,255,${a})`;
    ctx.fillRect(s.x, y, s.r, s.r);
  }
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,6,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- chrome
export function drawKicker(ctx, scene, u) {
  ctx.save();
  ctx.font = `500 26px ${MONO}`; ctx.letterSpacing = '6px'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = rgba(COLORS.cyan, 0.85); ctx.textAlign = 'left';
  ctx.fillText('NEURAL NETWORKS', 90, 236);
  if (scene.index > 0) {
    ctx.textAlign = 'right'; ctx.fillStyle = rgba(COLORS.white, 0.7);
    ctx.fillText(`${String(scene.index).padStart(2, '0')} / ${String(NUMBERED).padStart(2, '0')}`, 996, 236);
  }
  // progress: one segment per numbered scene
  const n = NUMBERED, gap = 8, sw = (900 - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const x = 90 + i * (sw + gap), k = i + 1;
    ctx.fillStyle = rgba(COLORS.white, 0.14); ctx.fillRect(x, 256, sw, 4);
    const f = k < scene.index ? 1 : k > scene.index ? 0 : clamp(u / (scene.end - scene.start));
    ctx.fillStyle = k === scene.index ? COLORS.gold : rgba(COLORS.cyan, 0.7);
    ctx.fillRect(x, 256, sw * f, 4);
  }
  if (HANDLE) {
    ctx.font = `500 26px ${MONO}`; ctx.letterSpacing = '2px'; ctx.textAlign = 'center';
    ctx.fillStyle = rgba(COLORS.white, 0.45); ctx.fillText(HANDLE, W / 2, 1440);
  }
  ctx.restore();
}

export function drawTitle(ctx, [pre, hi, post], u, y = 372) {
  if (!pre && !hi && !post) return;
  ctx.save();
  let size = 80;
  const meas = () => {
    ctx.font = `500 ${size}px ${SERIF}`; const a = ctx.measureText(pre).width, c = ctx.measureText(post).width;
    ctx.font = `italic 500 ${size}px ${SERIF}`; const b = ctx.measureText(hi).width;
    return [a, b, c];
  };
  let [a, b, c] = meas();
  while (a + b + c > 930 && size > 40) { size -= 2; [a, b, c] = meas(); }
  const k = easeOut(u / 0.4), x0 = W / 2 - (a + b + c) / 2, yy = y + 26 * (1 - k);
  ctx.globalAlpha = k; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.font = `500 ${size}px ${SERIF}`; ctx.fillStyle = COLORS.white;
  ctx.fillText(pre, x0, yy); ctx.fillText(post, x0 + a + b, yy);
  ctx.font = `italic 500 ${size}px ${SERIF}`; ctx.fillStyle = COLORS.gold;
  ctx.shadowColor = rgba(COLORS.gold, 0.55); ctx.shadowBlur = 24;
  ctx.fillText(hi, x0 + a, yy);
  ctx.shadowBlur = 0;
  const ul = easeOut(ramp(u, 0.25, 0.7));
  ctx.fillRect(x0 + a, yy + 18, b * ul, 4);
  ctx.restore();
}

/** Equation image, revealed left→right. Returns its box. */
export function drawEq(ctx, id, u, { cy = 1294, exPx = 28, maxW = 900, maxH = 84, delay = 0.5, alpha = 0.42 } = {}) {
  const im = eqImg[id], m = eqMeta[id];
  if (!im || !m) return;
  let w = m.w * exPx, h = m.h * exPx;
  if (w > maxW) { h *= maxW / w; w = maxW; }
  if (h > maxH) { w *= maxH / h; h = maxH; }
  const x = W / 2 - w / 2, y = cy - h / 2;
  const r = easeOut(ramp(u, delay, delay + 0.5));
  if (r <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath(); ctx.rect(x - 20, y - 30, (w + 40) * r, h + 60); ctx.clip();
  ctx.shadowColor = 'rgba(217,119,87,0.45)'; ctx.shadowBlur = 22;
  ctx.drawImage(im, x, y, w, h);
  ctx.restore();
  return { x, y, w, h };
}

/** One centred line of mono text made of [text, colour] segments. */
export function drawSub(ctx, segs, alpha = 1, y = 1392, size = 28) {
  if (alpha <= 0 || FLAGS.cover) return;
  if (typeof segs === 'string') segs = [[segs, COLORS.grey]];
  ctx.save();
  ctx.globalAlpha = clamp(alpha); ctx.font = `500 ${size}px ${MONO}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const ws = segs.map(([s]) => ctx.measureText(s).width), tot = ws.reduce((p, v) => p + v, 0);
  let x = W / 2 - tot / 2;
  segs.forEach(([s, c], i) => { ctx.fillStyle = c; ctx.fillText(s, x, y); x += ws[i]; });
  ctx.restore();
}

export function text(ctx, s, x, y, { font = `500 30px ${MONO}`, color = COLORS.white, align = 'center', base = 'middle', alpha = 1, glow = 0 } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.fillText(s, x, y); ctx.restore();
}

export function glowDot(ctx, x, y, r, color, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, color); g.addColorStop(0.3, rgba(color, 0.5)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- 2-class field (spiral net output)
const fieldCanvas = document.createElement('canvas');
export function drawField(ctx, f, n, x0, y0, S, alpha = 1) {
  fieldCanvas.width = n; fieldCanvas.height = n;
  const fc = fieldCanvas.getContext('2d'), img = fc.createImageData(n, n);
  const base = [9, 18, 44], A = hexRgb(COLORS.classA), B = hexRgb(COLORS.classB);
  for (let i = 0; i < n * n; i++) {
    const v = f[i], col = v > 0.5 ? A : B, s = 0.36 * Math.sqrt(Math.abs(2 * v - 1));
    img.data[i * 4] = lerp(base[0], col[0], s); img.data[i * 4 + 1] = lerp(base[1], col[1], s); img.data[i * 4 + 2] = lerp(base[2], col[2], s); img.data[i * 4 + 3] = 255;
  }
  fc.putImageData(img, 0, 0);
  const h = S / (n - 1) / 2;
  ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fieldCanvas, x0 - h, y0 - h, S + 2 * h, S + 2 * h); ctx.restore();
}

/** Marching squares at level 0.5 → stroke the contour. */
export function drawContour(ctx, f, n, x0, y0, S, color, width = 5, alpha = 1) {
  const k = S / (n - 1), lv = 0.5;
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 16;
  ctx.beginPath();
  const P = (i, j) => f[i * n + j];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
    const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
    const pts = [];
    const ed = (va, vb, xa, ya, xb, yb) => { if ((va - lv) * (vb - lv) < 0) { const s = (lv - va) / (vb - va); pts.push([x0 + lerp(xa, xb, s) * k, y0 + lerp(ya, yb, s) * k]); } };
    ed(a, b, j, i, j + 1, i); ed(b, c, j + 1, i, j + 1, i + 1); ed(d, c, j, i + 1, j + 1, i + 1); ed(a, d, j, i, j, i + 1);
    if (pts.length >= 2) { ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); }
    if (pts.length === 4) { ctx.moveTo(...pts[2]); ctx.lineTo(...pts[3]); }
  }
  ctx.stroke(); ctx.restore();
}

/** Plain-English caption(s): [[text, appearAt], ...]; each replaces the previous one. */
export function drawCaption(ctx, caps, u, y = 1196) {
  let cur = null, t0 = 0;
  for (const [txt, at] of caps) if (u >= at) { cur = txt; t0 = at; }
  if (!cur) return;
  const k = easeOut((u - t0) / 0.3);
  ctx.save();
  let size = 50;
  ctx.font = `500 ${size}px ${SERIF}`;
  while (ctx.measureText(cur).width > 940 && size > 30) { size -= 2; ctx.font = `500 ${size}px ${SERIF}`; }
  ctx.globalAlpha = k; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.white; ctx.fillText(cur, W / 2, y + 16 * (1 - k));
  ctx.restore();
}
