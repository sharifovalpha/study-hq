// Mux output/frames/*.png + the song excerpt → output/nn_short_1080x1920_60fps.mp4
// The music starts MUSIC.offset seconds into the song, with a short fade-in/out, normalised to −14 LUFS.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SFX_VOLUME_DB = -9; // sound effects under the music (more negative = quieter)
import { MUSIC, VIDEO } from '../src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const song = path.join('public', 'audio', 'music.mp3');
if (!fs.existsSync(path.join(root, song))) { console.error('Put the song at public/audio/music.mp3 first.'); process.exit(1); }
const gen = spawnSync(process.execPath, [path.join(root, 'scripts', 'sfx.mjs')], { stdio: 'inherit', cwd: root });
if (gen.status !== 0) process.exit(1);
const D = VIDEO.duration, outFile = 'output/nn_short_1080x1920_60fps.mp4';
const graph = `[1:a]atrim=start=${MUSIC.offset}:duration=${D},asetpts=PTS-STARTPTS,aresample=48000,` +
  `afade=t=in:d=${MUSIC.fadeIn},afade=t=out:st=${(D - MUSIC.fadeOut).toFixed(3)}:d=${MUSIC.fadeOut}[mu];` +
  `[2:a]aresample=48000,volume=${SFX_VOLUME_DB}dB[fx];[mu][fx]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
const ff = ['-y', '-framerate', String(VIDEO.fps), '-i', 'output/frames/frame_%05d.png', '-i', song, '-i', 'audio/sfx.wav',
  '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-r', String(VIDEO.fps), '-t', String(D), '-movflags', '+faststart', outFile];
const cmd = 'ffmpeg ' + ff.map((a) => (/[\s%;[\]]/.test(a) ? `"${a}"` : a)).join(' ');
fs.writeFileSync(path.join(root, 'output', 'ffmpeg_command.txt'), cmd + '\n');
console.log(cmd);
const r = spawnSync('ffmpeg', ff, { cwd: root, stdio: 'inherit' });
if (r.error) { console.error('ffmpeg not found. Install it (see README).'); process.exit(1); }
if (r.status === 0) console.log(`\nDone → ${outFile}`);
process.exit(r.status ?? 1);
