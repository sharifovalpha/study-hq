// Deterministic frame export of the current section → output/frames/, then encode.
//   node scripts/render.mjs             all frames + MP4
//   node scripts/render.mjs --stills    a few stills → output/stills/
//   node scripts/render.mjs --times 12.5,40   stills at these narration times
import { createServer } from 'vite';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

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
await page.goto(`${server.resolvedUrls.local[0]}?render=1`);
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
  const dir = path.join(root, 'output', 'frames'); fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let i = 0; i < v.frames; i++) {
    save(path.join(dir, `frame_${String(i).padStart(5, '0')}.png`), await page.evaluate((n) => window.__renderFrame(n), i));
    if (i % 300 === 0) console.log(`frame ${i}/${v.frames} (${((Date.now() - t0) / (i + 1) / 1000).toFixed(2)} s/frame)`);
  }
  fs.writeFileSync(path.join(root, 'output', 'range.json'), JSON.stringify(v));
}
await browser.close(); await server.close();
if (!stills && !args.includes('--no-encode')) process.exit(spawnSync(process.execPath, [path.join(root, 'scripts', 'encode.mjs')], { stdio: 'inherit' }).status ?? 0);
