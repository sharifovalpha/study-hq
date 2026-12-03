// Typesets every equation with MathJax (TeX → SVG, glyphs as paths) into public/eq/.
// Colour is baked in: Claude orange by default; \gold{...} marks a highlighted part.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mathjax } from 'mathjax-full/js/mathjax.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { SVG } from 'mathjax-full/js/output/svg.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { RegisterHTMLHandler } from 'mathjax-full/js/handlers/html.js';
import { AllPackages } from 'mathjax-full/js/input/tex/AllPackages.js';
import { EQUATIONS, COLORS } from '../src/config.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document('', {
  InputJax: new TeX({ packages: AllPackages, macros: { gold: ['{\\color{' + COLORS.gold + '}{#1}}', 1] } }),
  OutputJax: new SVG({ fontCache: 'none' }),
});
const dir = path.join(root, 'public', 'eq');
fs.mkdirSync(dir, { recursive: true });
const manifest = {};
for (const [id, tex] of Object.entries(EQUATIONS)) {
  const node = doc.convert(tex, { display: true });
  let svg = adaptor.innerHTML(node);
  svg = svg.replace(/currentColor/g, COLORS.eq).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  const w = parseFloat(svg.match(/width="([\d.]+)ex"/)[1]), h = parseFloat(svg.match(/height="([\d.]+)ex"/)[1]);
  const va = parseFloat((svg.match(/vertical-align: ([-\d.]+)ex/) || [0, 0])[1]);
  fs.writeFileSync(path.join(dir, id + '.svg'), svg);
  manifest[id] = { w, h, va };
}
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log('equations:', Object.keys(manifest).join(', '));
