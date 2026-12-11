// YouTube thumbnail (1920×1080, scaled to 1280×720 by scripts/cover.mjs).
import { COLORS } from './config.js';
import { rgba } from './util.js';
import { W, H, MONO, text, drawBackground, drawWheel, eq, glowDot } from './common.js';
import { arc } from './engine.js';
const C = COLORS;

export function drawCover(ctx) {
  drawBackground(ctx, 3.0);
  const x = 1420, y = 560, R = 330, a = -0.7;
  // motion trail behind the marker, then the wheel
  for (let i = 0; i < 6; i++) arc(ctx, x, y, R + 2, a - 0.15 - i * 0.18, a - 0.15 - (i + 1) * 0.18, rgba(C.gold, 0.5 - i * 0.08), 1, 10 - i, 20);
  drawWheel(ctx, x, y, R, a, { alpha: 1, spokes: 8 });
  arc(ctx, x, y, R + 70, -2.6, -1.0, C.eq, 1, 8, 24);
  glowDot(ctx, x + (R + 70) * Math.cos(-1.0), y + (R + 70) * Math.sin(-1.0), 10, C.eq, 1);
  eq(ctx, 'c_dyn', x, y + R + 110, 34, { glow: 26 });
  text(ctx, 'ВРАЩЕНИЕ', 110, 330, { size: 150, weight: 700, align: 'left', glow: 30, color: C.white });
  text(ctx, 'вся механика вращения', 114, 470, { size: 64, align: 'left', color: C.cyan, glow: 12 });
  text(ctx, 'за 17 минут', 114, 570, { size: 92, weight: 700, align: 'left', color: C.gold, glow: 24 });
  [['ω', 0], ['τ', 1], ['I', 2], ['L', 3]].forEach(([s, i]) => {
    ctx.save(); ctx.globalAlpha = 0.95; ctx.fillStyle = rgba(C.cyan, 0.1); ctx.strokeStyle = C.cyanDim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(114 + i * 170, 680, 140, 140, 24); ctx.fill(); ctx.stroke(); ctx.restore();
    text(ctx, s, 184 + i * 170, 752, { size: 84, italic: true, color: i === 1 ? C.eq : C.white, glow: 14 });
  });
  text(ctx, 'с нуля · задачи · формулы', 114, 900, { size: 44, italic: true, align: 'left', color: C.grey });
}
