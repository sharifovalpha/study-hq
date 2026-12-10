// TeX → SVG (glyphs as paths) into public/eq/, one file per [id, tex, colour].
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { COLORS } from '../src/config.js';
import { EQS, LIN } from '../src/eqList.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const adaptor = liteAdaptor(); RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', { InputJax: new TeX({ packages: AllPackages }), OutputJax: new SVG({ fontCache: 'none' }) });

// linear quantities in pale blue, rotational ones in Claude orange
const PAIRS = [
  ['s', '\\theta'], ['v', '\\omega'], ['a', '\\alpha'], ['m', 'I'], ['F', '\\tau'],
  ['F = ma', '\\tau = I\\alpha'], ['W = Fs', 'W = \\tau\\,\\theta'], ['P = Fv', 'P = \\tau\\,\\omega'],
  ['E_k = \\tfrac{1}{2} m v^2', 'E_k = \\tfrac{1}{2} I \\omega^2'], ['p = mv', 'L = I\\omega'],
];
const LIST = [];
PAIRS.forEach(([l, r], i) => { LIST.push([`lin${i}`, l, COLORS.lin], [`rot${i}`, r, COLORS.eq]); });
LIST.push(['arc', 's = r\\theta', COLORS.eq]);
for (const [id, tex] of Object.entries(EQS)) LIST.push([id, tex, LIN.includes(id) ? COLORS.lin : COLORS.eq]);

const dir = path.join(root, 'public', 'eq'); fs.mkdirSync(dir, { recursive: true });
const manifest = {};
for (const [id, tex, color] of LIST) {
  let svg = adaptor.innerHTML(doc.convert(tex, { display: true }));
  svg = svg.replace(/currentColor/g, color).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  const w = parseFloat(svg.match(/width="([\d.]+)ex"/)[1]), h = parseFloat(svg.match(/height="([\d.]+)ex"/)[1]);
  fs.writeFileSync(path.join(dir, id + '.svg'), svg);
  manifest[id] = { w, h, tex };
}
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log('equations:', Object.keys(manifest).length);
