// A frame = background + (camera transform) section drawing + header. Pure function of
// the narration time t (seconds into narration.mp3).
import { VIDEO, BUILD } from './config.js';
import { clamp, easeOut } from './util.js';
import { drawBackground, drawHeader } from './common.js';
import { makeSection00 } from './sec00.js';

let SEC = null;
export async function init() {
  const cue = await (await fetch('/cues.json')).json();
  SEC = { '00': makeSection00 }[BUILD.section](cue);
  return SEC;
}

export function drawFrame(ctx, t) {
  drawBackground(ctx, t);
  // camera: a gentle push-in at the start of every phase, plus a slow drift
  let since = 99;
  for (const [a] of Object.values(SEC.phases)) if (t >= a) since = Math.min(since, t - a);
  const z = 1 + 0.035 * (1 - easeOut(since / 1.2)) + 0.01 * Math.sin(t * 0.25);
  ctx.save();
  ctx.translate(VIDEO.width / 2 + 8 * Math.sin(t * 0.17), VIDEO.height / 2 + 6 * Math.cos(t * 0.13));
  ctx.scale(z, z); ctx.translate(-VIDEO.width / 2, -VIDEO.height / 2);
  SEC.draw(ctx, t);
  ctx.restore();
  drawHeader(ctx, BUILD.section, SEC.progress(t));
  const [a, b] = SEC.range, fade = Math.max(1 - clamp((t - a) / 0.4), clamp((t - (b - 0.5)) / 0.5));
  if (fade > 0) { ctx.fillStyle = `rgba(3,6,16,${fade})`; ctx.fillRect(0, 0, VIDEO.width, VIDEO.height); }
}
