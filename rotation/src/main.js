import '@fontsource/pt-serif/cyrillic-400.css';
import '@fontsource/pt-serif/cyrillic-700.css';
import '@fontsource/pt-serif/cyrillic-400-italic.css';
import '@fontsource/pt-serif/cyrillic-700-italic.css';
import '@fontsource/pt-serif/400.css';
import '@fontsource/pt-serif/700.css';
import '@fontsource/pt-serif/400-italic.css';
import '@fontsource/pt-serif/700-italic.css';
import '@fontsource/jetbrains-mono/cyrillic-700.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/jetbrains-mono/500.css';
import { VIDEO } from './config.js';
import { loadAssets } from './common.js';
import { init, drawFrame } from './frame.js';

const canvas = document.createElement('canvas');
canvas.width = VIDEO.width; canvas.height = VIDEO.height;
document.body.appendChild(canvas);
const ctx = canvas.getContext('2d');
await loadAssets();
const params = new URLSearchParams(location.search);
if (params.has('cover')) { const { drawCover } = await import('./cover.js'); drawCover(ctx); window.__cover = canvas.toDataURL('image/png'); }
const SEC = await init();
const [from, to] = SEC.range;

if (new URLSearchParams(location.search).has('render')) {
  window.__video = { from, to, fps: VIDEO.fps, frames: Math.ceil((to - from) * VIDEO.fps), sounds: SEC.sounds };
  window.__renderTime = (t) => { drawFrame(ctx, t); return canvas.toDataURL('image/png'); };
  window.__renderFrame = (i) => window.__renderTime(from + i / VIDEO.fps);
  window.__ready = true;
} else {
  // Preview: the narration is the clock. Space play/pause, ←/→ ±2 s, H HUD.
  const audio = new Audio('/narration.mp3');
  let t = from, playing = false, hud = true, last = performance.now();
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { playing = !playing; if (playing) { audio.currentTime = t; audio.play().catch(() => {}); } else audio.pause(); e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { t = Math.max(from, Math.min(to, t + (e.key === 'ArrowRight' ? 2 : -2))); audio.currentTime = t; }
    if (e.key === 'h' || e.key === 'H') hud = !hud;
  });
  const loop = (now) => {
    if (playing) { t = !audio.paused ? audio.currentTime : t + (now - last) / 1000; if (t >= to) { playing = false; audio.pause(); } }
    last = now; drawFrame(ctx, t);
    if (hud) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(20, H_HUD, 330, 50); ctx.fillStyle = '#7dffb0'; ctx.font = '28px monospace'; ctx.fillText(`${t.toFixed(2)} s`, 34, H_HUD + 35); }
    requestAnimationFrame(loop);
  };
  const H_HUD = VIDEO.height - 80;
  requestAnimationFrame(loop);
}
