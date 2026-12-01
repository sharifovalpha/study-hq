// Mux output/frames/*.png + audio → output/steam_locomotive_1080x1920_60fps.mp4
// Audio = narration (audio/narration.mp3 or .wav, optional) + generated machine sounds
// (audio/sfx.wav, rebuilt here every time). The sounds sit under the voice and duck
// automatically while you speak; the final mix is normalised to about −14 LUFS.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SFX_VOLUME_DB = -2; // machine sounds relative to their normalised level (more negative = quieter)

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const gen = spawnSync(process.execPath, [path.join(root, 'scripts', 'sfx.mjs')], { stdio: 'inherit', cwd: root });
if (gen.status !== 0) process.exit(gen.status ?? 1);

const voice = ['audio/narration.mp3', 'audio/narration.wav'].find((f) => fs.existsSync(path.join(root, f)));
const outFile = 'output/steam_locomotive_1080x1920_60fps.mp4';
const inputs = ['-framerate', '60', '-i', 'output/frames/frame_%05d.png', '-i', 'audio/sfx.wav', ...(voice ? ['-i', voice] : [])];
const graph = voice
  ? `[1:a]volume=${SFX_VOLUME_DB}dB[fx];` +
    '[2:a]aresample=48000,apad,atrim=0:40,asplit=2[vo][key];' +
    '[fx][key]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=400[fxd];' +
    '[vo][fxd]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]'
  : `[1:a]volume=${SFX_VOLUME_DB}dB,loudnorm=I=-16:TP=-1.5:LRA=11[a]`;
const ff = [
  '-y', ...inputs, '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-r', '60', '-t', '40', '-movflags', '+faststart', outFile,
];
const cmd = 'ffmpeg ' + ff.map((a) => (/[\s%;[\]]/.test(a) ? `"${a}"` : a)).join(' ');
fs.mkdirSync(path.join(root, 'output'), { recursive: true });
fs.writeFileSync(path.join(root, 'output', 'ffmpeg_command.txt'), cmd + '\n');
console.log(voice ? `Narration: ${voice} + machine sounds` : 'No narration found in audio/: machine sounds only');
console.log(cmd);
const r = spawnSync('ffmpeg', ff, { cwd: root, stdio: 'inherit' });
if (r.error) { console.error('ffmpeg not found. Install it (see README), then run: npm run encode'); process.exit(1); }
if (r.status === 0) console.log(`\nDone → ${outFile}`);
process.exit(r.status ?? 1);
