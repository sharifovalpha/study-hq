// 01 · Угол, угловая скорость, угловое ускорение
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, SERIF, MONO, text, roundRect, arrow, glowDot, drawWheel, eq, pop } from './common.js';
import { makeSection, panel, line, arc, disc, dashed } from './engine.js';
const C = COLORS;
const WX = 520, WY = 590;

export const make01 = (cue) => makeSection('01', cue, (c) => ({
  card: [c('start'), c('arc')], cardTitle: 'Угол, угловая скорость, угловое ускорение', end: cue['02.start'],
  scenes: [
    { a: c('arc'), title: 'Дуга и радиан',
      visual(ctx, t, u, al) {
        const th = Math.min(2 * Math.PI, 0.25 + 0.5 * u), R = 260;
        drawWheel(ctx, WX, WY, R, -th, { alpha: al * 0.6, marker: false });
        line(ctx, WX, WY, WX + R, WY, C.white, al, 4); line(ctx, WX, WY, WX + R * Math.cos(-th), WY + R * Math.sin(-th), C.white, al, 4);
        arc(ctx, WX, WY, R, 0, -th, C.eq, al, 9, 18); arc(ctx, WX, WY, 60, 0, -th, C.gold, al, 4, 8);
        glowDot(ctx, WX + R * Math.cos(-th), WY + R * Math.sin(-th), 14, C.gold, al);
        text(ctx, 'r', WX + R / 2, WY + 30, { size: 46, italic: true, alpha: al });
        text(ctx, 'θ', WX + 85 * Math.cos(-th / 2), WY + 85 * Math.sin(-th / 2), { size: 42, italic: true, color: C.gold, alpha: al });
        text(ctx, 's', WX + (R + 40) * Math.cos(-th / 2), WY + (R + 40) * Math.sin(-th / 2), { size: 46, italic: true, color: C.eq, alpha: al });
      },
      lines: [{ at: c('arclen'), eq: 's_rtheta', ex: 30 }, { at: c('raddef'), text: 'это определение радиана', italic: true, color: C.grey },
        { at: c('fullturn'), eq: 'full_turn', ex: 26, unit: 'рад' }, { at: c('fullturn') + 2.5, text: '1 оборот = 2π радиан', color: C.gold, weight: 700, size: 44 }] },
    { a: c('speed'), title: 'Скорость точки',
      visual(ctx, t, u, al) {
        const w = 0.8, R = 270, ang = -w * u;
        drawWheel(ctx, WX, WY, R, ang, { alpha: al, marker: false });
        [0.35, 0.65, 1].forEach((f, i) => {
          const r = R * f, a = ang - 1.1 * i - 0.6, x = WX + r * Math.cos(a), y = WY + r * Math.sin(a);
          const L = 160 * f, tx = Math.sin(a), ty = -Math.cos(a);
          arrow(ctx, x, y, x + tx * L, y + ty * L, { color: C.gold, alpha: al * pop(t, c('fartherfast') - 2.5 + i * 0.4), lw: 5 });
          glowDot(ctx, x, y, 11, C.gold, al);
        });
      },
      lines: [{ at: c('speed') + 1.2, eq: 'v_rw', ex: 30 }, { at: c('sameomega'), text: 'ω одна и та же для всех точек', color: C.white },
        { at: c('fartherfast'), text: 'дальше от оси → быстрее', color: C.gold, weight: 700 }] },
    { a: c('tang'), title: 'Касательное ускорение',
      visual(ctx, t, u, al) {
        const alpha = 0.5, ang = -0.5 * alpha * u * u, w = alpha * u, R = 270;
        drawWheel(ctx, WX, WY, R, ang, { alpha: al });
        const x = WX + R * Math.cos(ang), y = WY + R * Math.sin(ang), tx = Math.sin(ang), ty = -Math.cos(ang);
        arrow(ctx, x, y, x + tx * 40 * w, y + ty * 40 * w, { color: C.gold, alpha: al, lw: 5 });
        text(ctx, 'v', x + tx * 40 * w + 30, y + ty * 40 * w - 10, { size: 40, italic: true, color: C.gold, alpha: al * clamp(w * 2) });
        text(ctx, `ω растёт`, WX, WY + R + 70, { size: 38, italic: true, color: C.grey, alpha: al });
      },
      lines: [{ at: c('tang') + 1.5, eq: 'at_ra', ex: 30 }, { at: c('tang') + 3, text: 'α — как быстро раскручивается колесо', color: C.grey, italic: true }] },
    { a: c('units'), title: 'Перевод единиц',
      visual(ctx, t, u, al) {
        drawWheel(ctx, WX, WY, 250, -2 * Math.PI * 0.5 * u, { alpha: al });
        text(ctx, 'f оборотов в секунду', WX, WY + 330, { size: 36, italic: true, color: C.grey, alpha: al });
      },
      lines: [{ at: c('units') + 0.8, eq: 'w_f', ex: 28 }, { at: c('rpm'), eq: 'rpm', ex: 28, unit: 'рад/с' }, { at: c('rpm') + 1, text: 'n — обороты в минуту', italic: true, color: C.grey }] },
    { a: c('constalpha'), title: 'Постоянное α: уравнения переносятся буква в букву',
      lines: [
        { at: c('constalpha') + 1.5, text: 'поступательное', x: 560, y: 300, color: C.lin, weight: 700, silent: true },
        { at: c('constalpha') + 1.5, text: 'вращательное', x: 1360, y: 300, color: C.eq, weight: 700 },
        ...['1', '2', '3', '4'].flatMap((n, i) => [
          { at: c(`k${n}`), eq: `l${n}`, ex: 26, x: 560, y: 430 + i * 130, silent: true },
          { at: c(`k${n}`) + 0.4, eq: `k${n}`, ex: 26, x: 1360, y: 430 + i * 130 }]),
      ] },
    { a: c('board'), title: 'Раскрутка из покоя', board: true,
      visual(ctx, t, u, al) {
        const alpha = 0.9, ts = Math.max(0, u - 1), ang = -0.5 * alpha * ts * ts, w = alpha * ts;
        const r = 210 * lerp(1, 1.45, easeInOut(ramp(t, c('radius'), c('radius') + 1.2)));
        drawWheel(ctx, WX, WY, r, ang, { alpha: al });
        const x = WX + r * Math.cos(ang), y = WY + r * Math.sin(ang), tx = Math.sin(ang), ty = -Math.cos(ang), v = w * r / 210;
        const vl = Math.min(26 * v, 170); // capped so it never leaves the frame
        arrow(ctx, x, y, x + tx * vl, y + ty * vl, { color: C.gold, alpha: al * clamp(v), lw: 5 });
        panel(ctx, 1080, 330, 700, 380, al);
        const R1 = r / 210;
        [['θ', `${(-ang).toFixed(1)} рад`, C.gold], ['ω', `${w.toFixed(2)} рад/с`, C.cyan], ['v = rω', `${(w * R1).toFixed(2)} м/с`, C.eq], ['r', `${R1.toFixed(2)} м`, C.white]].map(([a, b, c]) => [a, b.replace('.', ','), c]).forEach(([k, v2, col], i) => {
          text(ctx, k, 1130, 400 + i * 84, { size: 44, italic: true, color: col, align: 'left', alpha: al });
          text(ctx, v2, 1730, 400 + i * 84, { size: 40, font: MONO, weight: 700, color: col, align: 'right', alpha: al });
        });
        text(ctx, 'α = 0,9 рад/с² — постоянно', 1430, 770, { size: 34, italic: true, color: C.grey, alpha: al });
      } },
    { a: c('trap'), title: 'Ловушка',
      visual(ctx, t, u, al) {
        panel(ctx, 360, 330, 1200, 420, al, { stroke: C.pink, glow: 20 });
        text(ctx, '⚠', W / 2, 430, { size: 90, color: C.pink, alpha: al, glow: 20 });
        text(ctx, 'об/мин — не единица СИ', W / 2, 560, { size: 64, weight: 700, alpha: al * pop(t, c('trap') + 1) });
        text(ctx, 'сначала переведите в рад/с', W / 2, 660, { size: 46, italic: true, color: C.gold, alpha: al * pop(t, c('alwaysconvert')) });
      },
      lines: [{ at: c('alwaysconvert') + 1, eq: 'rpm', ex: 26, unit: 'рад/с', x: W / 2, y: 860 }] },
    { a: c('roll'), title: 'Качение без проскальзывания',
      visual(ctx, t, u, al) {
        const R = 150, G = 760, x0 = 260, turn = easeInOut(ramp(t, c('oneturn'), c('oneturn') + 3.5));
        const slow = Math.max(0, Math.min(u, c('oneturn') - c('roll')) * 0.15);
        const phi = 2 * Math.PI * turn + slow, x = x0 + R * phi, xs = x0 + R * slow;
        line(ctx, 120, G, 1800, G, C.white, al * 0.4, 3);
        if (turn > 0) line(ctx, xs, G, x, G, C.gold, al, 7, 16);
        drawWheel(ctx, x, G - R, R, phi - Math.PI / 2, { alpha: al });
        glowDot(ctx, x, G, 12, C.pink, al * pop(t, c('contact')));
        text(ctx, 'неподвижна', x, G + 50, { size: 32, italic: true, color: C.pink, alpha: al * pop(t, c('contact')) });
        arrow(ctx, x, G - R, x + 160, G - R, { color: C.cyan, alpha: al * pop(t, c('centerv')), lw: 6 });
        text(ctx, 'v = rω', x + 90, G - 2 * R - 40, { size: 40, italic: true, color: C.cyan, alpha: al * pop(t, c('centerv')) });
        if (turn >= 1) text(ctx, '2πr', (xs + x) / 2, G + 60, { size: 50, italic: true, color: C.gold, alpha: al * pop(t, c('oneturn') + 3.5), glow: 14 });
      },
      lines: [{ at: c('centerv'), eq: 'roll', ex: 26, x: 560, y: 300 }, { at: c('oneturn') + 3.6, eq: 'roll_d', ex: 26, x: 560, y: 400 }] },
    { a: c('exam'), title: 'Задача: жёсткий диск', ly: 280, dy: 135,
      visual(ctx, t, u, al) {
        const spinU = Math.min(u, 6), ang = -0.5 * 3 * spinU * spinU;
        disc(ctx, 430, 560, 260, '#18264a', al, C.cyan, 20);
        disc(ctx, 430, 560, 60, '#0b1838', al, C.cyan);
        for (let i = 0; i < 4; i++) arc(ctx, 430, 560, 100 + i * 40, ang + i, ang + i + 1.2, rgba(C.white, 0.5), al, 3, 0);
        text(ctx, '0 → 4500 об/мин', 430, 900, { size: 44, weight: 700, alpha: al });
        text(ctx, 'за 2,0 с, α постоянно', 430, 960, { size: 36, italic: true, color: C.grey, alpha: al });
      },
      lines: [{ at: c('hd1'), eq: 'hd1', ex: 24, unit: 'рад/с' }, { at: c('hd2'), eq: 'hd2', ex: 24, unit: 'рад/с²' },
        { at: c('hd3'), eq: 'hd3', ex: 24, unit: 'оборотов' }, { at: c('hd75'), text: 'Ответ: 75 оборотов', color: C.gold, weight: 700, size: 48, glow: 16, box: true }] },
  ],
}));
