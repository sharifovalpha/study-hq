// output/frames + the matching slice of the narration → output/rotation_<section>.mp4
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { BUILD, VIDEO } from '../src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = JSON.parse(fs.readFileSync(path.join(root, 'output', 'range.json'), 'utf8'));
const D = v.frames / v.fps, out = `output/rotation_${BUILD.section}.mp4`;
const ff = ['-y', '-framerate', String(VIDEO.fps), '-i', 'output/frames/frame_%05d.png', '-i', 'audio/narration.mp3',
  '-filter_complex', `[1:a]atrim=start=${v.from}:duration=${D},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.3,afade=t=out:st=${(D - 0.5).toFixed(2)}:d=0.5,loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', D.toFixed(3), '-movflags', '+faststart', out];
const r = spawnSync('ffmpeg', ff, { cwd: root, stdio: 'inherit' });
if (r.status === 0) console.log('Done →', out);
process.exit(r.status ?? 1);
