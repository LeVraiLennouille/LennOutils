import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), CDN = 'https://cdn.jsdelivr.net/npm/', LOCAL = 'js/vendor/npm/';
const file = path.join(ROOT, 'js/common.js');
let src = fs.readFileSync(file, 'utf8');
const SKIP = /^tesseract/;
const wanted = [...new Set([...src.matchAll(/CDN\+'([^']+)'/g)].map(m => m[1]))].filter(p => !SKIP.test(p));

let ok = 0;
for (const p of wanted) {
  const dest = path.join(ROOT, LOCAL, p);
  if (!fs.existsSync(dest)) {
    const r = await fetch(CDN + p);
    if (!r.ok) { console.warn('Échec (' + r.status + ') : ' + p); continue; }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  }
  src = src.split(`CDN+'${p}'`).join(`VND+'${p}'`);
  ok++; console.log('OK  ' + p);
}
if (!/const VND=/.test(src)) src = src.replace(/const CDN='https:\/\/cdn\.jsdelivr\.net\/npm\/'/, `const VND='${LOCAL}',CDN='${CDN}'`);
fs.writeFileSync(file, src);
console.log(`${ok}/${wanted.length} bibliothèques hébergées dans ${LOCAL}. Lancez « npm run build » pour les inclure. Tesseract (OCR) reste chargé depuis le CDN.`);
