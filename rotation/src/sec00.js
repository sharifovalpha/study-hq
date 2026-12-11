// Section 00 «Карта»: title → what the course covers → boards/derivations/exam problems →
// "rotation is linear motion with new names" → the translation table → the exam habit.
// Every element appears on a cue (the moment the word is spoken), see src/cueList.js.
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, easeInOut, ramp, rgba } from './util.js';
import { W, H, SERIF, MONO, text, measure, roundRect, arrow, glowDot, drawWheel, eq, eqWidth, env, pop } from './common.js';

const C = COLORS;

export function makeSection00(cue) {
  const c = (k) => cue[`00.${k}`];
  const P = {
    title: [c('start') - 0.6, c('course')],
    topics: [c('course'), c('board')],
    tools: [c('board'), c('idea')],
    idea: [c('idea'), c('table')],
    table: [c('table'), c('habit')],
    habit: [c('habit'), c('end')],
  };
  // wheel angle: spins up during the title, then turns steadily (integrated, so smooth)
  const spin = (t) => { const t0 = c('start'); const u = t - t0; return u < 2 ? 0.6 * u * u : 2.4 + 2.4 * (u - 2) * 0.5; };

  // ---------------------------------------------------------------- 1. title
  function title(ctx, t) {
    const a = env(t, ...P.title, 0.5); if (a <= 0) return;
    const k = easeOut(ramp(t, P.title[0], P.title[0] + 1.2));
    drawWheel(ctx, W / 2, 440, 230 * k, spin(t), { alpha: a });
    const ta = a * pop(t, c('title'));
    text(ctx, 'Вращение', W / 2, 770, { size: 132, weight: 700, alpha: ta, glow: 18 });
    text(ctx, 'с самого начала', W / 2, 880, { size: 60, italic: true, color: C.gold, alpha: a * pop(t, c('title') + 0.5), glow: 22 });
  }

  // ---------------------------------------------------------------- 2. what the course covers
  const TOPICS = [['omega', 'Угловая скорость', 'ω'], ['alpha', 'Угловое ускорение', 'α'], ['circle', 'Движение по окружности', ''],
    ['torque', 'Момент силы', 'τ'], ['inertia', 'Момент инерции', 'I'], ['energy', 'Энергия вращения', '½Iω²'], ['angmom', 'Момент импульса', 'L']];
  function topics(ctx, t) {
    const a = env(t, ...P.topics, 0.5); if (a <= 0) return;
    const slide = easeInOut(ramp(t, P.topics[0], P.topics[0] + 0.8));
    drawWheel(ctx, lerp(W / 2, 520, slide), lerp(440, 560, slide), lerp(230, 250, slide), spin(t), { alpha: a });
    text(ctx, 'В этом курсе', 1000, 205, { size: 34, font: MONO, weight: 700, color: C.cyan, align: 'left', alpha: a * pop(t, c('course')), spacing: 4 });
    let newest = -1;
    TOPICS.forEach(([k], i) => { if (t >= c(k)) newest = i; });
    TOPICS.forEach(([k, name, sym], i) => {
      const p = pop(t, c(k), 0.4); if (p <= 0) return;
      const y = 280 + i * 100, x = 1000 + 40 * (1 - p), hot = i === newest ? Math.exp(-(t - c(k)) / 1.2) : 0;
      roundRect(ctx, x, y - 38, 760, 76, 16, { fill: rgba('#0b1838', 0.85), stroke: hot > 0.05 ? C.gold : C.cyanDim, lw: 2.5, alpha: a * p, glow: 20 * hot });
      text(ctx, name, x + 32, y + 2, { size: 40, align: 'left', alpha: a * p });
      if (sym) text(ctx, sym, x + 728, y + 2, { size: 46, italic: true, color: C.eq, align: 'right', alpha: a * p, glow: 10 });
    });
  }

  // ---------------------------------------------------------------- 3. boards, derivations, exam problems
  function tools(ctx, t) {
    const a = env(t, ...P.tools, 0.5); if (a <= 0) return;
    text(ctx, 'Следите за доской', W / 2, 210, { size: 64, weight: 700, alpha: a * pop(t, c('board')) });
    const cards = [['play', 'Доска', 'наглядные демонстрации'], ['derive', 'Вывод формул', 'откуда берётся каждая'], ['exam', 'Экзаменационные задачи', 'с ответами']];
    cards.forEach(([k, name, sub], i) => {
      const p = easeOut(ramp(t, c(k) - 0.1, c(k) + 0.4)); if (p <= 0) return;
      const x = 180 + i * 540, y = 330 + 50 * (1 - p), w = 480, h = 520;
      roundRect(ctx, x, y, w, h, 24, { fill: rgba('#0b1838', 0.85), stroke: C.cyanDim, lw: 3, alpha: a * p });
      const cx = x + w / 2, cy = y + 210;
      if (i === 0) { // a mini board: the wheel with its marker and an ω arrow
        drawWheel(ctx, cx, cy, 120, spin(t) * 1.4, { alpha: a * p });
        ctx.save(); ctx.globalAlpha = a * p; ctx.strokeStyle = C.gold; ctx.lineWidth = 4; ctx.shadowColor = C.gold; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(cx, cy, 160, -2.4, -0.7); ctx.stroke(); ctx.restore();
        arrow(ctx, cx + 160 * Math.cos(-0.95), cy + 160 * Math.sin(-0.95), cx + 160 * Math.cos(-0.7), cy + 160 * Math.sin(-0.7), { color: C.gold, alpha: a * p, head: 22 });
        text(ctx, 'ω', cx + 150, cy - 160, { size: 48, italic: true, color: C.gold, alpha: a * p });
      } else if (i === 1) { // a derivation: the arc and s = rθ
        const ang = 0.4 + 0.9 * (0.5 + 0.5 * Math.sin(t * 1.2));
        ctx.save(); ctx.globalAlpha = a * p; ctx.lineWidth = 4;
        ctx.strokeStyle = C.white; ctx.beginPath(); ctx.moveTo(cx - 110, cy + 70); ctx.lineTo(cx + 90, cy + 70); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 110, cy + 70); ctx.lineTo(cx - 110 + 200 * Math.cos(-ang), cy + 70 + 200 * Math.sin(-ang)); ctx.stroke();
        ctx.strokeStyle = C.eq; ctx.shadowColor = C.eq; ctx.shadowBlur = 14; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(cx - 110, cy + 70, 200, -ang, 0); ctx.stroke(); ctx.restore();
        text(ctx, 'r', cx - 20, cy + 100, { size: 40, italic: true, alpha: a * p });
        text(ctx, 'θ', cx - 40, cy + 40, { size: 38, italic: true, color: C.gold, alpha: a * p });
        eq(ctx, 'arc', cx, cy + 135, 24, { alpha: a * p });
      } else { // exam problems: three ticked lines
        for (let j = 0; j < 3; j++) {
          const pj = ramp(t, c(k) + 0.3 + j * 0.35, c(k) + 0.6 + j * 0.35);
          roundRect(ctx, cx - 150, cy - 110 + j * 80, 44, 44, 8, { stroke: C.cyan, lw: 3, alpha: a * p });
          if (pj > 0) text(ctx, '✓', cx - 128, cy - 86 + j * 80, { size: 40, weight: 700, color: C.gold, alpha: a * pj, glow: 12 });
          roundRect(ctx, cx - 80, cy - 96 + j * 80, 220, 16, 8, { fill: rgba(C.white, 0.25), alpha: a * p });
        }
      }
      text(ctx, name, cx, y + 420, { size: i === 2 ? 34 : 42, weight: 700, alpha: a * p });
      text(ctx, sub, cx, y + 470, { size: 30, italic: true, color: C.grey, alpha: a * p });
    });
  }

  // ---------------------------------------------------------------- 4. the big idea: same motion, new names
  function idea(ctx, t) {
    const a = env(t, ...P.idea, 0.5); if (a <= 0) return;
    text(ctx, 'Самая важная идея', W / 2, 180, { size: 36, font: MONO, weight: 700, color: C.cyan, alpha: a * pop(t, c('idea')), spacing: 5 });
    const s1 = a * pop(t, c('newnames') - 1.4);
    const w1 = measure(ctx, 'Вращение = поступательное движение ', 58, 700), w2 = measure(ctx, 'с новыми названиями', 58, 700, true);
    const x0 = W / 2 - (w1 + w2) / 2;
    text(ctx, 'Вращение = поступательное движение ', x0, 265, { size: 58, weight: 700, align: 'left', alpha: s1 });
    text(ctx, 'с новыми названиями', x0 + w1, 265, { size: 58, weight: 700, italic: true, color: C.gold, align: 'left', alpha: a * pop(t, c('newnames')), glow: 18 });
    // left: a block sliding along a track; right: a wheel turning by the same amount
    const u = t - P.idea[0], x = 120 * Math.sin(u * 1.4);
    const L = 480, R = 1440, Y = 520;
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = rgba(C.white, 0.35); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(L - 300, Y + 70); ctx.lineTo(L + 300, Y + 70); ctx.stroke(); ctx.restore();
    roundRect(ctx, L - 70 + x, Y - 50, 140, 120, 12, { fill: rgba(C.cyan, 0.15), stroke: C.cyan, lw: 4, alpha: a, glow: 18 });
    arrow(ctx, L + x, Y - 90, L + x + 120 * Math.cos(u * 1.4) * 0.8, Y - 90, { color: C.gold, alpha: a * clamp(Math.abs(Math.cos(u * 1.4)) * 2) });
    drawWheel(ctx, R, Y + 10, 150, x / 150, { alpha: a });
    text(ctx, 'поступательное', L, Y + 140, { size: 34, italic: true, color: C.grey, alpha: a });
    text(ctx, 'вращательное', R, Y + 210, { size: 34, italic: true, color: C.grey, alpha: a });
    // the three renamings, one per spoken sentence
    const rows = [['n_dist', 'расстояние', 'lin0', 'угол', 'rot0'], ['n_mass', 'масса', 'lin3', 'момент инерции', 'rot3'], ['n_force', 'сила', 'lin4', 'момент силы', 'rot4']];
    rows.forEach(([k, ln, li, rn, ri], i) => {
      const p = pop(t, c(k), 0.45); if (p <= 0) return;
      const y = 820 + i * 78, glow = Math.exp(-Math.max(0, t - c('known')) / 0.8) * (t > c('known') ? 1 : 0);
      text(ctx, ln, 760, y, { size: 42, align: 'right', alpha: a * p });
      eq(ctx, li, 800, y, 25, { alpha: a * p, align: 'left' });
      arrow(ctx, 900, y, 1010, y, { color: C.gold, p: easeOut(ramp(t, c(k) + 0.2, c(k) + 0.6)), alpha: a, lw: 4, head: 16 });
      eq(ctx, ri, 1050, y, 25, { alpha: a * pop(t, c(k) + 0.5), align: 'left', glow: 16 + 30 * glow });
      text(ctx, rn, 1120, y, { size: 42, color: C.eq, align: 'left', alpha: a * pop(t, c(k) + 0.5), glow: 10 * glow });
    });
  }

  // ---------------------------------------------------------------- 5. the translation table
  const ROWS = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9'];
  function table(ctx, t) {
    const a = env(t, ...P.table, 0.5); if (a <= 0) return;
    const XL = 680, XR = 1240, Y0 = 200, DY = 80;
    text(ctx, 'Поступательное', XL, Y0 - 40, { size: 40, weight: 700, color: C.lin, alpha: a * pop(t, c('table')) });
    text(ctx, 'Вращательное', XR, Y0 - 40, { size: 40, weight: 700, color: C.eq, alpha: a * pop(t, c('table')) });
    ctx.save(); ctx.globalAlpha = a * pop(t, c('table')) * 0.3; ctx.fillStyle = C.white; ctx.fillRect(420, Y0 - 4, 1080, 2); ctx.restore();
    let cur = -1; ROWS.forEach((k, i) => { if (t >= c(k)) cur = i; });
    ROWS.forEach((k, i) => {
      const p = pop(t, c(k), 0.4); if (p <= 0) return;
      const y = Y0 + 50 + i * DY + (i >= 6 ? 12 : 0);
      const tRot = i === 5 ? c('r5b') : c(k) + 0.6;
      const hot = i === cur || (i === 5 && t > c('r5b') && t < c('same'));
      if (i === 5) roundRect(ctx, 440, y - 36, 1040, 72, 14, { fill: rgba(C.gold, 0.08 * pop(t, c('r5b'))), stroke: C.gold, lw: 2.5, alpha: a * pop(t, c('r5b')), glow: 22 });
      else if (hot) roundRect(ctx, 440, y - 34, 1040, 68, 14, { fill: rgba(C.cyan, 0.06), alpha: a * p });
      const ex = i === 5 ? 28 : 25;
      eq(ctx, `lin${i}`, XL, y, ex, { alpha: a * p });
      arrow(ctx, 900, y, 1010, y, { color: C.gold, p: easeOut(ramp(t, tRot - 0.4, tRot)), alpha: a, lw: 4, head: 16, glow: 8 });
      eq(ctx, `rot${i}`, XR, y, ex, { alpha: a * pop(t, tRot), glow: hot ? 26 : 12 });
    });
  }

  // ---------------------------------------------------------------- 6. the exam habit
  function habit(ctx, t) {
    const a = env(t, ...P.habit, 0.5); if (a <= 0) return;
    text(ctx, 'Экзаменационная привычка', W / 2, 190, { size: 60, weight: 700, alpha: a * pop(t, c('habit')), glow: 10 });
    const steps = [['unfamiliar', 'Задача на вращение', 'выглядит незнакомой?'], ['linear', 'Та же задача', 'для прямой линии'], ['solve', 'Решите её', 'и замените обозначения']];
    steps.forEach(([k, l1, l2], i) => {
      const p = pop(t, c(k), 0.45); if (p <= 0) return;
      const x = 140 + i * 580, y = 330, w = 480, h = 470, cx = x + w / 2, cy = y + 180;
      roundRect(ctx, x, y + 30 * (1 - p), w, h, 24, { fill: rgba('#0b1838', 0.85), stroke: i === 2 ? C.gold : C.cyanDim, lw: 3, alpha: a * p, glow: i === 2 ? 16 : 0 });
      if (i < 2) arrow(ctx, x + w + 18, y + h / 2, x + w + 82, y + h / 2, { color: C.gold, alpha: a, p: easeOut(ramp(t, c(steps[i + 1][0]) - 0.3, c(steps[i + 1][0]))) });
      if (i === 0) {
        drawWheel(ctx, cx, cy, 110, spin(t), { alpha: a * p });
        text(ctx, '?', cx + 130, cy - 100, { size: 90, weight: 700, color: C.gold, alpha: a * p, glow: 20 });
      } else if (i === 1) {
        const bx = 70 * Math.sin((t - c(k)) * 1.6);
        ctx.save(); ctx.globalAlpha = a * p; ctx.strokeStyle = rgba(C.white, 0.35); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 170, cy + 60); ctx.lineTo(cx + 170, cy + 60); ctx.stroke(); ctx.restore();
        roundRect(ctx, cx - 55 + bx, cy - 40, 110, 100, 10, { fill: rgba(C.cyan, 0.15), stroke: C.cyan, lw: 4, alpha: a * p, glow: 14 });
        eq(ctx, 'lin5', cx, cy - 110, 22, { alpha: a * p });
      } else {
        // swap the symbols: F = ma flips into τ = Iα
        const s = easeInOut(ramp(t, c('swap') - 0.2, c('swap') + 0.6));
        const flip = Math.abs(Math.cos(s * Math.PI));
        ctx.save(); ctx.translate(cx, cy - 20); ctx.scale(1, Math.max(0.02, flip)); ctx.translate(-cx, -(cy - 20));
        eq(ctx, s < 0.5 ? 'lin5' : 'rot5', cx, cy - 20, 30, { alpha: a * p, glow: s >= 0.5 ? 26 : 12 });
        ctx.restore();
      }
      text(ctx, l1, cx, y + 360, { size: 40, weight: 700, alpha: a * p });
      text(ctx, l2, cx, y + 410, { size: 32, italic: true, color: C.grey, alpha: a * p });
    });
  }

  const range = [P.title[0], c('end') - 0.25];
  return {
    range,
    progress: (t) => clamp((t - range[0]) / (range[1] - range[0])),
    draw(ctx, t) { title(ctx, t); topics(ctx, t); tools(ctx, t); idea(ctx, t); table(ctx, t); habit(ctx, t); },
    phases: P,
  };
}
