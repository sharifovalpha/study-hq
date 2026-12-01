import { createStage } from './scene.js';
import { installRenderHooks } from './export.js';
import { VIDEO, BEATS } from './timelineConfig.js';

const stage = createStage();
const params = new URLSearchParams(location.search);

if (params.has('render')) {
  document.body.classList.add('render');
  document.body.appendChild(stage.out);
  installRenderHooks(stage);
} else {
  startPreview();
}

async function findAudio() {
  for (const f of ['audio/narration.mp3', 'audio/narration.wav']) {
    try {
      const r = await fetch(f, { method: 'HEAD' });
      if (r.ok && (r.headers.get('content-type') || '').startsWith('audio')) return f;
    } catch { /* ignore */ }
  }
  return null;
}

async function startPreview() {
  const $ = (id) => document.getElementById(id);
  $('stage').appendChild(stage.out);
  let t = Number(params.get('t') || 0), playing = false, hud = true, loop = true, last = performance.now();
  const audioFile = await findAudio();
  const audio = audioFile ? new Audio(audioFile) : null;
  const audioLabel = audioFile ? audioFile.toUpperCase().replace('AUDIO/', '') : 'NO AUDIO - MUTED';
  $('audio').textContent = audioFile ? `Audio: ${audioFile}` : 'No audio/narration.mp3 found: previewing muted';
  const scrub = $('scrub');
  scrub.max = VIDEO.duration;

  const seek = (v) => {
    t = Math.min(VIDEO.duration - 1 / VIDEO.fps, Math.max(0, v));
    if (audio) audio.currentTime = t;
  };
  const toggle = () => {
    playing = !playing;
    if (audio) { if (playing) { audio.currentTime = t; audio.play().catch(() => {}); } else audio.pause(); }
    $('play').textContent = playing ? 'Pause (Space)' : 'Play (Space)';
  };
  $('play').onclick = toggle;
  $('hud').onclick = () => { hud = !hud; };
  $('loop').onclick = () => { loop = !loop; $('loop').textContent = `Loop: ${loop ? 'on' : 'off'} (L)`; };
  scrub.oninput = () => seek(Number(scrub.value));
  const beatBtns = $('beats');
  BEATS.forEach((b, i) => {
    const btn = document.createElement('button');
    btn.textContent = `${i + 1}`; btn.title = b.name; btn.onclick = () => seek(b.start);
    beatBtns.appendChild(btn);
  });
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.key === 'h' || e.key === 'H') hud = !hud;
    else if (e.key === 'l' || e.key === 'L') $('loop').click();
    else if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 1 / VIDEO.fps : 1));
    else if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 1 / VIDEO.fps : 1));
    else if (e.key === 'Home') seek(0);
    else if (e.key >= '1' && e.key <= '5') seek(BEATS[Number(e.key) - 1].start);
  });

  function tick(now) {
    const dt = (now - last) / 1000; last = now;
    if (playing) {
      if (audio && !audio.paused && audio.currentTime < (audio.duration || Infinity)) t = audio.currentTime; // audio is the master clock
      else t += dt;
      if (t >= VIDEO.duration) {
        if (loop) seek(0); else { t = VIDEO.duration - 1 / VIDEO.fps; toggle(); }
        if (loop && audio && playing) audio.play().catch(() => {});
      }
    }
    stage.renderAt(t, { hud, hudInfo: { audio: audioLabel } });
    scrub.value = t;
    $('time').textContent = `${t.toFixed(2)} s`;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
