// 04 · Момент инерции
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, MONO, text, arrow, glowDot, drawWheel, pop } from './common.js';
import { makeSection, panel, line, arc, arcHead, disc, dashed } from './engine.js';
const C = COLORS;

/** a light rod with a mass at each end at distance r (px), turned by angle a */
function rod(ctx, x, y, half, r, a, al, { pivotEnd = false, ms = 0 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), x0 = pivotEnd ? x : x - half * c, y0 = pivotEnd ? y : y - half * s, x1 = x0 + 2 * half * c, y1 = y0 + 2 * half * s;
  line(ctx, x0, y0, x1, y1, C.cyan, al, 10, 14);
  disc(ctx, x, y, 9, C.white, al);
  if (ms) for (const k of [-1, 1]) disc(ctx, x + k * r * c, y + k * r * s, ms, C.gold, al, C.white, 16);
}

/** small outline icons for the standard results */
function shape(ctx, kind, x, y, al, ang) {
  const col = C.cyan;
  if (kind === 'hoop') { arc(ctx, x, y, 90, 0, 6.2832, col, al, 9, 18); glowDot(ctx, x + 90 * Math.cos(ang), y + 90 * Math.sin(ang), 8, C.gold, al); }
  if (kind === 'disc') { drawWheel(ctx, x, y, 90, ang, { alpha: al, spokes: 0 }); disc(ctx, x, y, 88, rgba(col, 0.25), al); }
  if (kind === 'sphere') {
    ctx.save(); ctx.globalAlpha = clamp(al); const g = ctx.createRadialGradient(x - 30, y - 30, 5, x, y, 95);
    g.addColorStop(0, '#bfefff'); g.addColorStop(0.5, rgba(col, 0.6)); g.addColorStop(1, rgba(col, 0.05)); ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 90, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp(al) * 0.6; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 90 * Math.abs(Math.cos(ang)), 90, 0, 0, 7); ctx.stroke(); ctx.restore();
  }
  if (kind === 'rodc') { rod(ctx, x, y, 120, 0, ang, al); }
  if (kind === 'rode') { rod(ctx, x - 60, y, 120, 0, ang, al, { pivotEnd: true }); }
}

export const make04 = (cue) => makeSection('04', cue, (c) => ({
  card: [c('start'), c('resist')], cardTitle: 'Момент инерции', end: cue['05.start'],
  scenes: [
    { a: c('resist'), title: 'Масса и момент инерции',
      visual(ctx, t, u, al) {
        // left: a block that's hard to accelerate; right: a rod that's hard to spin up
        const p1 = pop(t, c('resist')), p2 = pop(t, c('resist') + 2.5);
        const bx = 260 + 60 * easeInOut(ramp(t, c('resist') + 0.8, c('resist') + 2.5));
        ctx.save(); ctx.globalAlpha = al * p1; ctx.fillStyle = rgba(C.lin, 0.2); ctx.strokeStyle = C.lin; ctx.lineWidth = 3; ctx.fillRect(bx, 360, 140, 140); ctx.strokeRect(bx, 360, 140, 140); ctx.restore();
        text(ctx, 'm', bx + 70, 430, { size: 54, italic: true, color: C.lin, alpha: al * p1 });
        arrow(ctx, bx - 150, 430, bx - 10, 430, { color: C.lin, alpha: al * p1, lw: 6 });
        rod(ctx, 450, 760, 230, 200, -0.4 * Math.max(0, t - c('resist') - 3) ** 1.4 * 0.25, al * p2, { ms: 26 });
        text(ctx, 'I', 450, 900, { size: 54, italic: true, color: C.eq, alpha: al * p2 });
      },
      lines: [{ at: c('resist') + 0.5, text: 'масса сопротивляется ускорению', color: C.lin },
        { at: c('resist') + 2.5, text: 'I сопротивляется раскручиванию', color: C.eq },
        { at: c('where') + 1, text: 'и зависит от того, где масса', color: C.gold, weight: 700 }] },
    { a: c('deriv'), title: 'Вывод: почему I = mr²', dy: 106, ly: 280,
      visual(ctx, t, u, al) {
        const x = 480, y = 600, R = 250, a = -0.25 * Math.max(0, t - c('one')) ** 2 * 0.15 - 0.5;
        arc(ctx, x, y, R, 0, 6.2832, rgba(C.cyan, 0.4), al, 3, 0);
        line(ctx, x, y, x + R * Math.cos(a), y + R * Math.sin(a), C.white, al, 3);
        disc(ctx, x, y, 7, C.white, al);
        const bx = x + R * Math.cos(a), by = y + R * Math.sin(a);
        arrow(ctx, bx, by, bx + Math.sin(a) * 170, by - Math.cos(a) * 170, { color: C.eq, alpha: al * pop(t, c('one') + 2), lw: 7 });
        text(ctx, 'F', bx + Math.sin(a) * 200, by - Math.cos(a) * 200, { size: 44, italic: true, color: C.eq, alpha: al * pop(t, c('one') + 2) });
        disc(ctx, bx, by, 24, C.gold, al, C.white, 18);
        text(ctx, 'm', bx + 40, by - 30, { size: 40, italic: true, color: C.gold, alpha: al });
        text(ctx, 'r', x + (R / 2) * Math.cos(a) + 20, y + (R / 2) * Math.sin(a) + 30, { size: 42, italic: true, alpha: al });
      },
      lines: [{ at: c('i1'), eq: 'i1', ex: 26 }, { at: c('i2'), eq: 'i2', ex: 26 }, { at: c('i3'), eq: 'i3', ex: 26 },
        { at: c('i3') + 2.5, eq: 'i4', ex: 26 }, { at: c('i5') + 1.5, eq: 'i5', ex: 30, box: true }, { at: c('i6'), eq: 'i6', ex: 26 }] },
    { a: c('why'), title: 'Смысл r²',
      visual(ctx, t, u, al) {
        const x = 480, y = 600, f2 = easeInOut(ramp(t, c('i7'), c('i7') + 1.5)), r = lerp(150, 300, f2), a = -0.3 * u;
        line(ctx, x, y, x + r * Math.cos(a), y + r * Math.sin(a), C.cyan, al, 8, 12); disc(ctx, x, y, 9, C.white, al);
        disc(ctx, x + r * Math.cos(a), y + r * Math.sin(a), 26, C.gold, al, C.white, 18);
        const bx = x + r * Math.cos(a), by = y + r * Math.sin(a), v = 0.3 * r;
        arrow(ctx, bx, by, bx + Math.sin(a) * v, by - Math.cos(a) * v, { color: C.gold, alpha: al * pop(t, c('f2')), lw: 6 });
        text(ctx, f2 > 0.5 ? '2r' : 'r', x + (r / 2) * Math.cos(a), y + (r / 2) * Math.sin(a) + 44, { size: 44, italic: true, alpha: al });
      },
      lines: [{ at: c('f1'), text: '1-й множитель r: сила дальше от оси', color: C.eq }, { at: c('f1') + 2, text: '→ больший момент силы', silent: true },
        { at: c('f2'), text: '2-й множитель r: масса дальше от оси', color: C.gold }, { at: c('f2') + 2, text: '→ движется быстрее при той же ω', silent: true },
        { at: c('i7'), eq: 'i7', ex: 30, box: true }] },
    { a: c('board'), title: 'Тот же момент силы — 3 секунды', board: true,
      visual(ctx, t, u, al) {
        // run 1: masses close (r = 0,3); run 2: masses out (r = 0,9) → I × 9, α / 9
        const tA = c('push') + 0.5, tO = c('out'), tB = c('slower') - 1.2, out = easeInOut(ramp(t, tO + 0.5, tB - 0.3));
        const a1 = 1.2, a2 = a1 / 9, spin = (tt, t0, al) => { const s = clamp(tt - t0, 0, 3); return [-0.5 * al * s * s - al * 3 * Math.max(0, tt - t0 - 3), al * s * (tt >= t0 ? 1 : 0)]; };
        let ang, wShow;
        if (t < tO) [ang, wShow] = spin(t, tA, a1);
        else if (t < tB) { const [a0, w0] = spin(tO, tA, a1), k = Math.min(1, (t - tO) / 0.08), k2 = k * (2 - k); ang = a0 - w0 * 0.04 * k2; wShow = w0 * (1 - k); } // brake to a full stop, then a fresh run
        else { const [a0] = spin(tO, tA, a1), [a3, w3] = spin(t, tB, a2); ang = a0 - spin(tO, tA, a1)[1] * 0.04 + a3; wShow = w3; }
        const r = lerp(90, 270, out);
        rod(ctx, 500, 600, 300, r, ang, al, { ms: 26 });
        panel(ctx, 1080, 300, 700, 260, al);
        text(ctx, 'r масс', 1130, 370, { size: 40, italic: true, color: C.gold, align: 'left', alpha: al });
        text(ctx, `${lerp(0.3, 0.9, out).toFixed(1).replace('.', ',')} м`, 1730, 370, { size: 40, font: MONO, weight: 700, color: C.gold, align: 'right', alpha: al });
        text(ctx, 'ω', 1130, 460, { size: 44, italic: true, color: C.cyan, align: 'left', alpha: al });
        text(ctx, `${wShow.toFixed(2).replace('.', ',')} рад/с`, 1730, 460, { size: 40, font: MONO, weight: 700, color: C.cyan, align: 'right', alpha: al });
        // torque indicator: a curved arrow under the rod, counter-clockwise like the spin-up
        if ((t >= tA && t < tA + 3) || (t >= tB && t < tB + 3)) {
          arc(ctx, 500, 600, 330, 1.15, 1.95, C.eq, al, 7, 16); arcHead(ctx, 500, 600, 330, 1.15, -1, C.eq, al);
          text(ctx, 'τ', 500, 990, { size: 56, italic: true, color: C.eq, alpha: al, glow: 12 });
        }
      },
      lines: [{ at: c('out'), text: 'массы — наружу', x: 1430, y: 660, color: C.gold },
        { at: c('slower'), text: 'масса та же — I в 9 раз больше', x: 1430, y: 750, weight: 700 },
        { at: c('slower') + 1, text: '→ раскручивается медленнее', x: 1430, y: 820, weight: 700, color: C.pink, silent: true }] },
    { a: c('std'), title: 'Стандартные результаты', layout: 'full',
      visual(ctx, t, u, al) {
        const names = [['hoop', 'кольцо', 's1'], ['disc', 'диск / сплошной цилиндр', 's2'], ['sphere', 'сплошной шар', 's3'], ['rodc', 'стержень (середина)', 's4'], ['rode', 'стержень (конец)', 's5']];
        names.forEach(([k, lab, cueK], i) => {
          const x = 220 + i * 370, p = pop(t, c(cueK), 0.5); if (p <= 0) return;
          shape(ctx, k, x, 480, al * p, -0.9 * (t - c(cueK)));
          text(ctx, lab, x, 650, { size: 28, weight: 700, alpha: al * p });
        });
      },
      lines: ['sI1', 'sI2', 'sI3', 'sI4', 'sI5'].map((id, i) => ({ at: c(`s${i + 1}`) + 0.3, eq: id, ex: 24, x: 220 + i * 370, y: 760 })) },
    { a: c('pair'), title: 'I зависит от оси',
      visual(ctx, t, u, al) {
        const a = -0.8 * u;
        rod(ctx, 480, 580, 150, 0, a, al);
        rod(ctx, 1440, 580, 150, 0, a, al, { pivotEnd: true });
        text(ctx, 'вокруг середины', 480, 900, { size: 38, weight: 700, alpha: al });
        text(ctx, 'вокруг конца', 1440, 900, { size: 38, weight: 700, alpha: al });
        text(ctx, 'тот же стержень', W / 2, 260, { size: 40, italic: true, color: C.grey, alpha: al });
      },
      layout: 'full',
      lines: [{ at: c('pair') + 1, eq: 'sI4', ex: 26, x: 480, y: 960 }, { at: c('pair') + 1.6, eq: 'sI5', ex: 26, x: 1440, y: 960, silent: true },
        { at: c('axis'), text: 'момент инерции относится к оси, а не к телу', x: W / 2, y: 330, color: C.gold, weight: 700, size: 42 }] },
    { a: c('skater'), title: 'Задача: фигуристка', dy: 120,
      visual(ctx, t, u, al) {
        // top view: body = cylinder, arms = rods about their ends
        const out = easeInOut(ramp(t, c('sk2a'), c('sk2a') + 1.5)), w = lerp(4, 0.62, out), a = -w * 0.25 * u;
        const x = 480, y = 540, R = 80, L = lerp(36, 250, out);
        disc(ctx, x, y, R, rgba(C.cyan, 0.25), al, C.cyan, 20);
        for (const k of [0, Math.PI]) {
          const c0 = Math.cos(a + k), s0 = Math.sin(a + k);
          line(ctx, x + R * c0, y + R * s0, x + (R + L) * c0, y + (R + L) * s0, C.gold, al, 16, 14);
        }
        text(ctx, out > 0.5 ? 'руки разведены' : 'руки прижаты', x, y + 410, { size: 40, weight: 700, alpha: al });
      },
      lines: [{ at: c('sk1') - 1.5, text: 'модель: тело — цилиндр, руки — стержни', color: C.grey, italic: true, size: 30, x: 480, y: 1000, silent: true },
        { at: c('sk2') + 1, text: 'пример: M = 50 кг, R = 0,12 м; руки 2 × 7,5 кг, L ≈ 0,65 м', color: C.grey, italic: true, size: 26, x: 480, y: 1040, silent: true },
        { at: c('sk1') + 1, eq: 'sk1', ex: 28, unit: 'кг·м²', label: 'прижаты:' },
        { at: c('sk2'), eq: 'sk2', ex: 28, unit: 'кг·м²', label: 'разведены:' },
        { at: c('sk3'), eq: 'sk3', ex: 28 },
        { at: c('sk3') + 1.5, text: 'масса та же — изменилось лишь её расположение', color: C.grey, italic: true, size: 32 },
        { at: c('sk3') + 3.5, text: 'I вырос больше чем в 6 раз', color: C.gold, weight: 700, size: 44 }] },
  ],
}));
