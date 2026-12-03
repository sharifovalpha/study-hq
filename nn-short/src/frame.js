// drawFrame(ctx, t): the whole video is a pure function of time.
import { VIDEO, SCENES, COLORS } from './config.js';
import { clamp, easeOut, ramp } from './util.js';
import { drawBackground, drawKicker, drawTitle, drawEq, VIS } from './common.js';
import { SCENE_FN } from './scenes.js';

export function sceneAt(t) { return SCENES.find((s) => t >= s.start && t < s.end) || SCENES[SCENES.length - 1]; }

export function drawFrame(ctx, t) {
  ctx.save();
  drawBackground(ctx, t);
  const sc = sceneAt(t), u = t - sc.start, D = sc.end - sc.start;
  // a small push-in on every cut
  const z = 1 + 0.04 * (1 - easeOut(u / 0.5));
  ctx.save();
  ctx.translate(VIS.cx, VIS.cy); ctx.scale(z, z); ctx.translate(-VIS.cx, -VIS.cy);
  const flash = SCENE_FN[sc.id](ctx, u, t, D) || 0;
  ctx.restore();
  if (sc.eq) drawEq(ctx, sc.eq, u);
  drawTitle(ctx, sc.title, u);
  drawKicker(ctx, sc, u);
  // cut flash + hit flash
  const f = (sc.index > 0 ? 0.16 * clamp(1 - u / 0.14) : 0) + 0.45 * flash * flash;
  if (f > 0) { ctx.fillStyle = `rgba(235,242,255,${f})`; ctx.fillRect(0, 0, VIDEO.width, VIDEO.height); }
  // fade in from black / out at the end
  const fade = Math.max(1 - clamp(t / 0.25), ramp(t, VIDEO.duration - 0.8, VIDEO.duration));
  if (fade > 0) { ctx.fillStyle = `rgba(3,6,16,${fade})`; ctx.fillRect(0, 0, VIDEO.width, VIDEO.height); }
  ctx.restore();
}
