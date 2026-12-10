// Finds when each cue phrase is spoken (word timings from Whisper in data/words.json)
// → data/cues.json. Cues are searched in order, so each phrase only needs to be unique
// after the previous one. Edit src/cueList.js to add or move cues.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUES } from '../src/cueList.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const words = JSON.parse(fs.readFileSync(path.join(root, 'data', fs.existsSync(path.join(root, 'data', 'words.json')) ? 'words.json' : 'words_00.json'), 'utf8'));
const norm = (s) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const W = words.map(([w, a, b]) => ({ w: norm(w), a, b })).filter((x) => x.w);
// fuzzy word match: same first 4 letters (Whisper sometimes mangles endings)
const same = (x, y) => x === y || (x.length >= 4 && y.length >= 4 && x.slice(0, 4) === y.slice(0, 4));

const out = {}; let from = 0, missing = 0;
for (const [section, list] of Object.entries(CUES)) {
  for (const [name, phrase, opt = {}] of list) {
    if (!phrase) { out[`${section}.${name}`] = opt.at; continue; } // fixed time, no search
    const p = phrase.split(/\s+/).map(norm).filter(Boolean);
    let hit = -1;
    for (let i = from; i <= W.length - p.length && hit < 0; i++) if (p.every((q, k) => same(W[i + k].w, q))) hit = i;
    if (hit < 0) { console.warn(`  ! ${section}/${name}: "${phrase}" not found`); missing++; continue; }
    const k = hit + (opt.word ?? 0), at = opt.at ?? (opt.end ? W[hit + p.length - 1].b : W[k].a);
    out[`${section}.${name}`] = +at.toFixed(2);
    from = hit + 1;
  }
}
fs.writeFileSync(path.join(root, 'data', 'cues.json'), JSON.stringify(out, null, 1));
console.log(`cues: ${Object.keys(out).length} found, ${missing} missing`);
for (const [k, v] of Object.entries(out)) console.log(v.toFixed(2).padStart(7), k);
