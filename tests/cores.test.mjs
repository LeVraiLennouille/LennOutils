import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const qr = require('../js/utils/qrcore.js'), diff = require('../js/utils/diffcore.js'), fmt = require('../js/utils/fmtcore.js');
const js = require('../js/utils/jscore.js'), html = require('../js/utils/htmlcore.js'), csv = require('../js/dev/csvcore.js'), count = require('../js/utils/countcore.js');

test('QR : matrice carrée de taille 17 + 4 × version', () => {
  const m = qr.encodeText('https://lennouille.fr');
  assert.equal(m.size, 17 + 4 * m.version);
  assert.equal(m.modules.length, m.size);
  assert.ok(m.modules.every(r => r.length === m.size));
});
test('QR : un texte plus long donne une version supérieure', () => {
  assert.ok(qr.encodeText('x'.repeat(300)).version > qr.encodeText('x').version);
});
test('QR : le SVG exporté est bien formé', () => {
  const svg = qr.toSVG(qr.encodeText('test'), {});
  assert.match(svg, /^<svg[\s\S]*<\/svg>\s*$/);
});
test('QR : un texte trop long est refusé', () => {
  assert.throws(() => qr.encodeText('x'.repeat(10000)));
});

test('Diff : détecte une ligne modifiée', () => {
  const r = diff.diff('a\nb\nc', 'a\nB\nc');
  assert.equal(r.identical, false);
  assert.deepEqual([r.stats.add, r.stats.del, r.stats.same], [1, 1, 2]);
});
test('Diff : deux textes identiques', () => {
  const r = diff.diff('x\ny', 'x\ny');
  assert.equal(r.identical, true);
  assert.equal(diff.unified(r, 3, 'a.txt', 'b.txt'), '');
});
test('Diff : le patch unifié porte les noms de fichiers', () => {
  const r = diff.diff('a\nb\nc', 'a\nB\nc');
  const p = diff.unified(r, 3, 'a.txt', 'b.txt');
  assert.match(p, /^--- a\.txt\n\+\+\+ b\.txt\n@@ /);
  assert.match(p, /\n-b\n\+B\n/);
});

test('Formateur JSON : indentation et minification', () => {
  assert.equal(fmt.json.format('{"a":[1,2],"b":{}}'), '{\n  "a": [\n    1,\n    2\n  ],\n  "b": {}\n}\n');
  assert.equal(fmt.json.minify('{ "a": 1 }'), '{"a":1}');
});
test('Formateur JSON : erreur localisée en français', () => {
  assert.throws(() => fmt.json.validate('{a:1}'), e => e.line === 1 && e.col === 2 && /Caractère inattendu/.test(e.message));
});
test('Formateur CSS : mise en forme et minification', () => {
  assert.equal(fmt.css.format('a{color:red;b:c}'), 'a {\n  color: red;\n  b: c;\n}\n');
  assert.equal(fmt.css.minify('a { color : red ; }'), 'a{color:red}');
});
test('Formateur JS : minification et indentation', () => {
  assert.equal(js.minify('function a ( b ) { return  b + 1 ; }'), 'function a(b){return b+1;}');
  assert.match(js.beautify('function a(b){return b+1}'), /^function a\(b\) \{\n {2}return b \+ 1\n\}\n$/);
});
test('Formateur HTML : minifier réduit le poids sans perdre le contenu', () => {
  const src = '<div>\n  <p>Bonjour   le monde</p>\n</div>\n';
  const min = html.minify(src);
  assert.ok(min.length < src.length);
  assert.match(min, /Bonjour le monde/);
});

test('CSV : guillemets et séparateur interne', () => {
  assert.deepEqual(csv.parseDelimited('a;b\n1;"x;y"', ';').rows, [['a', 'b'], ['1', 'x;y']]);
});
test('CSV : détection du séparateur et du format', () => {
  assert.equal(csv.detectDelimiter('a;b\n1;2'), ';');
  assert.equal(csv.detectFormat('a,b\n1,2'), 'csv');
  assert.equal(csv.detectFormat('[{"a":1}]'), 'json');
});
test('CSV : conversion en tableau depuis un texte', () => {
  assert.ok(csv.toTable('a,b\n1,2'));
});

test('Compteur : mots et phrases', () => {
  const a = count.analyze('Bonjour le monde. Ceci est un test.');
  assert.equal(a.words, 7);
  assert.equal(a.sentences, 2);
});
