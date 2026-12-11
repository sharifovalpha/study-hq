// 05 · Энергия вращения и качение
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, MONO, text, arrow, glowDot, drawWheel, pop } from './common.js';
import { makeSection, panel, line, arc, arcHead, disc, dashed } from './engine.js';
const C = COLORS;

/** an incline from (x0, y0) top-left down to (x1, y1) */
function slope(ctx, x0, y0, x1, y1, al) {
  ctx.save(); ctx.globalAlpha = clamp(al); ctx.fillStyle = rgba(C.cyan, 0.08); ctx.strokeStyle = C.cyanDim; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x0, y1); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  line(ctx, x0, y0, x1, y1, C.cyan, al, 4, 10);
}

/** a rolling body of shape k at distance s (px) down the slope; radius R; turned by s/R */
function roller(ctx, kind, x0, y0, ang, s, R, al, color) {
  const nx = Math.sin(ang), ny = -Math.cos(ang); // outward normal of the slope surface (pointing up-right)
  const x = x0 + s * Math.cos(ang) + nx * R, y = y0 + s * Math.sin(ang) + ny * R, phi = s / R;
  if (kind === 'block') {
    ctx.save(); ctx.globalAlpha = clamp(al); ctx.translate(x0 + s * Math.cos(ang), y0 + s * Math.sin(ang)); ctx.rotate(ang);
    ctx.fillStyle = rgba(color, 0.35); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.fillRect(-R, -2 * R, 2 * R, 2 * R); ctx.strokeRect(-R, -2 * R, 2 * R, 2 * R); ctx.restore();
  } else if (kind === 'hoop') {
    arc(ctx, x, y, R - 3, 0, 6.2832, color, al, 7, 14); glowDot(ctx, x + (R - 3) * Math.cos(phi), y + (R - 3) * Math.sin(phi), 5, C.white, al);
  } else if (kind === 'disc') {
    drawWheel(ctx, x, y, R, phi, { alpha: al, color, marker: false, spokes: 4 });
  } else {
    ctx.save(); ctx.globalAlpha = clamp(al); const g = ctx.createRadialGradient(x - R / 3, y - R / 3, 2, x, y, R);
    g.addColorStop(0, '#fff'); g.addColorStop(0.5, color); g.addColorStop(1, rgba(color, 0.3)); ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.restore();
    glowDot(ctx, x + R * 0.6 * Math.cos(phi), y + R * 0.6 * Math.sin(phi), 4, C.white, al);
  }
}

export const make05 = (cue) => makeSection('05', cue, (c) => ({
  card: [c('start'), c('stores')], cardTitle: 'Энергия вращения и качение', end: cue['06.start'],
  scenes: [
    { a: c('stores'), title: 'Энергия вращения', dy: 118,
      visual(ctx, t, u, al) {
        // a flywheel spun up from rest by a constant torque, staying in place
        const s = Math.max(0, t - c('spin')), w = Math.min(s, 6) * 0.6, ang = -(s < 6 ? 0.3 * s * s : 10.8 + 3.6 * (s - 6)) - 0.4 * Math.min(u, t - c('stores'));
        drawWheel(ctx, 480, 560, 260, ang, { alpha: al, spokes: 8 });
        text(ctx, 'никуда не движется — но хранит энергию', 480, 900, { size: 32, italic: true, color: C.grey, alpha: al * pop(t, c('stores') + 1) });
        if (t > c('spin')) { arc(ctx, 480, 560, 310, -2.4, -0.8, C.eq, al * pop(t, c('spin') + 1), 6, 16); arcHead(ctx, 480, 560, 310, -2.4, -1, C.eq, al * pop(t, c('spin') + 1)); }
        if (t > c('spin')) text(ctx, 'τ', 480 + 360 * Math.cos(-1.6), 560 + 360 * Math.sin(-1.6), { size: 48, italic: true, color: C.eq, alpha: al * pop(t, c('spin') + 1) });
      },
      lines: [{ at: c('e1'), eq: 'e1', ex: 28 }, { at: c('e2'), eq: 'e2', ex: 26 }, { at: c('e3'), eq: 'e3', ex: 28 },
        { at: c('ke'), text: 'работа → кинетическая энергия вращения', color: C.gold, weight: 700, size: 36 },
        { at: c('ke') + 1, eq: 'c_en', ex: 36, box: true, silent: true }] },
    { a: c('e4'), title: 'Катящееся тело: два вида энергии',
      visual(ctx, t, u, al) {
        const R = 110, G = 760, x = 200 + ((u * 120) % 900), phi = (u * 120) / R;
        line(ctx, 100, G, 1000, G, C.white, al * 0.4, 3);
        drawWheel(ctx, x, G - R, R, phi, { alpha: al });
        arrow(ctx, x, G - R, x + 150, G - R, { color: C.lin, alpha: al, lw: 5 });
        arc(ctx, x, G - R, R + 30, -2.6, -1.4, C.eq, al, 5, 10); arcHead(ctx, x, G - R, R + 30, -1.4, 1, C.eq, al);
        text(ctx, '½mv²', 300, 380, { size: 50, italic: true, color: C.lin, alpha: al * pop(t, c('e4') + 2) });
        text(ctx, 'вперёд', 300, 440, { size: 32, color: C.grey, alpha: al * pop(t, c('e4') + 2) });
        text(ctx, '½Iω²', 700, 380, { size: 50, italic: true, color: C.eq, alpha: al * pop(t, c('e4') + 4) });
        text(ctx, 'вращение', 700, 440, { size: 32, color: C.grey, alpha: al * pop(t, c('e4') + 4) });
      },
      lines: [{ at: c('e4') + 1, eq: 'e4', ex: 28 }, { at: c('e5'), eq: 'e5', ex: 26 },
        { at: c('e5') + 1.5, text: 'потенциальная + поступательная + вращательная', size: 32, color: C.grey, italic: true }] },
    { a: c('ball'), title: 'Шар с горки', ly: 250, dy: 96,
      visual(ctx, t, u, al) {
        const x0 = 120, y0 = 330, x1 = 920, y1 = 830, ang = Math.atan2(y1 - y0, x1 - x0), Ls = Math.hypot(x1 - x0, y1 - y0);
        slope(ctx, x0, y0, x1, y1, al);
        const s = Math.min(Ls - 60, 30 * ((u * 0.9) % 6) ** 2);
        roller(ctx, 'ball', x0, y0, ang, s, 40, al, C.gold);
        text(ctx, 'h', x0 - 40, (y0 + y1) / 2, { size: 44, italic: true, color: C.white, alpha: al });
      },
      lines: [{ at: c('noslip'), text: 'v = Rω;  трение покоя не совершает работы', size: 32, x: 1060, y: 260, align: 'left' },
        { at: c('e6'), eq: 'e6', ex: 24, x: 1060, y: 360, align: 'left' }, { at: c('e7'), eq: 'e7', ex: 24, x: 1060, y: 470, align: 'left' },
        { at: c('e8') + 1, eq: 'e8', ex: 26, box: true, x: 1060, y: 625, align: 'left' },
        { at: c('shape'), text: 'важна только форма (k)', color: C.gold, weight: 700, x: 1060, y: 750, align: 'left' },
        { at: c('ks'), text: 'сплошной шар 2/5 · диск 1/2 · кольцо 1 · брусок 0', size: 34, x: 1060, y: 840, align: 'left' }] },
    { a: c('race'), title: 'Гонка с горки', board: true,
      visual(ctx, t, u, al) {
        const x0 = 100, y0 = 300, x1 = 1000, y1 = 820, ang = Math.atan2(y1 - y0, x1 - x0), Ls = Math.hypot(x1 - x0, y1 - y0) - 70;
        slope(ctx, x0, y0, x1, y1, al);
        line(ctx, x1, y1, 1360, y1, C.cyan, al, 4, 10);
        const list = [['block', 0, C.white, 'брусок'], ['ball', 0.4, C.gold, 'сплошной шар'], ['disc', 0.5, C.cyan, 'диск'], ['hoop', 1, C.pink, 'кольцо']];
        const T = Math.max(0, t - c('race') - 1.5);
        list.forEach(([k, kk, col, lab], i) => {
          const s = Math.min(Ls, (260 / (1 + kk)) * T * T), off = (i - 1.5) * 4;
          // once at the bottom, each one rolls off onto the flat and parks in finishing order (1st furthest)
          if (s < Ls) roller(ctx, k, x0 + off, y0, ang, s, 32, al, col);
          else roller(ctx, k, x1 + 50 + (3 - i) * 85, y1, 0, 0, 32, al, col);
          // finishing order labels
          text(ctx, lab, 1200, 320 + i * 80, { size: 40, weight: 700, color: col, align: 'left', alpha: al });
          text(ctx, `k = ${['0', '2/5', '1/2', '1'][i]}`, 1580, 320 + i * 80, { size: 36, font: MONO, color: C.grey, align: 'left', alpha: al });
          if (s >= Ls) text(ctx, `${i + 1}`, 1150, 320 + i * 80, { size: 44, font: MONO, weight: 700, color: col, alpha: al, glow: 14 });
        });
      },
      lines: [{ at: c('hoop'), text: 'вся масса кольца — на ободе', x: 1430, y: 670, weight: 700 },
        { at: c('hoop') + 2, text: '→ больше энергии во вращение', x: 1430, y: 730, color: C.pink, silent: true }] },
    { a: c('limit'), title: 'Предельный случай', layout: 'full',
      visual(ctx, t, u, al) {
        const fall = Math.min(1, 0.5 * Math.max(0, t - c('free') - 0.5) ** 2 * 0.6);
        glowDot(ctx, W / 2, 620 + fall * 300, 16, C.gold, al * pop(t, c('free')));
        dashed(ctx, W / 2 - 80, 620, W / 2 + 80, 620, rgba(C.white, 0.5), al * pop(t, c('free')), 2);
        dashed(ctx, W / 2 - 80, 920, W / 2 + 80, 920, rgba(C.white, 0.5), al * pop(t, c('free')), 2);
      },
      lines: [{ at: c('e9'), eq: 'e9', ex: 40, x: W / 2, y: 380 },
        { at: c('free'), text: 'свободное падение с той же высоты', x: W / 2, y: 520, color: C.gold, weight: 700, size: 48 }] },
    { a: c('task'), title: 'Задача: шар на склоне 30°', ly: 270, dy: 135,
      visual(ctx, t, u, al) {
        const x0 = 120, y1 = 820, L = 820, ang = Math.PI / 6, x1 = x0 + L * Math.cos(ang), y0 = y1 - L * Math.sin(ang);
        slope(ctx, x0, y0, x1, y1, al);
        arc(ctx, x1, y1, 120, Math.PI, Math.PI + ang, C.gold, al, 3, 6);
        text(ctx, '30°', x1 - 170, y1 - 30, { size: 36, color: C.gold, alpha: al });
        text(ctx, '3 м', (x0 + x1) / 2 + 30, (y0 + y1) / 2 - 60, { size: 40, italic: true, alpha: al });
        dashed(ctx, x0 - 30, y0, x0 - 30, y1, C.cyan, al * pop(t, c('e10')), 3);
        text(ctx, 'h', x0 - 70, (y0 + y1) / 2, { size: 44, italic: true, color: C.cyan, alpha: al * pop(t, c('e10')) });
        const s = Math.min(L - 50, 40 * Math.max(0, t - c('e11') + 2) ** 2);
        roller(ctx, 'ball', x0, y0, ang, s, 36, al, C.gold);
      },
      lines: [{ at: c('e10'), eq: 'e10', ex: 26, unit: 'м' }, { at: c('e11'), eq: 'e11', ex: 24, unit: 'м/с' },
        { at: c('e11') + 3.5, eq: 'e12', ex: 21, unit: 'м/с', label: 'скольжение:' },
        { at: c('e13'), eq: 'e13', ex: 26 }, { at: c('e13') + 0.8, text: 'энергии ушло во вращение', color: C.gold, weight: 700, silent: true }] },
  ],
}));
