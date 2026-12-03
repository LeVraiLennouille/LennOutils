import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

execFileSync('node', ['build.mjs'], { stdio: 'pipe' });
const read = f => fs.readFileSync('dist/' + f, 'utf8');

test('Build : une URL propre par outil, avec titre et canonical dédiés', () => {
  const h = read('qr-code/index.html');
  assert.match(h, /<link rel="canonical" href="https:\/\/outils\.lennouille\.fr\/qr-code\/"/);
  assert.match(h, /window\.__TOOL="qr"/);
  assert.match(h, /<base href="\/">/);
});
test('Build : tous les titres des pages sont uniques', () => {
  const titles = new Map();
  for (const d of fs.readdirSync('dist', { withFileTypes: true }).filter(e => e.isDirectory())) {
    const f = `dist/${d.name}/index.html`;
    if (!fs.existsSync(f)) continue;
    const t = fs.readFileSync(f, 'utf8').match(/<title>([\s\S]*?)<\/title>/)[1];
    assert.ok(!titles.has(t), `titre en double : ${t} (${d.name} et ${titles.get(t)})`);
    titles.set(t, d.name);
  }
  assert.ok(titles.size >= 40);
});
test('Build : le sitemap liste les outils et le service worker est versionné', () => {
  const s = read('sitemap.xml');
  ['/qr-code/', '/regex/', '/redirections-301/', '/pdf-compresser/', '/image-compresser/'].forEach(u => assert.ok(s.includes(u), u));
  const sw = read('sw.js');
  assert.ok(!sw.includes('__BUILD__') && sw.includes('"/utils.html"'));
});
test('Build : les scripts sont minifiés et versionnés', () => {
  assert.match(read('utils.html'), /src="js\/common\.js\?v=[0-9a-f]{8}"/);
  assert.ok(fs.statSync('dist/js/common.js').size < fs.statSync('js/common.js').size);
});
