// Thumbnail → youtube/cover_1280x720.jpg (+ full-size PNG)
import { createServer } from 'vite';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.copyFileSync(path.join(root, 'data', 'cues.json'), path.join(root, 'public', 'cues.json'));
const server = await createServer({ root, logLevel: 'error', server: { port: 5301 } }); await server.listen();
const browser = await chromium.launch(); const page = await browser.newPage();
page.on('pageerror', (e) => console.error('[page error]', e.message));
await page.goto(`${server.resolvedUrls.local[0]}?render=1&cover=1`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
const d = await page.evaluate(() => window.__cover);
const png = path.join(root, 'youtube', 'cover_1920x1080.png');
fs.writeFileSync(png, Buffer.from(d.split(',')[1], 'base64'));
spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '2', path.join(root, 'youtube', 'cover_1280x720.jpg')], { stdio: 'inherit' });
await browser.close(); await server.close(); console.log('cover done');
