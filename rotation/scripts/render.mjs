// Deterministic frame export of the current section → output/video.mp4 (silent), then encode.
//   node scripts/render.mjs             all frames + MP4
//   node scripts/render.mjs --stills    a few stills → output/stills/
//   node scripts/render.mjs --times 12.5,40   stills at these narration times
import { createServer } from 'vite';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { BUILD } from '../src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
// the page reads the cue times and the narration from public/
fs.copyFileSync(path.join(root, 'data', 'cues.json'), path.join(root, 'public', 'cues.json'));
if (!fs.existsSync(path.join(root, 'public', 'narration.mp3'))) fs.copyFileSync(path.join(root, 'audio', 'narration.mp3'), path.join(root, 'public', 'narration.mp3'));

const server = await createServer({ root, logLevel: 'error', server: { port: 5299, strictPort: false } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
page.on('pageerror', (e) => console.error('[page error]', e.message));
const sec = opt('--sec', '');
await page.goto(`${server.resolvedUrls.local[0]}?render=1${sec ? `&sec=${sec}` : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const v = await page.evaluate(() => window.__video);
const save = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
const times = (opt('--times', '') || '').split(',').filter(Boolean).map(Number);
const stills = args.includes('--stills') || times.length;

if (stills) {
  const dir = path.join(root, 'output', 'stills'); fs.mkdirSync(dir, { recursive: true });
  const list = times.length ? times : Array.from({ length: 12 }, (_, i) => v.from + ((i + 0.5) / 12) * (v.to - v.from));
  for (const t of list) { const f = path.join(dir, `still_${t.toFixed(2).padStart(6, '0')}.png`); save(f, await page.evaluate((x) => window.__renderTime(x), t)); console.log('still', f); }
} else {
  // Frames are piped straight into ffmpeg (no PNGs on disk), in chunks of 100 s so a killed
  // render can resume: finished chunks in output/chunks/ are skipped.
  const dir = path.join(root, 'output', 'chunks'); fs.mkdirSync(dir, { recursive: true });
  const CH = 3000, n = Math.ceil(v.frames / CH), t0 = Date.now(); let done = 0;
  for (let k = 0; k < n; k++) {
    const file = path.join(dir, `c_${String(k).padStart(3, '0')}.mp4`);
    if (fs.existsSync(file)) { console.log('skip', path.basename(file)); continue; }
    const tmp = file.replace('.mp4', '.part.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(v.fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-f', 'mp4', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((res) => ff.on('close', res));
    for (let i = k * CH; i < Math.min(v.frames, (k + 1) * CH); i++) {
      const d = await page.evaluate((x) => window.__renderFrame(x), i);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
      if (++done % 300 === 0) console.log(`frame ${i}/${v.frames} (${((Date.now() - t0) / done / 1000).toFixed(3)} s/frame)`);
    }
    ff.stdin.end();
    if ((await closed) !== 0) throw new Error('ffmpeg failed on chunk ' + k);
    fs.renameSync(tmp, file); console.log('chunk', k + 1, '/', n);
  }
  const list = Array.from({ length: n }, (_, k) => `file 'c_${String(k).padStart(3, '0')}.mp4'`).join('\n');
  fs.writeFileSync(path.join(dir, 'list.txt'), list);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', path.join(root, 'output', 'video.mp4')], { stdio: 'inherit' });
  fs.writeFileSync(path.join(root, 'output', 'range.json'), JSON.stringify({ ...v, name: sec || BUILD.section }));
}
await browser.close(); await server.close();
if (!stills && !args.includes('--no-encode')) process.exit(spawnSync(process.execPath, [path.join(root, 'scripts', 'encode.mjs')], { stdio: 'inherit' }).status ?? 0);
