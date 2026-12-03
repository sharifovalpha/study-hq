// The 11 scenes. Each draws its visual for local time u (seconds since its cut) and
// its sub-line. All numbers come from data/nn.json (computed by scripts/compute.py)
// or are recomputed here from those same weights and data.
import data from '../data/nn.json';
import { COLORS, BEATS, HIT, HIT2, SCENE } from './config.js';
import { clamp, lerp, smooth, easeOut, easeInOut, easeOutBack, ramp, hash, sigmoid, rgba, fmt, commas } from './util.js';
import { W, VIS, SERIF, MONO, beatPulse, drawSub, text, glowDot, drawField, drawContour } from './common.js';

const C = COLORS;
const NEG = '#e0785a';

function circle(ctx, x, y, r, { fill = '#0b1838', stroke = C.cyan, lw = 5, glow = 0, a = 1 } = {}) {
  ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  if (glow) { ctx.shadowColor = stroke; ctx.shadowBlur = glow; }
  ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); ctx.restore();
}
function seg(ctx, ax, ay, bx, by, p, { color = C.cyanDim, lw = 5, a = 1, glow = 0 } = {}) {
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, bx, p), lerp(ay, by, p)); ctx.stroke(); ctx.restore();
}
const along = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)];

// ============================================================ 1. one neuron
function sNeuron(ctx, u, t) {
  const { w, b } = data.neuron, A = data.neuron.points.A;
  const i1 = [230, 625], i2 = [230, 945], N = [690, 785], O = [945, 785];
  const e = easeOut(ramp(u, 0.15, 0.55));
  seg(ctx, ...i1, ...N, e, { lw: 6 }); seg(ctx, ...i2, ...N, e, { lw: 6 });
  // signals travel in along the weights
  const p = ramp(u, 0.6, 1.25);
  if (p > 0 && p < 1) for (const s of [i1, i2]) glowDot(ctx, ...along(s, N, easeInOut(p)), 11, C.gold);
  for (const [s, v, lab, d] of [[i1, A.x[0], 'hours studied', 0], [i2, A.x[1], 'hours slept', 0.08]]) {
    const k = easeOutBack(ramp(u, d, d + 0.35));
    if (k <= 0) continue;
    circle(ctx, s[0], s[1], 64 * k, { glow: 18 });
    text(ctx, String(v), s[0], s[1] + 3, { font: `500 ${Math.round(56 * k)}px ${SERIF}` });
    text(ctx, lab, s[0] - 40, s[1] - 98, { font: `italic 400 38px ${SERIF}`, color: C.grey, alpha: k, align: 'left' });
  }
  // the three numbers: w1, w2, b (pulse on the beat)
  const bp = 1 + 0.12 * beatPulse(t);
  const la = ramp(u, 0.35, 0.6);
  text(ctx, `w₁ = ${w[0]}`, 470, 640, { font: `700 ${Math.round(34 * bp)}px ${MONO}`, color: C.gold, alpha: la, glow: 14 });
  text(ctx, `w₂ = ${w[1]}`, 470, 935, { font: `700 ${Math.round(34 * bp)}px ${MONO}`, color: C.gold, alpha: la, glow: 14 });
  const kn = easeOutBack(ramp(u, 0.15, 0.55));
  const fire = ramp(u, 1.2, 1.5);
  circle(ctx, N[0], N[1], 104 * kn, { fill: fire > 0 ? rgba(C.gold, 0.12 + 0.18 * fire) : '#0b1838', stroke: fire > 0 ? C.gold : C.cyan, glow: 20 + 30 * fire * beatPulse(t, 0.3), lw: 6 });
  if (fire <= 0) text(ctx, 'Σ', N[0], N[1] + 4, { font: `500 ${Math.round(78 * kn)}px ${SERIF}`, alpha: kn });
  else {
    text(ctx, 'z', N[0], N[1] - 40, { font: `italic 400 40px ${SERIF}`, color: C.grey, alpha: fire });
    text(ctx, fmt(A.z, 1), N[0], N[1] + 18, { font: `500 64px ${SERIF}`, color: C.white, alpha: fire });
  }
  text(ctx, `b = ${fmt(b, 0)}`, N[0], N[1] + 158, { font: `700 ${Math.round(34 * bp)}px ${MONO}`, color: C.gold, alpha: ramp(u, 0.45, 0.7), glow: 14 });
  // output σ(z)
  const o = easeOut(ramp(u, 1.55, 1.9));
  seg(ctx, N[0] + 104, N[1], O[0] - 30, O[1], o, { color: C.cyan, lw: 6, glow: 12 });
  if (o > 0) {
    ctx.save(); ctx.globalAlpha = o; ctx.fillStyle = C.cyan; ctx.beginPath();
    ctx.moveTo(O[0] - 10, O[1]); ctx.lineTo(O[0] - 36, O[1] - 16); ctx.lineTo(O[0] - 36, O[1] + 16); ctx.fill(); ctx.restore();
  }
  text(ctx, 'pass?', O[0] - 40, O[1] - 70, { font: `italic 400 40px ${SERIF}`, color: C.grey, alpha: ramp(u, 1.9, 2.2) });
  text(ctx, `${Math.round(A.a * 100)}%`, O[0] - 40, O[1] + 68, { font: `600 58px ${SERIF}`, color: C.gold, alpha: ramp(u, 1.9, 2.2), glow: 18 });
  const s = `z = 1·4 + 0.5·7 − 6 = ${fmt(A.z, 1)}`;
  drawSub(ctx, [[s.slice(0, Math.round(s.length * ramp(u, 0.5, 1.5))), C.grey]], 1);
}

// ============================================================ 2. it draws a line
function sLine(ctx, u, t) {
  const { w, b, points } = data.neuron;
  const X0 = 190, X1 = 930, Y0 = 470, Y1 = 1090;
  const px = (x) => lerp(X0, X1, x / 10), py = (y) => lerp(Y1, Y0, y / 10);
  const rev = easeInOut(ramp(u, 0.1, 0.8));
  const n = 37, m = 31, cw = (X1 - X0) / n, ch = (Y1 - Y0) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const x1 = (i + 0.5) / n * 10, x2 = (m - j - 0.5) / m * 10;
    if ((i + 0.5) / n > rev) continue;
    const s = sigmoid(w[0] * x1 + w[1] * x2 + b);
    ctx.fillStyle = `rgba(79,216,255,${0.03 + 0.36 * s})`;
    ctx.fillRect(X0 + i * cw, Y0 + j * ch, cw + 0.5, ch + 0.5);
  }
  ctx.strokeStyle = rgba(C.white, 0.25); ctx.lineWidth = 2; ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
  for (const v of [0, 5, 10]) {
    if (v === 0) text(ctx, String(v), px(v), Y1 + 28, { font: `500 24px ${MONO}`, color: C.grey });
    text(ctx, String(v), X0 - 26, py(v), { font: `500 24px ${MONO}`, color: C.grey });
  }
  text(ctx, 'hours studied →', px(7.5), Y1 + 30, { font: `italic 400 34px ${SERIF}`, color: C.grey });
  ctx.save(); ctx.translate(X0 + 34, Y0 + 14); ctx.rotate(-Math.PI / 2);
  text(ctx, 'hours slept →', 0, 0, { font: `italic 400 36px ${SERIF}`, color: C.grey, align: 'right' }); ctx.restore();
  // decision line: z = 0  ⇔  x₂ = (−b − w₁x₁)/w₂
  const xa = (-b - w[1] * 10) / w[0], xb = -b / w[0];
  const lp = easeInOut(ramp(u, 0.45, 1.05));
  seg(ctx, px(xa), py(10), px(xb), py(0), lp, { color: C.gold, lw: 7, glow: 22 });
  text(ctx, 'z = 0', px(xb) + 18, py(0) - 40, { font: `700 30px ${MONO}`, color: C.gold, align: 'left', alpha: ramp(u, 1.0, 1.2) });
  text(ctx, 'PASS', px(8.3), py(8.9), { font: `700 40px ${MONO}`, color: C.cyan, alpha: ramp(u, 0.8, 1.1), glow: 12 });
  text(ctx, 'FAIL', px(1.6), py(1.2), { font: `700 40px ${MONO}`, color: C.classB, alpha: ramp(u, 0.8, 1.1), glow: 12 });
  ['A', 'B', 'C'].forEach((k, i) => {
    const P = points[k], d = 1.2 + i * 0.3, kk = easeOutBack(ramp(u, d, d + 0.3));
    if (kk <= 0) return;
    const col = P.a > 0.55 ? C.cyan : P.a < 0.45 ? C.classB : C.white;
    circle(ctx, px(P.x[0]), py(P.x[1]), 13 * kk, { fill: col, stroke: '#06091a', lw: 4 });
    text(ctx, `${Math.round(P.a * 100)}%`, px(P.x[0]) + 26, py(P.x[1]) - 4, { font: `700 30px ${MONO}`, color: col, align: 'left', alpha: kk, glow: 10 });
  });
  drawSub(ctx, [['on the line: exactly ', C.grey], ['50%', C.gold], [' chance', C.grey]], ramp(u, 1.9, 2.2));
}

// ============================================================ 3. layers (the real trained 2-16-16-1 net)
function forward(x) {
  const acts = [x];
  data.spiral.W.forEach((Wl, l) => {
    const prev = acts[acts.length - 1];
    acts.push(Wl.map((row, i) => sigmoid(row.reduce((s, wij, j) => s + wij * prev[j], data.spiral.B[l][i]))));
  });
  return acts;
}
function netLayout(cx, cy, sx, sy) {
  const xs = [-370, -110, 150, 380];
  return data.spiral.sizes.map((n, l) => Array.from({ length: n }, (_, i) => [cx + xs[l] * sx, cy + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 600 * sy * (n === 2 ? 0.35 : 1))]));
}
export function drawNet(ctx, u, t, { cx = 540, cy = 780, sx = 1, sy = 1, alpha = 1, intro = true } = {}) {
  const L = netLayout(cx, cy, sx, sy);
  const x = [0.62 * Math.cos(1.7 * t), 0.62 * Math.sin(1.7 * t)];
  const acts = forward(x);
  const period = BEATS[1] - BEATS[0];
  const wave = ((u - 0.9) % period + period) % period / 0.65; // a pulse left→right on every beat
  const waveX = lerp(L[0][0][0], L[3][0][0], wave);
  ctx.save(); ctx.globalAlpha = alpha;
  data.spiral.W.forEach((Wl, l) => {
    const r = intro ? easeOut(ramp(u, 0.15 + 0.3 * l, 0.5 + 0.3 * l)) : 1;
    if (r <= 0) return;
    Wl.forEach((row, i) => row.forEach((wij, j) => {
      const a = L[l][j], b = L[l + 1][i];
      const mid = (a[0] + b[0]) / 2, near = u > 0.9 && wave < 1 ? Math.exp(-(((mid - waveX) / 70) ** 2)) : 0;
      seg(ctx, a[0], a[1], b[0], b[1], r, { color: wij > 0 ? C.cyan : NEG, lw: 1.6 + 1.6 * near, a: (0.1 + 0.4 * Math.min(1, Math.abs(wij) / 4)) * (1 + 1.6 * near) });
    }));
  });
  L.forEach((layer, l) => layer.forEach(([nx, ny], i) => {
    const k = intro ? easeOutBack(ramp(u, 0.05 + 0.3 * l + i * 0.012, 0.35 + 0.3 * l + i * 0.012)) : 1;
    if (k <= 0) return;
    const v = l === 0 ? (acts[0][i] + 1) / 2 : acts[l][i];
    const R = (l === 0 || l === 3 ? 22 : 15) * k * Math.min(sx, 1.2);
    circle(ctx, nx, ny, R, { fill: rgba(C.gold, 0.08 + 0.85 * v), stroke: l === 3 ? C.gold : C.cyan, lw: 3, glow: 8 * v });
  }));
  ctx.restore();
  return { L, acts };
}
function sLayers(ctx, u, t) {
  const { L } = drawNet(ctx, u, t);
  ['2', '16', '16', '1'].forEach((s, l) => text(ctx, s, L[l][0][0], 1128, { font: `700 28px ${MONO}`, color: C.grey, alpha: ramp(u, 0.3 * l + 0.2, 0.3 * l + 0.5) }));
  drawSub(ctx, [['2 → 16 → 16 → 1  ·  ', C.grey], [`${data.spiral.params} numbers to learn`, C.gold]], ramp(u, 1.3, 1.6));
}

// ============================================================ 4. the line can bend
const SP = data.spiral, FG = SP.grid, RNG = SP.range;
const snapField = (s) => s.field.flat();
const FINAL = snapField(SP.snaps[SP.snaps.length - 1]);
function spiralPlot(ctx, f, u, { S = 640, cx = 540, cy = 785, pts = 1, field = 1, contour = 1, wipe = 1 } = {}) {
  const x0 = cx - S / 2, y0 = cy - S / 2;
  ctx.save();
  if (wipe < 1) { ctx.beginPath(); ctx.arc(cx, cy, wipe * S * 0.75, 0, 7); ctx.clip(); }
  if (field > 0) drawField(ctx, f, FG, x0, y0, S, field);
  if (contour > 0) drawContour(ctx, f, FG, x0, y0, S, C.gold, 5, contour);
  ctx.restore();
  ctx.strokeStyle = rgba(C.white, 0.22); ctx.lineWidth = 2; ctx.strokeRect(x0, y0, S, S);
  SP.points.forEach(([x, y], i) => {
    const k = easeOutBack(ramp(pts, hash(i, 7) * 0.6, hash(i, 7) * 0.6 + 0.4));
    if (k <= 0) return;
    const X = x0 + (x + RNG) / (2 * RNG) * S, Y = y0 + (RNG - y) / (2 * RNG) * S;
    circle(ctx, X, Y, 6.5 * k, { fill: SP.labels[i] ? C.classA : C.classB, stroke: '#050816', lw: 2.5 });
  });
}
function sBend(ctx, u) {
  spiralPlot(ctx, FINAL, u, { pts: u / 0.7, field: 1, contour: ramp(u, 1.0, 1.4), wipe: easeInOut(ramp(u, 0.55, 1.4)) });
  const last = SP.snaps[SP.snaps.length - 1];
  drawSub(ctx, [[`${SP.points.length} points  ·  accuracy `, C.grey], [`${Math.round(last.acc * 100)}%`, C.gold]], ramp(u, 1.4, 1.7));
}

// ============================================================ 5. how wrong is it
const FIT = data.fit;
const lossAt = (w1, w2) => FIT.x.reduce((s, x, i) => s + (FIT.y[i] - w1 * x - w2) ** 2, 0) / FIT.x.length;
function pathAt(path, k) {
  const i = Math.min(path.length - 2, Math.floor(k)), s = clamp(k - i);
  return [lerp(path[i][0], path[i + 1][0], s), lerp(path[i][1], path[i + 1][1], s)];
}
function sWrong(ctx, u) {
  const X0 = 150, X1 = 950, Y0 = 470, Y1 = 1090, xd = [-1.3, 1.7], yd = [-0.9, 1.9];
  const px = (x) => lerp(X0, X1, (x - xd[0]) / (xd[1] - xd[0])), py = (y) => lerp(Y1, Y0, (y - yd[0]) / (yd[1] - yd[0]));
  const sy = (Y1 - Y0) / (yd[1] - yd[0]);
  const k = 14 * easeInOut(ramp(u, 2.3, 4.4));
  const [w1, w2] = pathAt(FIT.good, k);
  ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();
  ctx.strokeStyle = rgba(C.white, 0.12); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(X0, py(0)); ctx.lineTo(X1, py(0)); ctx.moveTo(px(0), Y0); ctx.lineTo(px(0), Y1); ctx.stroke();
  const sq = ramp(u, 0.45, 0.85);
  FIT.x.forEach((x, i) => {
    const y = FIT.y[i], yh = w1 * x + w2, r = y - yh, s = Math.min(150, Math.abs(r) * sy);
    const X = px(x), Yp = py(y), Yh = py(yh);
    if (sq > 0) {
      const dir = x > 0.9 ? -1 : 1;
      ctx.fillStyle = rgba(C.eq, 0.1 * sq); ctx.strokeStyle = rgba(C.eq, 0.55 * sq); ctx.lineWidth = 2.5;
      const top = Yh < Yp ? Yp - s : Yp;
      ctx.fillRect(dir > 0 ? X : X - s, top, s * sq, s); ctx.strokeRect(dir > 0 ? X : X - s, top, s * sq, s);
    }
    seg(ctx, X, Yh, X, Yp, ramp(u, 0.3, 0.5), { color: C.eq, lw: 4 });
  });
  const la = easeOut(ramp(u, 0.1, 0.4));
  seg(ctx, px(xd[0]), py(w1 * xd[0] + w2), px(xd[1]), py(w1 * xd[1] + w2), la, { color: C.cyan, lw: 6, glow: 18 });
  ctx.restore();
  FIT.x.forEach((x, i) => { const kk = easeOutBack(ramp(u, i * 0.025, i * 0.025 + 0.3)); if (kk > 0) circle(ctx, px(x), py(FIT.y[i]), 11 * kk, { fill: C.white, stroke: '#050816', lw: 3 }); });
  ctx.strokeStyle = rgba(C.white, 0.22); ctx.lineWidth = 2; ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
  text(ctx, 'ŷ = w₁x + w₂', X0 + 24, Y0 + 40, { font: `italic 400 40px ${SERIF}`, color: C.cyan, align: 'left', alpha: la });
  drawSub(ctx, [['L = ', C.grey], [lossAt(w1, w2).toFixed(3), C.gold]], ramp(u, 0.6, 0.8), 1392, 28);
}

// ============================================================ 6–8. the loss landscape
const SURF = FIT.surface, SG = SURF.n;
const wc = [(SURF.w1[0] + SURF.w1[1]) / 2, (SURF.w2[0] + SURF.w2[1]) / 2];
const KW = 0.4, KZ = 0.072;
function camera(t, shake = [0, 0]) {
  const phi = -0.75 + 0.11 * (t - SCENE.landscape.start), e = 0.6, D = 3.4, F = 1000;
  const cp = Math.cos(phi), sp = Math.sin(phi), ce = Math.cos(e), se = Math.sin(e);
  return (w1, w2, L) => {
    const x = (w1 - wc[0]) * KW, y = (w2 - wc[1]) * KW, z = L * KZ - 0.42;
    const xr = cp * x - sp * y, yr = sp * x + cp * y;
    const xc = xr, yc = yr * se + z * ce, zc = yr * ce - z * se + D;
    return [540 + shake[0] + F * xc / zc, 800 + shake[1] - F * yc / zc, zc];
  };
}
function drawSurface(ctx, proj, rise, u) {
  const g1 = (i) => lerp(SURF.w1[0], SURF.w1[1], i / (SG - 1)), g2 = (j) => lerp(SURF.w2[0], SURF.w2[1], j / (SG - 1));
  const P = [];
  for (let j = 0; j < SG; j++) for (let i = 0; i < SG; i++) {
    const d = Math.hypot(i / (SG - 1) - 0.5, j / (SG - 1) - 0.5);
    const r = rise >= 1 ? 1 : easeOutBack(ramp(rise, d * 0.9, d * 0.9 + 0.55));
    P.push(proj(g1(i), g2(j), SURF.L[j][i] * r));
  }
  const quads = [];
  for (let j = 0; j < SG - 1; j++) for (let i = 0; i < SG - 1; i++) {
    const a = P[j * SG + i], b = P[j * SG + i + 1], c = P[(j + 1) * SG + i + 1], d = P[(j + 1) * SG + i];
    const L = (SURF.L[j][i] + SURF.L[j][i + 1] + SURF.L[j + 1][i + 1] + SURF.L[j + 1][i]) / 4;
    quads.push([a[2] + b[2] + c[2] + d[2], a, b, c, d, L]);
  }
  quads.sort((p, q) => q[0] - p[0]);
  ctx.save(); ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
  for (const [, a, b, c, d, L] of quads) {
    const h = clamp(Math.sqrt(L / 14));
    const r = lerp(18, 10, h), g = lerp(70, 22, h), bl = lerp(118, 58, h);
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
    ctx.strokeStyle = `rgba(79,216,255,${lerp(0.75, 0.22, h)})`;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function ballPath(path, k, hop) {
  // position along the gradient-descent steps; between steps the ball hops through the air
  const i = Math.min(path.length - 2, Math.floor(k)), s = clamp(k - i);
  const a = path[i], b = path[i + 1], e = easeInOut(s);
  const w1 = lerp(a[0], b[0], e), w2 = lerp(a[1], b[1], e);
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [w1, w2, lerp(a[2], b[2], e) + hop * dist * Math.sin(Math.PI * e), i, s];
}
function drawBall(ctx, proj, path, k, { hop, color, trail }) {
  // trail through the landing points
  const n = Math.min(path.length - 1, Math.floor(k));
  ctx.save(); ctx.strokeStyle = trail; ctx.lineWidth = 4; ctx.shadowColor = trail; ctx.shadowBlur = 12; ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = proj(path[i][0], path[i][1], path[i][2] + 0.08);
    if (z < 0.3) break;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  const cur = ballPath(path, Math.min(k, path.length - 1 - 1e-6), hop);
  const [bx, by, bz] = proj(cur[0], cur[1], cur[2] + 0.12);
  if (bz > 0.3) ctx.lineTo(bx, by);
  ctx.stroke(); ctx.restore();
  for (let i = 0; i <= n; i++) { const [x, y, z] = proj(path[i][0], path[i][1], path[i][2] + 0.08); if (z > 0.3 && y > -100) { ctx.fillStyle = trail; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); } }
  if (bz > 0.3 && by > -200) glowDot(ctx, bx, by, 15 * 3.25 / bz, color);
  return cur;
}
function minMarker(ctx, proj, a = 1) {
  const [x, y] = proj(FIT.wstar[0], FIT.wstar[1], FIT.min_loss);
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.shadowColor = C.gold; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.ellipse(x, y, 26, 11, 0, 0, 7); ctx.stroke(); ctx.restore();
}
function sLandscape(ctx, u, t) {
  const proj = camera(t);
  drawSurface(ctx, proj, u / 1.4, u);
  minMarker(ctx, proj, ramp(u, 1.4, 1.7));
  const [x, y] = proj(FIT.wstar[0], FIT.wstar[1], FIT.min_loss);
  text(ctx, 'lowest error', x, y + 50, { font: `700 28px ${MONO}`, color: C.gold, alpha: ramp(u, 1.5, 1.8) });
  text(ctx, 'w₁', 160, 1060, { font: `italic 400 40px ${SERIF}`, color: C.grey, alpha: ramp(u, 0.6, 1) });
  text(ctx, 'w₂', 930, 1060, { font: `italic 400 40px ${SERIF}`, color: C.grey, alpha: ramp(u, 0.6, 1) });
  drawSub(ctx, [['every (w₁, w₂) has an error  ·  min L = ', C.grey], [FIT.min_loss.toFixed(4), C.gold]], ramp(u, 1.7, 2.0), 1392, 28);
}
function sDownhill(ctx, u, t) {
  const proj = camera(t);
  drawSurface(ctx, proj, 1, u);
  minMarker(ctx, proj);
  const k = 26 * ramp(u, 0.3, 3.6);
  const [, , , i] = drawBall(ctx, proj, FIT.good, k, { hop: 0.25, color: C.gold, trail: C.gold });
  const step = Math.min(FIT.good.length - 1, Math.floor(k));
  drawSub(ctx, [[`η = ${FIT.good_eta}  ·  step ${String(step).padStart(2, ' ')}  ·  L = `, C.grey], [FIT.good[step][2].toFixed(4), C.gold]], 1, 1392, 28);
}
function sChaos(ctx, u, t) {
  const k = (FIT.bad.length - 1) * ramp(u, 0.25, 3.25);
  const step = Math.floor(k), s = k - step;
  const amp = step >= 3 && s < 0.25 ? (1 - s / 0.25) * Math.min(22, 2.5 * step) : 0;
  const shake = [Math.sin(t * 91) * amp, Math.cos(t * 77) * amp];
  const proj = camera(t, shake);
  drawSurface(ctx, proj, 1, u);
  minMarker(ctx, proj);
  drawBall(ctx, proj, FIT.bad, Math.min(k, FIT.bad.length - 1 - 1e-6), { hop: 0.9, color: NEG, trail: NEG });
  const st = Math.min(FIT.bad.length - 1, step);
  const Lv = FIT.bad[st][2];
  drawSub(ctx, [[`η = ${FIT.bad_eta.toFixed(1)}  ·  step ${String(st).padStart(2, ' ')}  ·  L = `, C.grey], [Lv < 10 ? Lv.toFixed(3) : Lv.toFixed(1), NEG]], 1, 1392, 28);
}

// ============================================================ 9. backprop (the scene-1 neuron)
function sBackprop(ctx, u, t) {
  const B = data.neuron.backprop;
  const X = 470, Ys = [520, 703, 886, 1069], names = ['w₁', 'z', 'a', 'L'];
  const vals = [`w₁ = ${data.neuron.w[0]}`, `z = ${fmt(B.z, 1)}`, `a = ${fmt(B.a, 3)}`, `L = ${fmt(B.L, 3)}`];
  const ders = [`∂z/∂w₁ = ${fmt(B.dz_dw1, 0)}`, `∂a/∂z = ${fmt(B.da_dz, 3)}`, `∂L/∂a = ${fmt(B.dL_da, 3)}`];
  const R = 56;
  // forward: values flow down
  const fw = ramp(u, 0.15, 1.05) * 3;
  const bw = ramp(u, 1.25, 2.6) * 3; // backward: blame flows up
  for (let e = 0; e < 3; e++) {
    seg(ctx, X, Ys[e] + R, X, Ys[e + 1] - R, easeOut(ramp(u, 0.05 * e, 0.05 * e + 0.3)), { color: C.cyanDim, lw: 6 });
    const pf = fw - e; if (pf > 0 && pf < 1) glowDot(ctx, X, lerp(Ys[e] + R, Ys[e + 1] - R, easeInOut(pf)), 10, C.cyan);
    const pb = bw - (2 - e); if (pb > 0 && pb < 1) glowDot(ctx, X, lerp(Ys[e + 1] - R, Ys[e] + R, easeInOut(pb)), 13, C.gold);
    const show = clamp((bw - (2 - e)) * 2);
    if (show > 0) {
      seg(ctx, X, Ys[e + 1] - R, X, Ys[e] + R, clamp(bw - (2 - e)), { color: C.gold, lw: 6, glow: 16 });
      text(ctx, ders[e], X + 90, (Ys[e] + Ys[e + 1]) / 2, { font: `700 30px ${MONO}`, color: C.gold, align: 'left', alpha: show, glow: 10 });
    }
  }
  Ys.forEach((y, i) => {
    const k = easeOutBack(ramp(u, 0.06 * i, 0.06 * i + 0.3));
    const hot = i === 0 ? ramp(u, 2.6, 2.8) : clamp(bw - (3 - i));
    circle(ctx, X, y, R * k, { fill: rgba(C.gold, 0.25 * hot), stroke: hot > 0 ? C.gold : C.cyan, glow: 14 + 20 * hot });
    text(ctx, names[i], X, y + 2, { font: `italic 400 ${Math.round(50 * k)}px ${SERIF}`, color: C.white });
    text(ctx, vals[i], X - 90, y, { font: `500 30px ${MONO}`, color: C.cyan, align: 'right', alpha: clamp(fw - i + 1) });
  });
  text(ctx, `target y = ${B.y}`, X - 90, Ys[3] + 44, { font: `500 24px ${MONO}`, color: C.grey, align: 'right', alpha: ramp(u, 1.0, 1.3) });
  const fin = ramp(u, 2.65, 2.9);
  text(ctx, `∂L/∂w₁ = ${fmt(B.dL_dw1, 3)}`, X + 90, Ys[0], { font: `700 36px ${MONO}`, color: C.gold, align: 'left', alpha: fin, glow: 18 });
  drawSub(ctx, [[`(${fmt(B.dL_da, 3)}) × ${fmt(B.da_dz, 3)} × ${fmt(B.dz_dw1, 0)} = `, C.grey], [fmt(B.dL_dw1, 3), C.gold]], ramp(u, 2.7, 2.95));
}

// ============================================================ 10. watch it learn (real training snapshots)
const LOGE = SP.snaps.map((s) => Math.log10(s.epoch + 1));
function sLearn(ctx, u, D) {
  const s = ramp(u, 0.3, D - 0.45);
  const le = s * LOGE[LOGE.length - 1];
  let i = 0; while (i < LOGE.length - 2 && LOGE[i + 1] <= le) i++;
  const f0 = SP.snaps[i], f1 = SP.snaps[i + 1], m = clamp((le - LOGE[i]) / (LOGE[i + 1] - LOGE[i]));
  const a = f0.field, b = f1.field, f = new Float32Array(FG * FG);
  for (let r = 0; r < FG; r++) for (let c = 0; c < FG; c++) f[r * FG + c] = lerp(a[r][c], b[r][c], m);
  const snap = m > 0.999 ? f1 : f0;
  spiralPlot(ctx, f, u, { S: 620, cy: 770, pts: 1, field: 1, contour: 1 });
  drawSub(ctx, [['epoch ', C.grey], [commas(snap.epoch).padStart(6, ' '), C.white], ['  ·  accuracy ', C.grey], [`${(snap.acc * 100).toFixed(1)}%`, snap.acc >= 0.999 ? C.gold : C.white]], 1, 1392, 28);
}

// ============================================================ 11. now make it huge
const GAL = Array.from({ length: 6500 }, (_, i) => {
  const arm = i % 3, rr = Math.pow(hash(i, 21), 0.55) * 1.0 + 0.02;
  const th = arm * (Math.PI * 2 / 3) + rr * 4.4 + (hash(i, 22) - 0.5) * 0.55 * (1.1 - rr);
  const bulge = hash(i, 23) < 0.18;
  const r = bulge ? Math.sqrt(hash(i, 24)) * 0.2 : rr;
  return { x: r * Math.cos(th), y: r * Math.sin(th), z: (hash(i, 25) - 0.5) * (bulge ? 0.05 * (1 - r / 0.2) : 0.025), c: hash(i, 26) < 0.07 ? C.gold : hash(i, 27) < 0.45 ? '#ffffff' : C.cyan, s: 1.4 + hash(i, 28) * 2.2 };
});
function sHuge(ctx, u, t, D) {
  const tHit = HIT - SCENE.huge.start, tHit2 = HIT2 - SCENE.huge.start;
  const zoom = easeInOut(ramp(u, 0, tHit));
  const dist = 0.18 * Math.pow(2.85 / 0.18, zoom) + (u > tHit ? 0.08 * (u - tHit) : 0);
  const phi = 0.22 * u, e = lerp(1.25, 0.62, zoom), F = 900;
  const cp = Math.cos(phi), sp = Math.sin(phi), ce = Math.cos(e), se = Math.sin(e);
  const flash = u > tHit ? Math.exp(-(u - tHit) / 0.2) : 0;
  const gA = ramp(u, 0.25, 1.2);
  if (gA > 0) {
    ctx.save();
    for (const p of GAL) {
      const xr = cp * p.x - sp * p.y, yr = sp * p.x + cp * p.y;
      const yc = yr * se + p.z * ce, zc = yr * ce - p.z * se + dist;
      if (zc < 0.05) continue;
      const X = 540 + F * xr / zc, Y = 760 - F * yc / zc;
      if (X < -20 || X > 1100 || Y < 440 || Y > 1000) continue;
      const sz = Math.min(9, p.s * 0.5 / zc + 0.6);
      ctx.globalAlpha = gA * Math.min(1, 0.55 + 0.3 / zc) * (0.8 + 0.4 * flash);
      ctx.fillStyle = p.c; ctx.fillRect(X - sz / 2, Y - sz / 2, sz, sz);
    }
    ctx.restore();
    // glow core
    const g = ctx.createRadialGradient(540, 760, 0, 540, 760, 420);
    g.addColorStop(0, `rgba(120,200,255,${0.16 * gA + 0.25 * flash})`); g.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 300, 1080, 900);
  }
  // the small network we trained dissolves into the crowd
  const na = 1 - ramp(u, 0.2, 1.1);
  if (na > 0) { const s = lerp(1, 0.25, easeInOut(ramp(u, 0, 1.1))); drawNet(ctx, 99, t, { sx: s, sy: s, alpha: na, intro: false }); }
  // shockwave on the hit
  if (u > tHit && u < tHit + 1.2) {
    const q = (u - tHit) / 1.2;
    ctx.save(); ctx.strokeStyle = rgba(C.gold, 0.8 * (1 - q)); ctx.lineWidth = 8 * (1 - q) + 1; ctx.shadowColor = C.gold; ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.ellipse(540, 760, 60 + 700 * easeOut(q), (60 + 700 * easeOut(q)) * 0.6, 0, 0, 7); ctx.stroke(); ctx.restore();
  }
  // parameter counter: 3 (one neuron) → 337 (our net) → GPT-3
  const lo = Math.log10(3), hi = Math.log10(data.gpt3_params);
  const c = u >= tHit ? data.gpt3_params : Math.pow(10, lerp(lo, hi, Math.pow(ramp(u, 0.15, tHit), 2.2)));
  const punch = u >= tHit ? 1 + 0.25 * Math.exp(-(u - tHit) / 0.18) : 1 + 0.04 * beatPulse(t);
  text(ctx, 'parameters', 540, 1030, { font: `500 28px ${MONO}`, color: C.grey });
  ctx.save(); ctx.translate(540, 1118); ctx.scale(punch, punch);
  text(ctx, commas(c), 0, 0, { font: `600 98px ${SERIF}`, color: u >= tHit ? C.gold : C.white, glow: u >= tHit ? 30 : 8 });
  ctx.restore();
  drawSub(ctx, [['GPT-3 (2020): ', C.grey], ['175 billion parameters', C.white]], ramp(u, tHit + 0.3, tHit + 0.6), 1292, 30);
  return Math.max(flash, u > tHit2 ? Math.exp(-(u - tHit2) / 0.2) * 0.8 : 0);
}

// ============================================================ 0. hook
function sHook(ctx, u, t) {
  // a valley and a ball rolling to the bottom: the whole video in one picture
  const cx = 540, cy = 1090, A = 340, Hh = 280;
  const vy = (x) => cy - Hh * Math.pow((x - cx) / A, 2);
  ctx.save(); ctx.globalAlpha = ramp(u, 0.1, 0.6);
  ctx.strokeStyle = C.cyan; ctx.lineWidth = 6; ctx.shadowColor = C.cyan; ctx.shadowBlur = 18; ctx.beginPath();
  for (let x = cx - A * 1.05; x <= cx + A * 1.05 + 1; x += 6) { x === cx - A * 1.05 ? ctx.moveTo(x, vy(x)) : ctx.lineTo(x, vy(x)); }
  ctx.stroke(); ctx.restore();
  const p = easeInOut(ramp(u, 1.7, 3.6));
  const bx = cx - A * 0.98 * Math.cos(p * 3 * Math.PI) * Math.pow(1 - p, 1.4); // damped roll into the valley
  const by = vy(bx) - 18;
  if (u > 1.4) glowDot(ctx, bx, by, 18, C.gold, ramp(u, 1.4, 1.7));
  text(ctx, 'error ↑', cx - A - 20, cy - Hh - 50, { font: `italic 400 36px ${SERIF}`, color: C.grey, align: 'left', alpha: ramp(u, 0.5, 0.9) });
  ctx.save(); ctx.translate(cx, 560); const k = 1 + 0.03 * beatPulse(t);
  ctx.scale(k, k);
  text(ctx, 'How does AI learn?', 0, 0, { font: `500 84px ${SERIF}`, color: C.white, alpha: easeOut(u / 0.4) });
  text(ctx, 'It rolls downhill.', 0, 120, { font: `italic 500 92px ${SERIF}`, color: C.gold, alpha: easeOut(ramp(u, 1.5, 1.9)), glow: 26 });
  ctx.restore();
}

export const SCENE_FN = {
  hook: (c, u, t) => sHook(c, u, t),
  neuron: (c, u, t) => sNeuron(c, u, t), line: (c, u, t) => sLine(c, u, t), layers: (c, u, t) => sLayers(c, u, t),
  bend: (c, u) => sBend(c, u), wrong: (c, u) => sWrong(c, u), landscape: (c, u, t) => sLandscape(c, u, t),
  downhill: (c, u, t) => sDownhill(c, u, t), chaos: (c, u, t) => sChaos(c, u, t), backprop: (c, u, t) => sBackprop(c, u, t),
  learn: (c, u, t, D) => sLearn(c, u, D), huge: (c, u, t, D) => sHuge(c, u, t, D),
};
