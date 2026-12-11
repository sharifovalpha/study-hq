// 06 · Момент импульса и его сохранение
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, MONO, text, arrow, glowDot, drawWheel, pop } from './common.js';
import { makeSection, panel, line, arc, disc, dashed } from './engine.js';
const C = COLORS;

// chair model: I = 3,0 + 2·m·r², m = 2 kg, r 0,8 → 0,2 m; L = 11,12 conserved
const I_of = (r) => 3.0 + 2 * 2 * r * r, L0 = I_of(0.8) * 2;

export const make06 = (cue) => makeSection('06', cue, (c) => ({
  card: [c('start'), c('recall')], cardTitle: 'Момент импульса', end: cue['06.end'] + 0.9,
  scenes: [
    { a: c('recall'), title: 'Та же идея, что и с импульсом', layout: 'full',
      lines: [
        { at: c('recall') + 0.5, text: 'поступательное', x: 520, y: 290, color: C.lin, weight: 700, silent: true },
        { at: c('same'), text: 'вращательное', x: 1400, y: 290, color: C.eq, weight: 700 },
        { at: c('L1'), eq: 'L1', ex: 24, x: 520, y: 430 }, { at: c('L2'), eq: 'L2', ex: 30, x: 520, y: 590, box: false },
        { at: c('L3'), eq: 'L3', ex: 24, x: 1400, y: 430 }, { at: c('L4'), eq: 'L4', ex: 34, x: 1400, y: 590, glow: 20 },
        { at: c('L5'), eq: 'L5', ex: 28, label: 'точечная масса:', x: W / 2, y: 800 }] },
    { a: c('law'), title: 'Главный закон', layout: 'full',
      visual(ctx, t, u, al) {
        text(ctx, 'нет внешнего момента силы →', W / 2, 400, { size: 48, alpha: al * pop(t, c('law') + 1.5) });
        text(ctx, 'момент импульса не меняется', W / 2, 480, { size: 56, weight: 700, color: C.gold, alpha: al * pop(t, c('law') + 3), glow: 12 });
      },
      lines: [{ at: c('L6'), eq: 'L6', ex: 36, x: W / 2, y: 680 }, { at: c('L6') + 0.5, text: 'Στ — сумма внешних моментов сил', x: W / 2, y: 800, color: C.grey, italic: true, size: 34, silent: true }] },
    { a: c('vector'), title: 'L — вектор вдоль оси',
      visual(ctx, t, u, al) {
        // a spinning disc in perspective, L up its axis
        const x = 480, y = 680, R = 230, k = 0.32, a = -1.2 * u;
        ctx.save(); ctx.globalAlpha = clamp(al); ctx.strokeStyle = C.cyan; ctx.lineWidth = 6; ctx.shadowColor = C.cyan; ctx.shadowBlur = 20; ctx.fillStyle = rgba(C.cyan, 0.1);
        ctx.beginPath(); ctx.ellipse(x, y, R, R * k, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
        for (let i = 0; i < 3; i++) { const b = a + (i * 2 * Math.PI) / 3; glowDot(ctx, x + R * Math.cos(b), y + R * k * Math.sin(b), 8, C.gold, al); }
        const pc = pop(t, c('curl')), ly = y - 230, rx = 95, ry = 30;
        if (pc > 0) { ctx.save(); ctx.globalAlpha = al * pc * 0.45; ctx.strokeStyle = C.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, ly, rx, ry, 0, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
        arrow(ctx, x, y, x, y - 400, { color: C.eq, alpha: al * pop(t, c('vector') + 1, 0.6), lw: 9, head: 28 });
        if (pc > 0) {
          ctx.save(); ctx.globalAlpha = al * pc; ctx.strokeStyle = C.gold; ctx.lineWidth = 6; ctx.shadowColor = C.gold; ctx.shadowBlur = 12; ctx.beginPath(); ctx.ellipse(x, ly, rx, ry, 0, 0.35, Math.PI); ctx.stroke(); ctx.restore();
          const ax = x + rx * Math.cos(0.35), ay = ly + ry * Math.sin(0.35);
          arrow(ctx, ax - 30, ay + 6, ax + 12, ay - 8, { color: C.gold, alpha: al * pc, lw: 5, head: 20 });
        }
        text(ctx, 'L', x + 50, y - 380, { size: 60, italic: true, weight: 700, color: C.eq, alpha: al * pop(t, c('vector') + 1) });
        // curled fingers hint
      },
      lines: [{ at: c('rhr'), text: 'правило правой руки', weight: 700 },
        { at: c('curl'), text: 'пальцы — по вращению,', color: C.gold }, { at: c('curl') + 2, text: 'большой палец — направление L', color: C.eq, silent: true },
        { at: c('L7'), text: 'единицы: кг·м²/с', color: C.eq, weight: 700, size: 42 }] },
    { a: c('board'), title: 'Стул и гантели', board: true, lx: 1060, ly: 650, dy: 80,
      visual(ctx, t, u, al) {
        const r = lerp(0.8, 0.2, easeInOut(ramp(t, c('pull'), c('pull') + 2.5))), I = I_of(r), w = L0 / I, E = 0.5 * I * w * w;
        // angle = ∫ω dt, integrated numerically from the scene start (deterministic)
        let ang = 0; const dt = 1 / 30; for (let s = c('board'); s < t; s += dt) { const rr = lerp(0.8, 0.2, easeInOut(ramp(s, c('pull'), c('pull') + 2.5))); ang -= (L0 / I_of(rr)) * dt * 0.6; }
        const x = 480, y = 570, px = 280;
        disc(ctx, x, y, 150, rgba(C.cyan, 0.08), al, C.cyanDim);
        disc(ctx, x, y, 70, rgba(C.cyan, 0.3), al, C.cyan, 16);
        for (const k of [0, Math.PI]) {
          const cx = Math.cos(ang + k), sy = Math.sin(ang + k), rr = 70 + r * px;
          line(ctx, x + 70 * cx, y + 70 * sy, x + rr * cx, y + rr * sy, C.white, al, 8);
          disc(ctx, x + rr * cx, y + rr * sy, 28, C.gold, al, C.white, 16);
          if (t > c('cforce')) arrow(ctx, x + rr * cx, y + rr * sy, x + (rr - 90) * cx, y + (rr - 90) * sy, { color: C.pink, alpha: al * pop(t, c('cforce')), lw: 6 });
        }
        text(ctx, 'вид сверху', x, 960, { size: 30, italic: true, color: C.grey, alpha: al });
        panel(ctx, 1040, 240, 760, 360, al);
        [['r гантелей', `${r.toFixed(2).replace('.', ',')} м`, C.gold], ['I', `${I.toFixed(2).replace('.', ',')} кг·м²`, C.white], ['ω', `${w.toFixed(2).replace('.', ',')} рад/с`, C.cyan],
          ['L = Iω', `${(I * w).toFixed(1).replace('.', ',')} кг·м²/с`, C.eq], ['E = ½Iω²', `${E.toFixed(1).replace('.', ',')} Дж`, C.pink]].forEach(([k, v, col], i) => {
          text(ctx, k, 1080, 290 + i * 66, { size: 36, italic: true, color: col, align: 'left', alpha: al });
          text(ctx, v, 1760, 290 + i * 66, { size: 34, font: MONO, weight: 700, color: col, align: 'right', alpha: al, glow: i === 4 ? 18 * Math.exp(-Math.max(0, t - c('ke')) / 1.5) * (t > c('ke') ? 1 : 0) : 0 });
        });
      },
      lines: [{ at: c('how'), text: 'L сохраняется — откуда энергия?', weight: 700, until: c('answer') + 0.5, slot: 0 },
        { at: c('answer'), text: 'руки студента совершают работу', color: C.gold, weight: 700, slot: 0 },
        { at: c('pullin'), text: 'пока тянут: сила и смещение к центру → работа > 0', size: 30, slot: 1 },
        { at: c('noTau'), text: 'сила направлена на ось → момента нет', size: 32, slot: 2 },
        { at: c('summary'), text: 'энергия меняется, L — нет', color: C.eq, weight: 700, size: 42, slot: 3 }] },
    { a: c('trap'), title: 'Ловушка', layout: 'full',
      lines: [{ at: c('trap') + 1.5, eq: 'L8', ex: 36, x: W / 2, y: 400, cross: c('wrong') },
        { at: c('wrong'), text: 'это было бы сохранение энергии — неверно', x: W / 2, y: 560, color: C.pink, weight: 700, size: 44, silent: true },
        { at: c('wrong') + 2, eq: 'c_L', ex: 36, x: W / 2, y: 740, label: 'верно:' }] },
    { a: c('dwarf'), title: 'Задача: белый карлик',
      visual(ctx, t, u, al) {
        const sh = easeInOut(ramp(t, c('L9') + 1, c('L9') + 4)), R = lerp(260, 14, sh), x = 480, y = 590;
        ctx.save(); ctx.globalAlpha = clamp(al); const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6);
        const col = sh > 0.5 ? '#dfeaff' : C.gold; g.addColorStop(0, '#fff'); g.addColorStop(0.45, col); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * 1.6, 0, 7); ctx.fill(); ctx.restore();
        dashed(ctx, x - 260, y + 300, x + 260, y + 300, rgba(C.white, 0.3), al, 2);
        const spin = sh > 0.95 ? (t - c('L9') - 4) * 12 : u * 0.2;
        arc(ctx, x, y, Math.max(40, R + 40), spin, spin + 1.2, C.cyan, al, 4, 12);
        text(ctx, sh > 0.5 ? 'R = 0,01 R☉' : 'Солнце', x, y + 360, { size: 38, weight: 700, alpha: al });
      },
      lines: [{ at: c('L9'), eq: 'L9', ex: 26 }, { at: c('L10'), eq: 'L10', ex: 24, unit: 'мин' },
        { at: c('L10') + 2, text: '25 суток → примерно 3,5–3,6 минуты', color: C.gold, weight: 700, size: 44 }] },
  ],
}));
