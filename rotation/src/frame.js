// A frame = background + (camera transform) section drawing + header. Pure function of
// the narration time t (seconds into narration.mp3). BUILD.section (or ?sec=NN in the URL)
// picks one section; 'all' = the whole video.
import { VIDEO, BUILD } from './config.js';
import { clamp, easeOut } from './util.js';
import { drawBackground, drawHeader } from './common.js';
import { makeSection00 } from './sec00.js';
import { make01 } from './sec01.js';
import { make02 } from './sec02.js';
import { make03 } from './sec03.js';
import { make04 } from './sec04.js';
import { make05 } from './sec05.js';
import { make06 } from './sec06.js';
import { make07 } from './sec07.js';

const MAKERS = { '00': makeSection00, '01': make01, '02': make02, '03': make03, '04': make04, '05': make05, '06': make06, '07': make07 };
const NARRATION = 1001.95;
let LIST = [], RANGE = [0, 0];

export async function init() {
  const cue = await (await fetch('/cues.json')).json();
  const want = new URLSearchParams(location.search).get('sec') || BUILD.section;
  const ids = want === 'all' ? Object.keys(MAKERS) : [want];
  LIST = ids.map((id) => {
    const s = MAKERS[id](cue); s.id = id;
    // section 00 has no sound list of its own: a whoosh on each phase
    if (!s.sounds) s.sounds = Object.values(s.phases).map(([a]) => [a, 'whoosh']);
    return s;
  });
  RANGE = want === 'all' ? [0, NARRATION] : LIST[0].range;
  return { range: RANGE, sounds: LIST.flatMap((s) => s.sounds).filter(([a]) => a >= RANGE[0] && a < RANGE[1]).sort((x, y) => x[0] - y[0]) };
}

export function drawFrame(ctx, t) {
  drawBackground(ctx, t);
  // the section on screen: the last one that has started
  let SEC = LIST[0];
  for (const s of LIST) if (t >= s.range[0]) SEC = s;
  // camera: a gentle push-in at the start of every phase, plus a slow drift
  let since = 99;
  for (const [a] of Object.values(SEC.phases)) if (t >= a) since = Math.min(since, t - a);
  const z = 1 + 0.035 * (1 - easeOut(since / 1.2)) + 0.01 * Math.sin(t * 0.25);
  ctx.save();
  ctx.translate(VIDEO.width / 2 + 8 * Math.sin(t * 0.17), VIDEO.height / 2 + 6 * Math.cos(t * 0.13));
  ctx.scale(z, z); ctx.translate(-VIDEO.width / 2, -VIDEO.height / 2);
  SEC.draw(ctx, t);
  ctx.restore();
  drawHeader(ctx, SEC.id, SEC.progress(t));
  const [a, b] = SEC.range, fade = Math.max(1 - clamp((t - a) / 0.4), clamp((t - (b - 0.5)) / 0.5));
  if (fade > 0) { ctx.fillStyle = `rgba(3,6,16,${fade})`; ctx.fillRect(0, 0, VIDEO.width, VIDEO.height); }
}
