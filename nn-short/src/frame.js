// A frame = the 2D layers drawn for time t → mapped onto planes in the 3D stage →
// camera + bloom → screen-space overlays (kicker, flashes, fades). Pure function of t.
import { VIDEO, SCENES } from './config.js';
import { clamp, ramp } from './util.js';
import { drawKicker, drawTitle, drawEq, drawCaption, FLAGS } from './common.js';
import { SCENE_FN } from './scenes.js';
import { createStage } from './stage.js';

export function sceneAt(t) { return SCENES.find((s) => t >= s.start && t < s.end) || SCENES[SCENES.length - 1]; }

let stage = null;
function renderGL(t) {
  const { vis, eq, title } = stage.layers;
  for (const l of [vis, eq, title]) l.ctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
  const sc = sceneAt(t), u = t - sc.start, D = sc.end - sc.start;
  const flash = SCENE_FN[sc.id](vis.ctx, u, t, D) || 0;
  if (!FLAGS.cover) {
    if (sc.eq) drawEq(eq.ctx, sc.eq, u);
    drawCaption(eq.ctx, sc.caption, u);
    drawTitle(title.ctx, sc.title, u);
  }
  stage.upload();
  stage.place(t);
  stage.composer.render();
  return flash;
}

export function drawFrame(ctx, t) {
  if (!stage) stage = createStage();
  let flash;
  if (stage.isWhip(t)) {
    // motion blur during whip transitions: average several sub-frames across one frame interval
    const n = 5;
    for (let i = 0; i < n; i++) {
      const f = renderGL(t - (i / n) / VIDEO.fps);
      if (i === 0) flash = f;
      ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(stage.canvas, 0, 0);
    }
    ctx.globalAlpha = 1;
  } else {
    flash = renderGL(t);
    ctx.drawImage(stage.canvas, 0, 0);
  }
  const sc = sceneAt(t), u = t - sc.start;
  if (FLAGS.cover) return;
  drawKicker(ctx, sc, u);
  const f = (sc.index > 0 ? 0.14 * clamp(1 - u / 0.12) : 0) + 0.45 * flash * flash;
  if (f > 0) { ctx.fillStyle = `rgba(235,242,255,${f})`; ctx.fillRect(0, 0, VIDEO.width, VIDEO.height); }
  const fade = Math.max(1 - clamp(t / 0.25), ramp(t, VIDEO.duration - 0.8, VIDEO.duration));
  if (fade > 0) { ctx.fillStyle = `rgba(3,6,16,${fade})`; ctx.fillRect(0, 0, VIDEO.width, VIDEO.height); }
}
