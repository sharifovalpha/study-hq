// 03 · Момент силы
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, MONO, text, arrow, glowDot, drawWheel, pop } from './common.js';
import { makeSection, panel, line, arc, disc, dashed } from './engine.js';
const C = COLORS;

/** a spanner from the nut at (x, y), pointing at angle a, length L */
function wrench(ctx, x, y, a, L, al) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.translate(x, y); ctx.rotate(a);
  ctx.shadowColor = C.cyan; ctx.shadowBlur = 18; ctx.fillStyle = rgba(C.cyan, 0.16); ctx.strokeStyle = C.cyan; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(20, -16, L - 20, 32, 14); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
  // hexagonal nut = the axis
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.translate(x, y); ctx.fillStyle = '#0b1838'; ctx.strokeStyle = C.white; ctx.lineWidth = 3;
  ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(24 * Math.cos(a + i * Math.PI / 3), 24 * Math.sin(a + i * Math.PI / 3)); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** r, F at angle θ to r, the perpendicular part, the line of action and the lever arm d */
function torqueFig(ctx, t, al, { th, showPerp = 0, showArm = 0, ox = 300, oy = 640, L = 520 }) {
  const Fx = Math.cos(-th), Fy = Math.sin(-th), ex = ox + L, ey = oy, FL = 230;
  wrench(ctx, ox, oy, 0, L + 30, al * 0.8);
  line(ctx, ox, oy, ex, ey, C.white, al, 3);
  text(ctx, 'r', ox + L / 2, oy + 50, { size: 46, italic: true, alpha: al });
  // line of action (dashed, both ways) and the lever arm d from the axis to it
  if (showArm > 0) {
    dashed(ctx, ex - Fx * 700, ey - Fy * 700, ex + Fx * 400, ey + Fy * 400, rgba(C.white, 0.7), al * showArm, 3);
    const s = -(Fx * (ox - ex) + Fy * (oy - ey)), px = ex - Fx * s, py = ey - Fy * s; // foot of the perpendicular
    const pr = (ox - ex) * Fx + (oy - ey) * Fy, fx = ex + Fx * pr, fy = ey + Fy * pr;
    dashed(ctx, ox, oy, fx, fy, C.cyan, al * showArm, 5, [10, 8]);
    const nl = Math.hypot(fx - ox, fy - oy) || 1, sx = (fy - oy) / nl, sy = -(fx - ox) / nl, sg = sy > 0 ? -1 : 1; // label on the upper side of d
    text(ctx, 'd', (ox + fx) / 2 + sg * sx * 48, (oy + fy) / 2 + sg * sy * 48, { size: 46, italic: true, color: C.cyan, alpha: al * showArm });
  }
  arrow(ctx, ex, ey, ex + Fx * FL, ey + Fy * FL, { color: C.eq, alpha: al, lw: 7 });
  text(ctx, 'F', ex + Fx * (FL + 40) + 34, ey + Fy * (FL + 40), { size: 48, italic: true, color: C.eq, alpha: al });
  arc(ctx, ex, ey, 70, 0, -th, C.gold, al, 3, 6);
  text(ctx, 'θ', ex + 100 * Math.cos(-th / 2), ey + 100 * Math.sin(-th / 2), { size: 40, italic: true, color: C.gold, alpha: al });
  if (showPerp > 0) {
    const pl = FL * Math.sin(th);
    arrow(ctx, ex, ey, ex, ey - pl, { color: C.gold, alpha: al * showPerp, lw: 7 });
    dashed(ctx, ex, ey - pl, ex + Fx * FL, ey + Fy * FL, rgba(C.gold, 0.6), al * showPerp, 2, [6, 6]);
    text(ctx, 'F sin θ', ex - 90, ey - pl / 2, { size: 38, italic: true, color: C.gold, alpha: al * showPerp });
  }
  glowDot(ctx, ox, oy, 8, C.white, al);
}

export const make03 = (cue) => makeSection('03', cue, (c) => ({
  card: [c('start'), c('wrench')], cardTitle: 'Момент силы', end: cue['04.start'],
  scenes: [
    { a: c('wrench'), title: 'Вращающее действие силы',
      visual(ctx, t, u, al) {
        const along = pop(t, c('along'), 0.5), ox = 240, oy = 600, L = 600;
        const turn = 0.25 * easeInOut(ramp(t, c('wrench') + 1.5, c('wrench') + 3.5)) * (1 - along);
        wrench(ctx, ox, oy, turn, L, al);
        const ex = ox + (L - 40) * Math.cos(turn), ey = oy + (L - 40) * Math.sin(turn);
        arrow(ctx, ex, ey - 200, ex, ey - 30, { color: C.eq, alpha: al * (1 - along), lw: 7 });
        arrow(ctx, ex + 210, ey, ex + 30, ey, { color: C.eq, alpha: al * along, lw: 7 });
        if (along > 0) text(ctx, '✗', ex + 120, ey - 70, { size: 70, color: C.pink, alpha: al * along, glow: 16 });
      },
      lines: [{ at: c('wrench') + 1, text: 'длинный ключ → легче', color: C.gold, weight: 700 },
        { at: c('along'), text: 'вдоль ключа → ничего', color: C.pink, weight: 700 }] },
    { a: c('formula'), title: 'τ = rF sin θ',
      visual(ctx, t, u, al) {
        torqueFig(ctx, t, al, { th: 1.0, ox: 140, oy: 680, L: 500, showPerp: pop(t, c('perp') + 1, 0.6) * (1 - pop(t, c('arm'), 0.5)), showArm: pop(t, c('arm') + 2, 0.6) });
      },
      lines: [{ at: c('formula') + 0.5, eq: 'tau', ex: 32 },
        { at: c('rdef'), text: 'r — от оси до точки приложения', size: 34, color: C.grey },
        { at: c('rdef') + 4, text: 'θ — угол между F и r', size: 34, color: C.grey },
        { at: c('perp'), eq: 'tau_perp', ex: 28, label: 'или' },
        { at: c('arm') + 2, eq: 'tau_arm', ex: 28, label: 'или' },
        { at: c('arm') + 5, eq: 'arm', ex: 28, label: 'плечо' }] },
    { a: c('board'), title: 'Меняем угол', board: true,
      visual(ctx, t, u, al) {
        // θ: 60° → 90° at "при 90", then down towards 0
        const deg = t < c('ninety') - 0.5 ? 60 : t < c('zero') ? lerp(60, 90, easeInOut(ramp(t, c('ninety') - 0.5, c('ninety') + 1))) : lerp(90, 3, easeInOut(ramp(t, c('zero'), c('zero') + 3)));
        const th = (deg * Math.PI) / 180;
        torqueFig(ctx, t, al, { th, ox: 140, oy: 680, L: 500, showArm: 1 });
        panel(ctx, 1080, 300, 700, 260, al);
        text(ctx, 'θ', 1130, 370, { size: 44, italic: true, color: C.gold, align: 'left', alpha: al });
        text(ctx, `${deg.toFixed(0)}°`, 1730, 370, { size: 42, font: MONO, weight: 700, color: C.gold, align: 'right', alpha: al });
        const tw = text(ctx, 'τ / τ', 1130, 460, { size: 40, italic: true, color: C.eq, align: 'left', alpha: al });
        text(ctx, 'max', 1130 + tw + 2, 474, { size: 24, italic: true, color: C.eq, align: 'left', alpha: al });
        const s = Math.sin(th);
        ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(C.eq, 0.2); ctx.fillRect(1330, 445, 400, 30); ctx.fillStyle = C.eq; ctx.shadowColor = C.eq; ctx.shadowBlur = 14; ctx.fillRect(1330, 445, 400 * s, 30); ctx.restore();
      },
      lines: [{ at: c('board') + 1, text: 'пунктир — линия действия силы', x: 1430, y: 640, size: 34 },
        { at: c('board') + 3, text: 'голубой — плечо d', x: 1430, y: 700, size: 34, color: C.cyan },
        { at: c('ninety'), text: '90°: плечо = r, τ максимален', x: 1430, y: 800, weight: 700, color: C.gold },
        { at: c('zero') + 1, text: 'θ → 0: плечо и τ исчезают', x: 1430, y: 880, weight: 700, color: C.pink }] },
    { a: c('units'), title: 'Единицы', layout: 'full',
      lines: [{ at: c('units') + 0.5, text: 'Н·м — ньютон-метр', x: W / 2, y: 380, size: 70, weight: 700, glow: 12 },
        { at: c('nojoule') - 2, text: 'те же единицы, что у джоуля…', x: W / 2, y: 540, size: 44, color: C.grey, italic: true },
        { at: c('nojoule'), text: '…но момент силы — не энергия', x: W / 2, y: 640, size: 52, weight: 700, color: C.pink },
        { at: c('nojoule') + 0.4, eq: 'tau_unit', ex: 30, x: W / 2, y: 790, silent: true }] },
    { a: c('work'), title: 'Работа и мощность',
      visual(ctx, t, u, al) {
        const ox = 200, oy = 680, L = 520, dphi = 0.45 * easeInOut(ramp(t, c('turn') + 1, c('turn') + 3));
        wrench(ctx, ox, oy, 0, L + 30, al * 0.3);
        wrench(ctx, ox, oy, -dphi, L + 30, al);
        if (dphi > 0.01) {
          arc(ctx, ox, oy, L, 0, -dphi, C.eq, al, 7, 16);
          arc(ctx, ox, oy, 120, 0, -dphi, C.gold, al, 3, 6);
          text(ctx, 'Δφ', ox + 170 * Math.cos(-dphi / 2), oy + 170 * Math.sin(-dphi / 2), { size: 38, italic: true, color: C.gold, alpha: al });
          text(ctx, 'r Δφ', ox + (L + 70) * Math.cos(-dphi / 2), oy + (L + 70) * Math.sin(-dphi / 2), { size: 40, italic: true, color: C.eq, alpha: al });
        }
        const ex = ox + L * Math.cos(-dphi), ey = oy + L * Math.sin(-dphi);
        arrow(ctx, ex, ey, ex - 170 * Math.sin(dphi), ey - 170 * Math.cos(dphi), { color: C.gold, alpha: al * pop(t, c('turn') + 2), lw: 7 });
        text(ctx, 'F', ex + 40, ey - 150, { size: 40, italic: true, color: C.gold, alpha: al * pop(t, c('turn') + 2) });
        text(ctx, '⊥', ex + 66, ey - 136, { size: 26, color: C.gold, alpha: al * pop(t, c('turn') + 2) });
      },
      lines: [{ at: c('turn') + 2.5, eq: 'tw1', ex: 28 }, { at: c('wres'), eq: 'tw2', ex: 28 }, { at: c('power'), eq: 'tP', ex: 32 },
        { at: c('power') + 4, text: 'сравните:  W = Fs,   P = Fv', color: C.lin, italic: true }] },
    { a: c('lever'), title: 'Правило моментов',
      visual(ctx, t, u, al) {
        const px = 520, py = 650, tilt = 0.12 * Math.exp(-u * 0.9) * Math.cos(u * 4);
        ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(C.cyan, 0.25); ctx.strokeStyle = C.cyan; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 50, py + 90); ctx.lineTo(px + 50, py + 90); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.translate(px, py); ctx.rotate(tilt);
        line(ctx, -420, 0, 420, 0, C.white, al, 8, 10);
        [[-360, 2, '2 кг', '1,5 м'], [240, 3, '3 кг', '1,0 м']].forEach(([x, m, lab, d]) => {
          const s = 34 + m * 10;
          ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = rgba(C.gold, 0.3); ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.shadowColor = C.gold; ctx.shadowBlur = 14;
          ctx.fillRect(x - s / 2, -s - 4, s, s); ctx.strokeRect(x - s / 2, -s - 4, s, s); ctx.restore();
          text(ctx, lab, x, -s - 40, { size: 34, weight: 700, alpha: al });
          text(ctx, d, x / 2, 40, { size: 30, italic: true, color: C.grey, alpha: al });
        });
        ctx.restore();
        text(ctx, '2g · 1,5 = 3g · 1,0', px, 880, { size: 44, font: MONO, weight: 700, color: C.gold, alpha: al * pop(t, c('rule') + 1) });
        text(ctx, '(mg · d с обеих сторон, g сокращается)', px, 940, { size: 30, italic: true, color: C.grey, alpha: al * pop(t, c('rule') + 2) });
      },
      lines: [{ at: c('lever') + 1.5, text: 'по часовой = против часовой' }, { at: c('rule'), eq: 'mom', ex: 32 }] },
    { a: c('couple'), title: 'Пара сил',
      visual(ctx, t, u, al) {
        const x = 520, y = 600, a = -0.5 * Math.max(0, u - 2) ** 1.5 * 0.3, L = 260;
        const ax = x + L * Math.cos(a), ay = y + L * Math.sin(a), bx = x - L * Math.cos(a), by = y - L * Math.sin(a);
        line(ctx, bx, by, ax, ay, C.cyan, al, 14, 16); disc(ctx, x, y, 8, C.white, al);
        const nx = -Math.sin(a), ny = Math.cos(a);
        arrow(ctx, ax, ay, ax - nx * 170, ay - ny * 170, { color: C.eq, alpha: al, lw: 7 });
        arrow(ctx, bx, by, bx + nx * 170, by + ny * 170, { color: C.eq, alpha: al, lw: 7 });
        text(ctx, 'F', ax + 40, ay - 120, { size: 44, italic: true, color: C.eq, alpha: al });
        text(ctx, 'F', bx - 40, by + 120, { size: 44, italic: true, color: C.eq, alpha: al });
      },
      lines: [{ at: c('couple') + 1, text: 'две равные противоположные силы' }, { at: c('couple') + 3, text: 'на разных линиях', silent: true },
        { at: c('couple') + 5, eq: 'couple', ex: 28 }, { at: c('couple') + 7, text: 'не сдвигается, но поворачивается', color: C.gold, weight: 700 }] },
    { a: c('screw'), title: 'Винтовой домкрат', dy: 130,
      visual(ctx, t, u, al) {
        // left: the hand's circle (top view); right: the screw rising one pitch per turn
        const turns = 0.35 * u, ang = -2 * Math.PI * turns;
        arc(ctx, 330, 560, 200, 0, 6.2832, rgba(C.gold, 0.6), al, 4, 10);
        line(ctx, 330, 560, 330 + 200 * Math.cos(ang), 560 + 200 * Math.sin(ang), C.white, al, 5);
        glowDot(ctx, 330 + 200 * Math.cos(ang), 560 + 200 * Math.sin(ang), 14, C.gold, al);
        text(ctx, '2πr за оборот', 330, 820, { size: 36, italic: true, color: C.gold, alpha: al });
        const sx = 760, rise = (turns % 3) * 22, y0 = 800 - rise;
        ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = C.cyan; ctx.lineWidth = 3; ctx.shadowColor = C.cyan; ctx.shadowBlur = 10;
        ctx.strokeRect(sx - 40, y0 - 360, 80, 360);
        for (let i = 0; i < 12; i++) { const y = y0 - 20 - i * 28; ctx.beginPath(); ctx.moveTo(sx - 40, y + 10); ctx.lineTo(sx + 40, y - 4); ctx.stroke(); }
        ctx.fillStyle = rgba(C.cyan, 0.2); ctx.fillRect(sx - 110, y0 - 390, 220, 30); ctx.strokeRect(sx - 110, y0 - 390, 220, 30);
        ctx.restore();
        text(ctx, 'шаг L', sx + 120, y0 - 200, { size: 34, italic: true, color: C.cyan, alpha: al, align: 'left' });
      },
      lines: [{ at: c('screw') + 2, text: 'рука: путь 2πr', color: C.gold }, { at: c('screw') + 4.5, text: 'винт: шаг резьбы L', color: C.cyan, silent: true },
        { at: c('gain'), eq: 'screw', ex: 30 }, { at: c('gain') + 1.5, text: 'F₁ — сила руки, F₂ — подъёмная сила', size: 32, color: C.grey, italic: true, silent: true },
        { at: c('jack'), text: 'небольшим усилием руки — поднять машину', weight: 700, size: 36 }] },
  ],
}));
