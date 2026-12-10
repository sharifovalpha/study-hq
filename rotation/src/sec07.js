// 07 · Чек-лист: 5 шагов для любой задачи
import { COLORS } from './config.js';
import { clamp, lerp, easeOut, ramp, rgba } from './util.js';
import { W, MONO, text, roundRect, pop } from './common.js';
import { makeSection, panel } from './engine.js';
const C = COLORS;
const STEPS = [['s1', 'Ось и силы'], ['s2', 'Принцип'], ['s3', 'Единицы'], ['s4', 'Предельный случай'], ['s5', 'Смысл ответа']];

export const make07 = (cue) => makeSection('07', cue, (c) => {
  const at = STEPS.map(([k]) => c(k));
  const step = (t) => { let k = -1; at.forEach((a, i) => { if (t >= a) k = i; }); return k; };
  const until = (i) => (at[i + 1] ?? c('doit')) - 0.2;
  const R = 1150; // x of the detail column
  return {
    card: [c('start'), c('steps')], cardTitle: 'Чек-лист', end: 1001.95,
    scenes: [
      { a: c('steps'), title: '5 шагов для любой задачи',
        visual(ctx, t, u, al) {
          const cur = step(t);
          STEPS.forEach(([k, lab], i) => {
            const y = 290 + i * 130, p = pop(t, c('steps') + 0.6 + i * 0.25), on = i === cur, done = i < cur;
            roundRect(ctx, 120, y - 50, 640, 100, 18, { fill: rgba(on ? C.gold : C.cyan, on ? 0.12 : 0.05), stroke: on ? C.gold : C.cyanDim, lw: on ? 3 : 2, alpha: al * p, glow: on ? 18 : 0 });
            text(ctx, String(i + 1), 180, y, { size: 52, font: MONO, weight: 700, color: on ? C.gold : done ? C.cyan : C.grey, alpha: al * p });
            text(ctx, lab, 240, y, { size: 42, weight: on ? 700 : 400, align: 'left', color: on ? C.white : done ? C.lin : C.grey, alpha: al * p });
            if (done) text(ctx, '✓', 720, y, { size: 44, color: C.cyan, alpha: al * p });
          });
          if (cur >= 0) panel(ctx, 860, 230, 960, 680, al * pop(t, at[0]));
        },
        lines: [
          { at: c('s1') + 0.8, text: 'назовите ось', x: R + 190, y: 360, size: 48, weight: 700, until: until(0) },
          { at: c('s1') + 2, text: 'нарисуйте силы и их линии действия', x: R + 190, y: 450, color: C.gold, until: until(0), silent: true },
          { at: c('c_eq'), eq: 'c_eq', ex: 26, x: 940, y: 330, align: 'left', label: '', until: until(1) },
          { at: c('c_eq') + 0.3, text: 'равновесие', x: 1420, y: 330, align: 'left', color: C.grey, italic: true, until: until(1), silent: true },
          { at: c('c_dyn'), eq: 'c_dyn', ex: 26, x: 940, y: 460, align: 'left', until: until(1) },
          { at: c('c_dyn') + 0.3, text: 'раскрутка', x: 1420, y: 460, align: 'left', color: C.grey, italic: true, until: until(1), silent: true },
          { at: c('c_en'), eq: 'c_en', ex: 26, x: 940, y: 590, align: 'left', until: until(1) },
          { at: c('c_en') + 0.3, text: 'высоты и скорости', x: 1420, y: 590, align: 'left', color: C.grey, italic: true, until: until(1), silent: true },
          { at: c('c_L'), eq: 'c_L', ex: 26, x: 940, y: 720, align: 'left', until: until(1) },
          { at: c('c_L') + 0.3, text: 'тело меняет форму', x: 1420, y: 720, align: 'left', color: C.grey, italic: true, until: until(1), silent: true },
          { at: c('s3') + 1.5, text: 'об/мин → рад/с', x: R + 190, y: 420, size: 52, weight: 700, color: C.gold, until: until(2) },
          { at: c('cm'), text: 'см → м', x: R + 190, y: 560, size: 52, weight: 700, color: C.gold, until: until(2) },
          { at: c('z1'), text: 'θ = 0  →  τ = 0', x: R + 190, y: 380, size: 46, until: until(3) },
          { at: c('z2'), text: 'k = 0  →  свободное падение', x: R + 190, y: 520, size: 46, until: until(3) },
          { at: c('z3'), text: 'r = 0  →  I = 0', x: R + 190, y: 660, size: 46, until: until(3) },
          { at: c('m1'), text: 'масса сократилась', x: R + 190, y: 360, size: 42, color: C.gold, until: until(4) },
          { at: c('m2'), text: 'бо́льшая часть энергии — во вращение', x: R + 190, y: 500, size: 38, color: C.gold, until: until(4) },
          { at: c('m3'), text: 'орбитальный L Земли ≈ 4 млн × собственного', x: R + 190, y: 640, size: 34, color: C.gold, until: until(4) },
        ] },
      { a: c('doit'), title: '', layout: 'full',
        visual(ctx, t, u, al) {
          text(ctx, 'Сделайте эти 5 шагов —', W / 2, 400, { size: 60, alpha: al * pop(t, c('doit') + 0.3) });
          text(ctx, 'и вы занимаетесь физикой', W / 2, 500, { size: 72, weight: 700, color: C.gold, glow: 20, alpha: al * pop(t, c('doit') + 2) });
          text(ctx, 'Удачи на экзамене!', W / 2, 700, { size: 64, weight: 700, color: C.cyan, glow: 24, alpha: al * pop(t, c('luck')) });
        } },
    ],
    sounds: [[c('luck'), 'swell']],
  };
});
