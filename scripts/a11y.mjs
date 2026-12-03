import { chromium } from 'playwright';
import { serve } from './serve.mjs';
import fs from 'node:fs';
const root = process.argv[2] || 'dist', PORT = 8241, B = `http://localhost:${PORT}`;
const srv = await serve(root, PORT);
const urls = ['/index.html', ...[...fs.readFileSync(root + '/sitemap.xml', 'utf8').matchAll(/<loc>[^<]*?(\/[a-z0-9-]+\/)<\/loc>/g)].map(m => m[1])];
const br = await chromium.launch();

const audit = () => {
  const out = [], vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden],.sr-only,[aria-hidden="true"]'); };
  const name = el => (el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') && [...el.getAttribute('aria-labelledby').split(' ')].map(i => document.getElementById(i)?.textContent).join(' ')) || el.innerText || el.textContent || el.getAttribute('title') || el.querySelector('img[alt]')?.alt || el.querySelector('svg title')?.textContent || '').trim();
  const sel = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '');
  const add = (rule, el, extra) => out.push({ rule, el: sel(el), extra: extra || '' });
  if (!document.documentElement.lang) add('html-lang', document.documentElement);
  if (!document.title.trim()) add('document-title', document.documentElement);
  const mains = [...document.querySelectorAll('main')].filter(vis);
  if (mains.length !== 1) add('main-landmark', document.body, mains.length + ' main visibles');
  const h1 = [...document.querySelectorAll('h1')].filter(vis);
  if (h1.length !== 1) add('h1-unique', document.body, h1.length + ' h1 visibles');
  document.querySelectorAll('input,select,textarea').forEach(el => {
    if (!vis(el) || /^(hidden|file)$/.test(el.type) && !el.id) return;
    const lab = el.labels && el.labels.length ? [...el.labels].map(l => l.textContent).join('').trim() : '';
    if (!lab && !name(el) && !el.getAttribute('title') && !el.getAttribute('placeholder')) add('champ-sans-nom', el, el.type);
  });
  document.querySelectorAll('button,a[href],[role=button]').forEach(el => { if (vis(el) && !name(el)) add('bouton-ou-lien-sans-nom', el); });
  document.querySelectorAll('img').forEach(el => { if (vis(el) && !el.hasAttribute('alt')) add('image-sans-alt', el); });
  const ids = {}; document.querySelectorAll('[id]').forEach(el => { ids[el.id] = (ids[el.id] || 0) + 1; });
  Object.keys(ids).filter(i => ids[i] > 1).forEach(i => add('id-duplique', document.getElementById(i), i));
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const bgOf = el => { let bg = { r: 255, g: 255, b: 255, a: 0 }, layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = parse(s.backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } } let base = { r: 255, g: 255, b: 255 }; for (let i = layers.length - 1; i >= 0; i--) { const c = layers[i]; base = { r: c.r * c.a + base.r * (1 - c.a), g: c.g * c.a + base.g * (1 - c.a), b: c.b * c.a + base.b * (1 - c.a) }; } return base; };
  const seen = new Set();
  document.querySelectorAll('main:not([hidden]) *, .rail *').forEach(el => {
    if (!vis(el) || ![...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return;
    const s = getComputedStyle(el), fg = parse(s.color), bg = bgOf(el); if (!fg || !bg) return;
    const a = fg.a, f = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
    const l1 = lum(f), l2 = lum(bg), ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05), px = parseFloat(s.fontSize), big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700), min = big ? 3 : 4.5;
    if (ratio < min) { const k = sel(el) + '|' + s.color; if (!seen.has(k)) { seen.add(k); add('contraste', el, ratio.toFixed(2) + ' (min ' + min + ') ' + s.color + ' sur rgb(' + [bg.r, bg.g, bg.b].map(Math.round) + ') "' + el.textContent.trim().slice(0, 30) + '"'); } }
  });
  return out;
};

const total = {}, detail = {};
for (const scheme of ['light', 'dark']) {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
  for (const u of urls) {
    const p = await ctx.newPage(); await p.goto(B + u).catch(() => { }); await p.waitForTimeout(450);
    const r = await p.evaluate(audit);
    r.forEach(x => { const k = x.rule + ' | ' + x.el + ' | ' + scheme; total[x.rule] = (total[x.rule] || 0) + 1; (detail[k] ||= { n: 0, extra: x.extra, urls: [] }).n++; if (detail[k].urls.length < 3) detail[k].urls.push(u); });
    await p.close();
  }
  await ctx.close();
}
await br.close(); srv.close();
console.log('Pages auditées :', urls.length, '× 2 thèmes');
console.log('Totaux par règle :', JSON.stringify(total));
Object.entries(detail).sort((a, b) => b[1].n - a[1].n).slice(0, 40).forEach(([k, v]) => console.log(String(v.n).padStart(3), k, '|', v.extra, '|', v.urls.join(' ')));
process.exit(Object.keys(total).length ? 1 : 0);
