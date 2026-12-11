// Generic section engine. A section is a title card + a list of scenes. Each scene has a
// heading, a visual (drawn by a function of time) and "lines" (equations / text) that appear
// on cues. Layout 'split': visual on the left, lines stacked on the right; 'full': visual
// across the screen, lines along the bottom. Sounds are collected automatically.
import { COLORS, SECTIONS } from './config.js';
import { clamp, lerp, easeOut, ramp, rgba } from './util.js';
import { W, H, SERIF, MONO, text, measure, roundRect, eq, eqWidth, eqHeight, env, pop } from './common.js';

const C = COLORS;

/** Section title card: big number, title, subtitle. */
function drawCard(ctx, t, id, [a, b], subtitle) {
  const al = env(t, a, b, 0.45); if (al <= 0) return;
  const sec = SECTIONS.find((s) => s.id === id), k = easeOut(ramp(t, a, a + 0.8));
  text(ctx, id, W / 2, 360, { size: 200, font: MONO, weight: 700, color: C.cyan, alpha: al * 0.9, glow: 40 * k, spacing: 10 });
  text(ctx, subtitle || sec.title, W / 2, 580, { size: 76, weight: 700, alpha: al * pop(t, a + 0.3), glow: 14 });
  ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = C.gold; ctx.fillRect(W / 2 - 220 * k, 660, 440 * k, 4); ctx.restore();
}

/** One line: equation id (+ optional Russian unit/label after it) or plain text. */
function drawLine(ctx, L, x, y, al, align, glow) {
  if (L.eq) {
    const ex = L.ex ?? 22, w = eqWidth(L.eq, ex), uw = L.unit ? measure(ctx, ' ' + L.unit, ex * 1.9) : 0, lw = L.label ? measure(ctx, L.label + '  ', ex * 1.55, 400, true) : 0;
    const total = lw + w + uw, x0 = align === 'center' ? x - total / 2 : x;
    if (L.label) text(ctx, L.label, x0, y, { size: ex * 1.55, italic: true, color: C.grey, align: 'left', alpha: al });
    eq(ctx, L.eq, x0 + lw, y, ex, { alpha: al, align: 'left', glow });
    if (L.unit) text(ctx, ' ' + L.unit, x0 + lw + w, y + 2, { size: ex * 1.9, color: L.unitColor || C.eq, align: 'left', alpha: al });
    if (L.cross) { // a big red ✗ across a wrong formula
      const p = ramp(L._t, L.cross, L.cross + 0.3);
      ctx.save(); ctx.globalAlpha = al * p; ctx.strokeStyle = C.pink; ctx.lineWidth = 7; ctx.shadowColor = C.pink; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(x0 - 10, y + 30); ctx.lineTo(x0 + total + 10, y - 30); ctx.stroke(); ctx.restore();
    }
  } else {
    text(ctx, L.text, x, y, { size: L.size ?? 38, weight: L.weight ?? 400, italic: L.italic, color: L.color || C.white, align, alpha: al, glow: L.glow });
  }
}

export function makeSection(id, cue, specFn) {
  const c = (k) => { const v = cue[`${id}.${k}`]; if (v === undefined) throw new Error(`cue ${id}.${k} missing`); return v; };
  const spec = specFn(c);
  const scenes = spec.scenes.map((s, i, arr) => ({ ...s, b: s.b ?? (arr[i + 1] ? arr[i + 1].a : spec.end) }));
  const range = [spec.card[0] - 0.3, spec.end];
  const sounds = [[spec.card[0], 'swell'], ...(spec.sounds || [])];
  for (const s of scenes) {
    sounds.push([s.a, 'whoosh']);
    for (const L of s.lines || []) if (!L.silent) sounds.push([L.at, L.cross ? 'error' : 'blip']);
  }
  function draw(ctx, t) {
    drawCard(ctx, t, id, spec.card, spec.cardTitle);
    for (const s of scenes) {
      const al = env(t, s.a, s.b, 0.4); if (al <= 0) continue;
      const u = t - s.a;
      if (s.title) text(ctx, s.title, W / 2, 168, { size: 54, weight: 700, alpha: al * pop(t, s.a + 0.1), glow: 8 });
      const layout = s.layout || 'split';
      if (s.board) { // demo scenes: a small tag, since the narration talks about an interactive board
        const bw = measure(ctx, 'ДОСКА · демонстрация', 26, 700) + 44, bx = W - 80 - bw;
        roundRect(ctx, bx, 104, bw, 46, 23, { fill: rgba(C.cyan, 0.1), stroke: C.cyanDim, lw: 2, alpha: al * pop(t, s.a + 0.3) });
        text(ctx, 'ДОСКА · демонстрация', bx + bw / 2, 128, { size: 26, weight: 700, color: C.cyan, alpha: al * pop(t, s.a + 0.3) });
      }
      if (s.visual) s.visual(ctx, t, u, al, s);
      const lines = (s.lines || []).filter((L) => t >= L.at);
      lines.forEach((L, k) => {
        L._t = t;
        const p = pop(t, L.at, 0.4), hot = Math.exp(-Math.max(0, t - L.at) / 1.2);
        const fade = L.until !== undefined ? clamp((L.until - t) / 0.3) : 1;
        if (fade <= 0) return;
        let x, y, align;
        if (L.x !== undefined) { x = L.x; y = L.y; align = L.align || 'center'; }
        else if (layout === 'split') { x = s.lx ?? 1060; y = (s.ly ?? 290) + (L.slot ?? k) * (s.dy ?? 112); align = 'left'; }
        else { x = W / 2; y = (s.ly ?? 860) + (L.slot ?? k) * (s.dy ?? 90); align = 'center'; }
        const bw = L.box ? (L.eq ? eqWidth(L.eq, L.ex ?? 22) + (L.unit ? measure(ctx, ' ' + L.unit, (L.ex ?? 22) * 1.9) : 0) : measure(ctx, L.text, L.size ?? 38, L.weight ?? 400)) + 60 : 0;
        const bh = L.box && L.eq ? Math.max(100, eqHeight(L.eq, L.ex ?? 22) + 36) : 100;
        if (L.box) roundRect(ctx, (align === 'left' ? x : x - bw / 2 + 30) - 30, y - bh / 2, bw, bh, 16, { stroke: C.gold, lw: 2.5, fill: rgba(C.gold, 0.06), alpha: al * p * fade, glow: 18 });
        drawLine(ctx, L, x + (align === 'left' ? 30 * (1 - p) : 0), y, al * p * fade, align, 12 + 22 * hot);
      });
    }
  }
  return { id, range, draw, sounds, phases: Object.fromEntries(scenes.map((s, i) => [i, [s.a, s.b]])), progress: (t) => clamp((t - range[0]) / (range[1] - range[0])) };
}

// ------------------------------------------------------------------ reusable visuals
export function panel(ctx, x, y, w, h, al, opts = {}) { roundRect(ctx, x, y, w, h, 22, { fill: rgba('#0b1838', 0.8), stroke: opts.stroke || C.cyanDim, lw: 2.5, alpha: al, glow: opts.glow || 0 }); }
export function dashed(ctx, x0, y0, x1, y1, color, al, lw = 3, dash = [14, 10]) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}
export function line(ctx, x0, y0, x1, y1, color, al, lw = 4, glow = 0) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}
export function arc(ctx, x, y, r, a0, a1, color, al, lw = 5, glow = 12) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.shadowColor = color; ctx.shadowBlur = glow;
  ctx.beginPath(); ctx.arc(x, y, r, a0, a1, a1 < a0); ctx.stroke(); ctx.restore();
}
/** arrowhead at angle a on a circle (x, y, r); dir +1 = increasing angle (clockwise on screen), −1 = counter-clockwise */
export function arcHead(ctx, x, y, r, a, dir, color, al) {
  const px = x + r * Math.cos(a), py = y + r * Math.sin(a), dx = -Math.sin(a) * dir, dy = Math.cos(a) * dir;
  arrowHead(ctx, px - dx * 26, py - dy * 26, px + dx * 6, py + dy * 6, color, al);
}
function arrowHead(ctx, x0, y0, x1, y1, color, al) {
  const a = Math.atan2(y1 - y0, x1 - x0), h = 22;
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)); ctx.lineTo(x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
}
export function disc(ctx, x, y, r, fill, al, stroke = null, glow = 0) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; if (glow) { ctx.shadowColor = stroke; ctx.shadowBlur = glow; } ctx.stroke(); }
  ctx.restore();
}
