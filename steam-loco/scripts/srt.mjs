// Build youtube/captions_en.srt from src/captions.js (same timings as the burned-in captions).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAPTION_CHUNKS } from '../src/captions.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ts = (s) => {
  const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
let capNext = true;
const cues = CAPTION_CHUNKS.map((words, i) => {
  const text = words.map(([w]) => {
    let s = w.toLowerCase();
    if (capNext) s = s[0].toUpperCase() + s.slice(1);
    capNext = /[.?!]$/.test(w);
    return s;
  }).join(' ');
  const start = words[0][1], next = CAPTION_CHUNKS[i + 1]?.[0][1] ?? Infinity;
  const end = Math.min(next, words[words.length - 1][2] + 0.35);
  return `${i + 1}\n${ts(start)} --> ${ts(end)}\n${text}\n`;
});
fs.mkdirSync(path.join(root, 'youtube'), { recursive: true });
fs.writeFileSync(path.join(root, 'youtube', 'captions_en.srt'), cues.join('\n'));
console.log(`Wrote youtube/captions_en.srt (${cues.length} cues)`);
