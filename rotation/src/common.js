// Shared drawing helpers: background, text, glow shapes, equations, wheel, header.
import { VIDEO, COLORS, SECTIONS } from './config.js';
import { clamp, lerp, easeOut, hash, rgba } from './util.js';

export const W = VIDEO.width, H = VIDEO.height;
export const SERIF = '"PT Serif"', MONO = '"JetBrains Mono"';
const C = COLORS;

// ------------------------------------------------------------------ assets
const eqImg = {}; let eqMeta = {};
export async function loadAssets() {
  eqMeta = await (await fetch('/eq/manifest.json')).json();
  await Promise.all(Object.keys(eqMeta).map((id) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { eqImg[id] = im; res(); }; im.onerror = rej; im.src = `/eq/${id}.svg`;
  })));
  await Promise.all([`400 60px ${SERIF}`, `700 60px ${SERIF}`, `italic 400 60px ${SERIF}`, `italic 700 60px ${SERIF}`, `500 30px ${MONO}`, `700 30px ${MONO}`]
    .map((f) => document.fonts.load(f, 'Вращение ωθ')));
  await document.fonts.ready;
}

// ------------------------------------------------------------------ background
const STARS = Array.from({ length: 260 }, (_, i) => ({ x: hash(i, 1) * W, y: hash(i, 2) * H, r: hash(i, 3) < 0.9 ? 1.6 : 2.6, tw: hash(i, 4) * 6.28, sp: 0.5 + hash(i, 5) * 1.5, d: 3 + hash(i, 6) * 8 }));
export function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, C.bgTop); g.addColorStop(1, C.bgBottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    const x = ((s.x - t * s.d) % W + W) % W;
    ctx.fillStyle = `rgba(220,232,255,${0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw))})`;
    ctx.fillRect(x, s.y, s.r, s.r);
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,6,0.6)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

/** Top bar: course name, current section, 8 progress segments. */
export function drawHeader(ctx, secId, p) {
  ctx.save();
  ctx.font = `700 24px ${MONO}`; ctx.letterSpacing = '6px'; ctx.textBaseline = 'middle';
  ctx.fillStyle = rgba(C.cyan, 0.9); ctx.textAlign = 'left'; ctx.fillText('ВРАЩЕНИЕ', 80, 64);
  const sec = SECTIONS.find((s) => s.id === secId);
  ctx.fillStyle = rgba(C.white, 0.75); ctx.fillText(`${sec.id} · ${sec.title.toUpperCase().replace(/Ω/g, 'ω').replace(/Α/g, 'α')}`, 300, 64);
  const n = SECTIONS.length, sw = 52, gap = 10, x0 = W - 80 - n * sw - (n - 1) * gap;
  SECTIONS.forEach((s, i) => {
    const x = x0 + i * (sw + gap), cur = s.id === secId, done = s.id < secId;
    ctx.fillStyle = rgba(C.white, 0.14); ctx.fillRect(x, 62, sw, 5);
    ctx.fillStyle = cur ? C.gold : rgba(C.cyan, 0.7); ctx.fillRect(x, 62, sw * (done ? 1 : cur ? clamp(p) : 0), 5);
  });
  ctx.restore();
}

// ------------------------------------------------------------------ text & shapes
export function text(ctx, s, x, y, { size = 40, weight = 400, italic = false, font = SERIF, color = C.white, align = 'center', base = 'middle', alpha = 1, glow = 0, spacing = 0 } = {}) {
  if (alpha <= 0) return 0;
  ctx.save(); ctx.globalAlpha = clamp(alpha);
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
  if (spacing) ctx.letterSpacing = `${spacing}px`;
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.fillText(s, x, y); const w = ctx.measureText(s).width; ctx.restore(); return w;
}
export function measure(ctx, s, size, weight = 400, italic = false, font = SERIF) {
  ctx.save(); ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; const w = ctx.measureText(s).width; ctx.restore(); return w;
}
export function roundRect(ctx, x, y, w, h, r, { fill = null, stroke = null, lw = 3, alpha = 1, glow = 0 } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { if (glow) { ctx.shadowColor = stroke; ctx.shadowBlur = glow; } ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}
export function arrow(ctx, x0, y0, x1, y1, { color = C.cyan, lw = 5, head = 18, p = 1, alpha = 1, glow = 12 } = {}) {
  if (p <= 0 || alpha <= 0) return;
  const x = lerp(x0, x1, p), y = lerp(y0, y1, p), a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = glow;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x - Math.cos(a) * head * 0.6, y - Math.sin(a) * head * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - head * Math.cos(a - 0.45), y - head * Math.sin(a - 0.45)); ctx.lineTo(x - head * Math.cos(a + 0.45), y - head * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function glowDot(ctx, x, y, r, color, a = 1) {
  ctx.save(); ctx.globalAlpha = clamp(a);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  g.addColorStop(0, color); g.addColorStop(0.3, rgba(color, 0.45)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 7); ctx.fill(); ctx.restore();
}

/** A glowing wheel: rim, spokes, hub, a gold marker point on the rim. */
export function drawWheel(ctx, x, y, R, angle, { alpha = 1, spokes = 6, marker = true, color = C.cyan } = {}) {
  if (alpha <= 0 || R <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.translate(x, y);
  ctx.shadowColor = color; ctx.shadowBlur = 24; ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, R * 0.045); ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
  ctx.lineWidth = Math.max(1.5, R * 0.012); ctx.globalAlpha *= 0.55; ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, 7); ctx.stroke(); ctx.globalAlpha /= 0.55;
  ctx.lineWidth = Math.max(2, R * 0.02);
  for (let i = 0; i < spokes; i++) { const a = angle + (i * 2 * Math.PI) / spokes; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12); ctx.lineTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86); ctx.stroke(); }
  ctx.fillStyle = '#0b1838'; ctx.beginPath(); ctx.arc(0, 0, R * 0.12, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (marker) glowDot(ctx, x + Math.cos(angle) * R, y + Math.sin(angle) * R, Math.max(5, R * 0.06), C.gold, alpha);
}

/** Equation image centred at (x, y); ex = pixels per TeX ex (≈ 0.43 × font size). */
export function eq(ctx, id, x, y, ex, { alpha = 1, align = 'center', glow = 16 } = {}) {
  const im = eqImg[id], m = eqMeta[id];
  if (!im || alpha <= 0) return 0;
  const h = m.h * ex, w = m.w * ex, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.save(); ctx.globalAlpha = clamp(alpha);
  if (glow) { ctx.shadowColor = id.startsWith('rot') || id === 'arc' ? 'rgba(217,119,87,0.5)' : 'rgba(150,200,255,0.35)'; ctx.shadowBlur = glow; }
  ctx.drawImage(im, x0, y - h / 2, w, h); ctx.restore();
  return w;
}
export const eqWidth = (id, ex) => (eqMeta[id] ? eqMeta[id].w * ex : 0);
export const eqHeight = (id, ex) => (eqMeta[id] ? eqMeta[id].h * ex : 0);

/** fade-in/out envelope for a phase [a, b] with fade d */
export const env = (t, a, b, d = 0.4) => clamp(Math.min((t - a) / d, (b - t) / d));
export const pop = (t, a, d = 0.35) => easeOut((t - a) / d);
