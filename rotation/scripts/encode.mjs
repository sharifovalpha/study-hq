// output/video.mp4 + the matching slice of the narration + sound effects → output/rotation_<name>.mp4
// The effects are ducked under the voice (sidechain compressor), then everything is normalised.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const v = JSON.parse(fs.readFileSync(path.join(root, 'output', 'range.json'), 'utf8'));
spawnSync(process.execPath, [path.join(root, 'scripts', 'sfx.mjs')], { stdio: 'inherit' });
const D = v.frames / v.fps, out = `output/rotation_${v.name || 'all'}.mp4`;
const ff = ['-y', '-i', 'output/video.mp4', '-i', 'audio/narration.mp3', '-i', 'audio/sfx.wav',
  '-filter_complex',
  `[1:a]atrim=start=${v.from}:duration=${D},asetpts=PTS-STARTPTS,aresample=48000,afade=t=in:d=0.3,afade=t=out:st=${(D - 0.5).toFixed(2)}:d=0.5,asplit=2[voice][sc];` +
  `[2:a]aresample=48000,volume=0.9[fx];[fx][sc]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=350[fxd];` +
  `[voice][fxd]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
  '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', D.toFixed(3), '-movflags', '+faststart', out];
const r = spawnSync('ffmpeg', ff, { cwd: root, stdio: 'inherit' });
if (r.status === 0) console.log('Done →', out);
process.exit(r.status ?? 1);
