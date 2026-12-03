import { VIDEO, SCENES, MUSIC } from './config.js';
import { loadAssets, drawBackground } from './common.js';
import { drawFrame, sceneAt } from './frame.js';

const canvas = document.createElement('canvas');
canvas.width = VIDEO.width; canvas.height = VIDEO.height;
document.body.appendChild(canvas);
const ctx = canvas.getContext('2d');
const render = new URLSearchParams(location.search).has('render');

await loadAssets();

if (render) {
  document.getElementById('help')?.remove();
  window.__video = { frames: Math.round(VIDEO.duration * VIDEO.fps), fps: VIDEO.fps, duration: VIDEO.duration };
  window.__renderTime = (t) => { drawFrame(ctx, t); return canvas.toDataURL('image/png'); };
  window.__renderFrame = (i) => window.__renderTime(i / VIDEO.fps);
  // Cover: a frame of the finale with a big serif title in the middle of the 3:4 crop.
  // Cover: the finale (galaxy + 175,000,000,000) with the scene header replaced by a big serif title.
  window.__renderCover = (t) => {
    drawFrame(ctx, t);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1080, 470); ctx.clip(); drawBackground(ctx, t); ctx.restore();
    const g = ctx.createLinearGradient(0, 440, 0, 620);
    g.addColorStop(0, 'rgba(5,11,30,1)'); g.addColorStop(1, 'rgba(5,11,30,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 440, 1080, 180);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 30;
    ctx.font = '500 100px Newsreader'; ctx.fillStyle = '#f4f7ff';
    ctx.fillText('How a neural', 540, 420); ctx.fillText('network', 540, 530);
    ctx.font = 'italic 500 150px Newsreader'; ctx.fillStyle = '#ffd36e'; ctx.shadowColor = 'rgba(255,211,110,0.6)';
    ctx.fillText('learns', 540, 690);
    ctx.shadowBlur = 0;
    return canvas.toDataURL('image/png');
  };
  window.__ready = true;
} else {
  // Preview: the music is the clock (the excerpt starts MUSIC.offset seconds into the song).
  const audio = new Audio('/audio/music.mp3');
  let hud = true, t = 0, last = performance.now(), playing = false;
  audio.addEventListener('error', () => console.warn('No public/audio/music.mp3: preview runs silent'));
  const seek = (v) => { t = Math.max(0, Math.min(VIDEO.duration - 1e-3, v)); audio.currentTime = t + MUSIC.offset; };
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { playing = !playing; if (playing) { audio.currentTime = t + MUSIC.offset; audio.play().catch(() => {}); } else audio.pause(); e.preventDefault(); }
    if (e.key === 'ArrowRight') seek(t + (e.shiftKey ? 1 / VIDEO.fps : 1));
    if (e.key === 'ArrowLeft') seek(t - (e.shiftKey ? 1 / VIDEO.fps : 1));
    if (e.key === 'h' || e.key === 'H') hud = !hud;
    const k = '1234567890-'.indexOf(e.key); if (k >= 0) seek(SCENES[k].start);
  });
  const loop = (now) => {
    if (playing) {
      if (!audio.paused && !audio.error) t = audio.currentTime - MUSIC.offset; else t += (now - last) / 1000;
      if (t >= VIDEO.duration) { playing = false; audio.pause(); t = VIDEO.duration - 1e-3; }
    }
    last = now;
    drawFrame(ctx, t);
    if (hud) {
      const s = sceneAt(t);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(20, 20, 520, 60);
      ctx.fillStyle = '#7dffb0'; ctx.font = '28px monospace';
      ctx.fillText(`${t.toFixed(3)}s  F${Math.floor(t * VIDEO.fps)}  scene ${s.index + 1} ${s.id}`, 34, 60);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
