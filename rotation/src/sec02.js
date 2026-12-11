// 02 · Движение по окружности
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, MONO, text, arrow, glowDot, drawWheel, pop } from './common.js';
import { makeSection, panel, line, arc, disc, dashed } from './engine.js';
const C = COLORS;
const WX = 520, WY = 590;

/** a ball going round a circle at angle a, with velocity (gold) and centripetal (pink) arrows */
function orbit(ctx, x, y, R, a, al, { vLen = 150, aLen = 0, aAl = 1, vAl = 1 } = {}) {
  arc(ctx, x, y, R, 0, 6.2832, rgba(C.cyan, 0.45), al, 3, 0);
  disc(ctx, x, y, 7, C.cyan, al);
  const bx = x + R * Math.cos(a), by = y + R * Math.sin(a), tx = Math.sin(a), ty = -Math.cos(a); // callers move the ball with a decreasing angle (counter-clockwise)
  if (vAl > 0) arrow(ctx, bx, by, bx + tx * vLen, by + ty * vLen, { color: C.gold, alpha: al * vAl, lw: 6 });
  if (aLen > 0) arrow(ctx, bx, by, bx - Math.cos(a) * aLen, by - Math.sin(a) * aLen, { color: C.pink, alpha: al * aAl, lw: 6 });
  glowDot(ctx, bx, by, 16, C.white, al);
  return [bx, by];
}

export const make02 = (cue) => makeSection('02', cue, (c) => ({
  card: [c('start'), c('need')], cardTitle: 'Движение по окружности', end: cue['03.start'],
  scenes: [
    { a: c('need'), title: 'Нужна сила к центру',
      visual(ctx, t, u, al) {
        orbit(ctx, WX, WY, 250, -0.9 * u, al, { aLen: 120, aAl: pop(t, c('need') + 1.2) });
        text(ctx, '|v| = const', WX, WY + 330, { size: 38, italic: true, color: C.gold, alpha: al * pop(t, c('constv')) });
      },
      lines: [{ at: c('need') + 1.2, text: 'сила направлена к центру', color: C.pink, weight: 700 },
        { at: c('constv') + 1.5, text: 'скорость постоянна по величине…' },
        { at: c('constv') + 4, text: '…но направление всё время меняется', color: C.gold },
        { at: c('constv') + 6.5, text: '→ тело ускоряется', weight: 700, size: 44 }] },
    { a: c('dv'), title: 'Куда направлено Δv',
      visual(ctx, t, u, al) {
        const R = 250, x = 470, y = 610, d = 0.32, k = pop(t, c('dv') + 1.5, 0.6);
        arc(ctx, x, y, R, 0, 6.2832, rgba(C.cyan, 0.45), al, 3, 0); disc(ctx, x, y, 7, C.cyan, al);
        const pts = [-Math.PI / 2 - d, -Math.PI / 2 + d];
        pts.forEach((a, i) => {
          const bx = x + R * Math.cos(a), by = y + R * Math.sin(a);
          arrow(ctx, bx, by, bx - Math.sin(a) * 170, by + Math.cos(a) * 170, { color: C.gold, alpha: al, lw: 5 });
          glowDot(ctx, bx, by, 12, C.white, al);
          text(ctx, i ? 'v₂' : 'v₁', bx - Math.sin(a) * 170 + (i ? 10 : -10), by + Math.cos(a) * 170 - 34, { size: 38, italic: true, color: C.gold, alpha: al });
        });
        // vector triangle: v1 and v2 from one point, Δv = v2 − v1 points to the centre
        const ox = 800, oy = 330, L = 200, v1 = [Math.cos(-d), Math.sin(-d)], v2 = [Math.cos(d), Math.sin(d)];
        arrow(ctx, ox, oy, ox + v1[0] * L, oy + v1[1] * L, { color: C.gold, alpha: al * k, lw: 5 });
        arrow(ctx, ox, oy, ox + v2[0] * L, oy + v2[1] * L, { color: C.gold, alpha: al * k, lw: 5 });
        arrow(ctx, ox + v1[0] * L, oy + v1[1] * L, ox + v2[0] * L, oy + v2[1] * L, { color: C.pink, alpha: al * pop(t, c('dv') + 3.5), lw: 6, head: 16 });
        text(ctx, 'Δv', ox + L + 50, oy, { size: 40, italic: true, color: C.pink, alpha: al * pop(t, c('dv') + 3.5) });
        text(ctx, '↓ к центру', ox + L / 2, oy + 140, { size: 34, color: C.pink, alpha: al * pop(t, c('dv') + 4.5) });
        arrow(ctx, x, y - R + 40, x, y - 60, { color: C.pink, alpha: al * pop(t, c('dv') + 4.5), lw: 6 });
      },
      lx: 1100, ly: 560,
      lines: [{ at: c('ac'), eq: 'ac', ex: 32 }, { at: c('ac') + 1.5, text: 'центростремительное ускорение', italic: true, color: C.grey }] },
    { a: c('newton'), title: 'Второй закон Ньютона', layout: 'full',
      visual(ctx, t, u, al) {
        const items = [['натяжение нити', 'string'], ['трение', 'disc'], ['тяготение', 'planet']];
        items.forEach(([lab, kind], i) => {
          const cx = 380 + i * 580, cy = 590, p = pop(t, c('sources') + i * 1.2, 0.5), a = al * p;
          if (a <= 0) return;
          panel(ctx, cx - 240, cy - 190, 480, 380, a);
          const ang = -1.2 * u + i;
          if (kind === 'string') {
            const bx = cx + 120 * Math.cos(ang), by = cy - 20 + 120 * Math.sin(ang);
            line(ctx, cx, cy - 20, bx, by, C.white, a, 3); disc(ctx, cx, cy - 20, 6, C.cyan, a);
            glowDot(ctx, bx, by, 14, C.gold, a);
          } else if (kind === 'disc') {
            drawWheel(ctx, cx, cy - 20, 130, ang, { alpha: a, marker: false, spokes: 0 });
            disc(ctx, cx + 85 * Math.cos(ang), cy - 20 + 85 * Math.sin(ang), 14, C.gold, a, C.white);
          } else {
            disc(ctx, cx, cy - 20, 50, '#2a5aa0', a, C.cyan, 20);
            arc(ctx, cx, cy - 20, 130, 0, 6.2832, rgba(C.white, 0.25), a, 2, 0);
            glowDot(ctx, cx + 130 * Math.cos(ang), cy - 20 + 130 * Math.sin(ang), 10, C.white, a);
          }
          text(ctx, lab, cx, cy + 150, { size: 38, weight: 700, alpha: a });
        });
      },
      lines: [{ at: c('newton') + 2, eq: 'Fc', ex: 30, x: W / 2, y: 285 },
        { at: c('notextra'), text: 'не дополнительная сила — эту роль играют реальные силы', x: W / 2, y: 880, color: C.gold, weight: 700, size: 42 },
        { at: c('notextra') + 4, text: 'и работы она не совершает: сила ⊥ скорости', x: W / 2, y: 950, color: C.grey, italic: true, size: 36, silent: true }] },
    { a: c('board'), title: 'Скорость и ускорение', board: true,
      visual(ctx, t, u, al) {
        // ω ramps 1 → 2 at "увеличьте омега": the pink arrow grows ×4
        const w = lerp(1, 2, easeInOut(ramp(t, c('incw') + 0.5, c('incw') + 2.5)));
        const ph = u + (w - 1) * Math.max(0, t - c('incw') - 1.5);
        orbit(ctx, WX, WY, 220, -ph, al, { vLen: 90 * w, aLen: 45 * w * w, aAl: pop(t, c('pink')) });
        panel(ctx, 1080, 300, 700, 300, al);
        [['ω', `${w.toFixed(2).replace('.', ',')} рад/с`, C.cyan], ['v = ωr', `${w.toFixed(2).replace('.', ',')} м/с`, C.gold], ['a = ω²r', `${(w * w).toFixed(2).replace('.', ',')} м/с²`, C.pink]].forEach(([k, v, col], i) => {
          text(ctx, k, 1130, 370 + i * 80, { size: 42, italic: true, color: col, align: 'left', alpha: al });
          text(ctx, v, 1730, 370 + i * 80, { size: 38, font: MONO, weight: 700, color: col, align: 'right', alpha: al });
        });
        text(ctx, 'r = 1 м', 1430, 640, { size: 32, italic: true, color: C.grey, alpha: al });
      },
      lines: [{ at: c('board') + 0.5, text: 'жёлтая — скорость, по касательной', x: 1430, y: 740, color: C.gold, size: 34 },
        { at: c('pink'), text: 'розовая — ускорение, к центру', x: 1430, y: 800, color: C.pink, size: 34 },
        { at: c('incw') + 3, text: 'ω × 2  →  a × 4', x: 1430, y: 890, weight: 700, size: 52, glow: 14 }] },
    { a: c('bob'), title: 'Боб на карусели', board: true, dy: 118,
      visual(ctx, t, u, al) {
        // carousel seen from above; ω ramps to 1,8 rad/s, then the bob starts to slide
        const w = lerp(0.6, 1.8, easeInOut(ramp(t, c('setw'), c('setw') + 3)));
        const ang = -0.6 * u - 1.2 * Math.max(0, t - c('setw') - 1.5);
        const slip = Math.max(0, t - c('setw') - 4) * 0.6, edge = Math.sin(Math.min(slip, 1.5) * 9) * Math.min(slip, 1) * 4;
        const R = 290, r = 200 + edge;
        drawWheel(ctx, WX, WY, R, ang, { alpha: al * 0.8, marker: false, spokes: 8 });
        const bx = WX + r * Math.cos(ang), by = WY + r * Math.sin(ang);
        arrow(ctx, bx, by, bx - Math.cos(ang) * 110, by - Math.sin(ang) * 110, { color: C.pink, alpha: al * pop(t, c('friction')), lw: 6 });
        disc(ctx, bx, by, 22, C.gold, al, C.white, 16);
        text(ctx, 'трение', bx - Math.cos(ang) * 70 - Math.sin(ang) * 70, by - Math.sin(ang) * 70 + Math.cos(ang) * 70, { size: 32, color: C.pink, alpha: al * pop(t, c('friction')) });
        text(ctx, `ω = ${w.toFixed(1).replace('.', ',')} рад/с`, WX, WY + 350, { size: 40, font: MONO, weight: 700, color: C.cyan, alpha: al });
        text(ctx, 'μ = 0,5   r = 1,5 м', WX, WY - 350, { size: 36, italic: true, color: C.grey, alpha: al });
        if (slip > 0) text(ctx, 'на грани проскальзывания!', WX, WY + 410, { size: 36, weight: 700, color: C.pink, alpha: al * clamp(slip * 2) });
      },
      lines: [{ at: c('friction') + 2, eq: 'bob1', ex: 28 }, { at: c('cancel'), eq: 'bob2', ex: 28 },
        { at: c('cancel') + 2, eq: 'bob3', ex: 20, unit: 'рад/с' },
        { at: c('child'), text: 'масса сокращается — ребёнок', color: C.gold, weight: 700 },
        { at: c('child') + 0.6, text: 'соскользнёт при той же ω', color: C.gold, weight: 700, silent: true }] },
    { a: c('gears'), title: 'Шестерёнки', dy: 125,
      visual(ctx, t, u, al) {
        const n1 = 12, n2 = 24, r1 = 120, r2 = 240, x2 = 430, y = 590, x1 = x2 + r1 + r2 + 2;
        // mesh: a tooth of the big gear (centre at a2 + ¼ step) sits in a gap of the small one (centre at a1 + ¾ step)
        const s1 = (2 * Math.PI) / n1, s2 = (2 * Math.PI) / n2, a2 = 0.35 * u, a1 = Math.PI - 0.75 * s1 - (n2 / n1) * (a2 + 0.25 * s2);
        gear(ctx, x2, y, r2, n2, a2, C.cyan, al);
        gear(ctx, x1, y, r1, n1, a1, C.gold, al);
        text(ctx, `N₂ = ${n2}`, x2, y + r2 + 70, { size: 38, italic: true, color: C.cyan, alpha: al });
        text(ctx, `N₁ = ${n1}`, x1, y + r1 + 70, { size: 38, italic: true, color: C.gold, alpha: al });
      },
      lines: [{ at: c('teeth'), text: 'зубцы движутся с одной скоростью' }, { at: c('teeth') + 3, text: 'маленькая крутится быстрее', color: C.gold, weight: 700 },
        { at: c('ratio'), eq: 'gear', ex: 30 }] },
  ],
}));

function gear(ctx, x, y, R, n, ang, color, al) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.translate(x, y); ctx.rotate(ang);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.shadowColor = color; ctx.shadowBlur = 16; ctx.fillStyle = rgba(color, 0.08);
  ctx.beginPath();
  const h = 15, step = (2 * Math.PI) / n; // tooth from 0.05 to 0.45 of a step (tip 0.15–0.35): centre at ¼ step
  for (let i = 0; i < n; i++) {
    const a = i * step;
    ctx.lineTo((R - h) * Math.cos(a + step * 0.05), (R - h) * Math.sin(a + step * 0.05));
    ctx.lineTo((R + h) * Math.cos(a + step * 0.15), (R + h) * Math.sin(a + step * 0.15));
    ctx.lineTo((R + h) * Math.cos(a + step * 0.35), (R + h) * Math.sin(a + step * 0.35));
    ctx.lineTo((R - h) * Math.cos(a + step * 0.45), (R - h) * Math.sin(a + step * 0.45));
    ctx.lineTo((R - h) * Math.cos(a + step), (R - h) * Math.sin(a + step));
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R * 0.18, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.7, 0); ctx.stroke();
  ctx.restore();
}
