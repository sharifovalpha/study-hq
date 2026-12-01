// Deterministic frame-by-frame export: t = 0 … 40 s at 60 fps → output/frames/frame_00000.png …
// Usage:
//   node scripts/render.mjs                 full render (2400 frames), then encodes the MP4
//   node scripts/render.mjs --stills        a few stills to output/stills/ (quick check)
//   node scripts/render.mjs --from 900 --to 1200   only a frame range (resume / re-render)
//   node scripts/render.mjs --no-encode     PNGs only
import { createServer } from 'vite';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const stills = args.includes('--stills');
const times = (opt('--times', '') || '').split(',').filter(Boolean).map(Number);

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: false } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'],
});
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
page.on('pageerror', (e) => console.error('[page error]', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('[console]', m.text()); });
await page.goto(`${url}?render=1`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const video = await page.evaluate(() => window.__video);

const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

if (args.includes('--cover')) {
  // Cover settings: frame time, title lines [text, pixel scale, colour], top of the title block.
  const t = Number(opt('--t', 14.6));
  const lines = [['HOW A STEAM', 12, '#ffffff'], ['ENGINE WORKS', 12, '#ffffff'], ['IN 40 SECONDS', 7, '#ffd36e']];
  const png = await page.evaluate(([tt, l, y]) => window.__renderCover(tt, l, y), [t, lines, Number(opt('--y', 1330))]);
  save(path.join(root, 'output', 'cover.png'), png);
  console.log('cover → output/cover.png');
} else if (stills || times.length) {
  const dir = path.join(root, 'output', 'stills');
  fs.mkdirSync(dir, { recursive: true });
  const list = times.length ? times : [0, 3, 9, 13.5, 16.8, 18.9, 21.2, 23.3, 27, 31, 33, 36.5, 39.98];
  for (const t of list) {
    const png = await page.evaluate((tt) => window.__renderTime(tt), t);
    const f = path.join(dir, `still_${t.toFixed(2).padStart(5, '0')}s.png`);
    save(f, png);
    console.log('still', f);
  }
} else {
  const dir = path.join(root, 'output', 'frames');
  fs.mkdirSync(dir, { recursive: true });
  const from = Number(opt('--from', 0)), to = Number(opt('--to', video.frames - 1));
  const t0 = Date.now();
  for (let i = from; i <= to; i++) {
    const png = await page.evaluate((n) => window.__renderFrame(n), i);
    save(path.join(dir, `frame_${String(i).padStart(5, '0')}.png`), png);
    if (i % 60 === 0 || i === to) {
      const done = i - from + 1, per = (Date.now() - t0) / done / 1000;
      console.log(`frame ${i}/${to}  (${per.toFixed(2)} s/frame, ~${Math.round(per * (to - i) / 60)} min left)`);
    }
  }
}
await browser.close();
await server.close();
if (!stills && !times.length && !args.includes('--cover') && !args.includes('--no-encode')) {
  const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'encode.mjs')], { stdio: 'inherit' });
  process.exit(r.status ?? 0);
}
