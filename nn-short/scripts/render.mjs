// Deterministic frame-by-frame export: t = 0 … 42.5 s at 60 fps → output/frames/frame_00000.png …
// Usage:
//   node scripts/render.mjs                 full render (2550 frames), then encodes the MP4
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
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
page.on('pageerror', (e) => console.error('[page error]', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.error('[console]', m.text()); });
await page.goto(`${url}?render=1`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const video = await page.evaluate(() => window.__video);

const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

if (args.includes('--cover')) {
  // Cover = the network frame (0:15) with a big title on top. Edit the text/positions here.
  const t = Number(opt('--t', 15.2));
  const cover = {
    top: [['How AI', '500 128px Newsreader', '#f4f7ff', 250], ['learns', 'italic 500 150px Newsreader', '#ffd36e', 395]],
    bottom: [['from 3 numbers to', '500 64px Newsreader', '#f4f7ff', 1270], ['175 billion', 'italic 600 96px Newsreader', '#ffd36e', 1380]],
  };
  const png = await page.evaluate(([tt, o]) => window.__renderCover(tt, o), [t, cover]);
  save(path.join(root, 'output', 'cover.png'), png);
  console.log('cover → output/cover.png');
} else if (stills || times.length) {
  const dir = path.join(root, 'output', 'stills');
  fs.mkdirSync(dir, { recursive: true });
  const list = times.length ? times : [2.8, 6.9, 11.6, 15.6, 19.9, 22.0, 25.0, 28.9, 33.5, 37.9, 40.6, 45.5, 50.5, 53.5, 57.5];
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
