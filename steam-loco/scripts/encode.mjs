// Mux output/frames/*.png (+ audio/narration.mp3 or .wav if present) → output/steam_locomotive_1080x1920_60fps.mp4
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audio = ['audio/narration.mp3', 'audio/narration.wav'].find((f) => fs.existsSync(path.join(root, f)));
const outFile = 'output/steam_locomotive_1080x1920_60fps.mp4';
const ff = [
  '-y', '-framerate', '60', '-i', 'output/frames/frame_%05d.png',
  ...(audio ? ['-i', audio] : []),
  '-map', '0:v', ...(audio ? ['-map', '1:a', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,apad', '-c:a', 'aac', '-b:a', '192k'] : []),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p',
  '-r', '60', '-t', '40', '-movflags', '+faststart', outFile,
];
const cmd = 'ffmpeg ' + ff.map((a) => (/[\s%]/.test(a) ? `"${a}"` : a)).join(' ');
fs.mkdirSync(path.join(root, 'output'), { recursive: true });
fs.writeFileSync(path.join(root, 'output', 'ffmpeg_command.txt'), cmd + '\n');
console.log(audio ? `Audio: ${audio}` : 'No narration found in audio/: encoding silent video');
console.log(cmd);
const r = spawnSync('ffmpeg', ff, { cwd: root, stdio: 'inherit' });
if (r.error) { console.error('ffmpeg not found. Install it (see README), then run: npm run encode'); process.exit(1); }
if (r.status === 0) console.log(`\nDone → ${outFile}`);
process.exit(r.status ?? 1);
