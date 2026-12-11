import { transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const ROOT = path.dirname(fileURLToPath(import.meta.url)), DIST = path.join(ROOT, 'dist'), SITE = 'https://labo.lennouille.fr';
const SKIP = new Set(['node_modules', 'dist', 'tests', 'scripts', '.git', 'build.mjs', 'package.json', '.github', '.gitignore', 'Gemfile', 'Gemfile.lock', '_site', '.jekyll-cache', '.DS_Store', 'package-lock.json', 'README.md']);
const PAGES = [['img.html', 'image', 'img', 'Image'], ['colors.html', 'couleur', 'color', 'Couleurs'], ['pdf.html', 'pdf', 'pdf', 'PDF'], ['utils.html', '', 'utils', 'Utilitaires'], ['web.html', '', 'web', 'Web et design'], ['dev.html', '', 'dev', 'Dev']];
const NAMES = { qr: 'qr-code', diff: 'comparateur', format: 'formateur', lorem: 'texte-factice', count: 'compteur', signature: 'signature-email', legal: 'mentions-legales', echelle: 'echelle-typo', clamp: 'px-rem-clamp', seo: 'apercu-seo', grille: 'grille-css', svg: 'optimiseur-svg', banc: 'banc-typo', csv: 'csv-json', redir: 'redirections-301', mdp: 'mots-de-passe', encode: 'encodeurs' };
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const trunc = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
const gitDate = (...p) => { try { const s = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...p], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); return s ? new Date(s) : null; } catch { return null; } };
const hash = b => createHash('sha1').update(b).digest('hex').slice(0, 8);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = path.posix.join(dir, e.name);
    if (!dir && SKIP.has(e.name)) continue;
    e.isDirectory() ? walk(rel, out) : out.push(rel);
  }
  return out;
}

function evalTL(files, key) {
  const ctx = vm.createContext({ document: { querySelector: () => null, querySelectorAll: () => [], addEventListener() { } }, navigator: {}, location: {}, console });
  ctx.window = ctx;
  try { files.forEach(f => vm.runInContext(read(f), ctx, { filename: f })); } catch (e) { return null; }
  return ctx[key] || null;
}

function toolsOf([file, , dir]) {
  const html = read(file), ids = [...html.matchAll(/data-view="([a-z0-9-]+)"/g)].map(m => m[1]).filter(i => i !== 'accueil');
  let TL = null;
  if (['utils', 'web', 'dev'].includes(dir)) { const k = evalTL(['js/utils/kit.js', `js/${dir}/page.js`], 'Kit'); TL = k && k.TL; }
  if (dir === 'color') { const c = evalTL(['js/color/core.js'], 'Colors'); TL = c && c.TL; }
  const rail = Object.fromEntries([...html.matchAll(/title="([^"]+)" href="#([a-z0-9-]+)"/g)].map(m => [m[2], m[1]]));
  const titles = (html.match(/var TITLES = (\{[^}]*\})/) || [])[1]; let T = {}; try { T = titles ? JSON.parse(titles) : {}; } catch (e) { }
  return ids.map(id => {
    const t = TL && TL.find(x => x[0] === id);
    const desc = t ? strip(t[3]) : strip((html.match(new RegExp('id="view-' + id + '"[\\s\\S]*?<p class="MainDesc">([\\s\\S]*?)</p>')) || [])[1] || '');
    const name = t ? t[1] : rail[id] || id;
    const title = T[id] || name + ' — Laboratoire';
    return { id, name, title, desc: desc || `${name} : outil gratuit, dans ton navigateur.` };
  });
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
const files = walk('');
const out = new Map();

for (const f of files) {
  let buf = fs.readFileSync(path.join(ROOT, f));
  if (/\.js$/.test(f) && !/^js\/vendor\//.test(f) && !/\.min\.js$/.test(f) && f !== 'sw.js') buf = Buffer.from((await transform(buf.toString(), { minify: true, loader: 'js', target: 'es2020', legalComments: 'none' })).code);
  else if (/\.css$/.test(f)) buf = Buffer.from((await transform(buf.toString(), { minify: true, loader: 'css' })).code);
  out.set(f, buf);
}
const ver = f => (out.has(f) ? '?v=' + hash(out.get(f)) : '');

async function minHtml(h) {
  const parts = [];
  h = h.replace(/<(script|style)(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, attrs, body) => (/ld\+json|importmap/.test(attrs) || !body.trim() ? m : (parts.push(transform(body, { minify: true, loader: tag === 'script' ? 'js' : 'css' }).then(r => r.code.trim()).catch(() => body)), `<${tag}${attrs}>\u0000${parts.length - 1}\u0000</${tag}>`)));
  const done = await Promise.all(parts);
  return h.replace(/<!--(?!\[if)[\s\S]*?-->/g, '').replace(/\u0000(\d+)\u0000/g, (m, i) => done[+i]);
}
const version = h => h.replace(/(src|href)="((?:js\/|[A-Za-z.-]+\.css)[^"?#]*)"/g, (m, a, p) => (out.has(p) ? `${a}="${p}${ver(p)}"` : m));

const info = PAGES.map(p => ({ file: p[0], prefix: p[1], dir: p[2], label: p[3], tools: toolsOf(p) }));
const count = {}; info.forEach(p => p.tools.forEach(t => { count[t.id] = (count[t.id] || 0) + 1; }));
info.forEach(p => p.tools.forEach(t => { const base = NAMES[t.id] || t.id; t.slug = count[t.id] > 1 && p.prefix ? p.prefix + '-' + base : base; t.page = p.file; t.url = '/' + t.slug + '/'; }));
const slugs = info.flatMap(p => p.tools.map(t => t.slug)); if (new Set(slugs).size !== slugs.length) throw new Error('Slugs en double : ' + slugs.join(', '));

const BUILD = hash(Buffer.concat([...out.entries()].map(([k, v]) => Buffer.concat([Buffer.from(k), v]))));
const pre = [], fallback = {}, dates = new Map();
const sitemap = [`${SITE}/`];
const allLinks = info.flatMap(p => p.tools.map(t => `<li><a href="${t.url}">${esc(t.name)}</a></li>`)).join('');

function variant(page, tool, html) {
  const R = Object.fromEntries(page.tools.map(t => [t.url, t.id]));
  const url = tool ? SITE + tool.url : `${SITE}/${page.file}`;
  const title = tool ? tool.title : null, desc = tool ? trunc(tool.desc, 158) : null;
  let h = html.replace('<head>', '<head>\n  <base href="/">');
  if (tool) {
    h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(desc)}"`)
      .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
      .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
      .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(title)}"`)
      .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(desc)}"`)
      .replace(/(<meta property="og:image:alt" content=")[^"]*"/, `$1${esc(title)}"`)
      .replace(/(<meta name="twitter:title" content=")[^"]*"/, `$1${esc(title)}"`)
      .replace(/(<meta name="twitter:description" content=")[^"]*"/, `$1${esc(desc)}"`)
      .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (m, a, j, c) => { try { const o = JSON.parse(j); o.url = url; o.name = 'LennLabo — ' + tool.name; o.description = desc; return a + JSON.stringify(o) + c; } catch (e) { return m; } })
      .replace(/(<script type="application\/ld\+json">)(\{"@context":"https:\/\/schema\.org","@type":"BreadcrumbList"[\s\S]*?)(<\/script>)/, (m, a, j, c) => a + JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Laboratoire', SITE + '/'], [page.label, `${SITE}/${page.file}`], [tool.name, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }) + c);
  }
  const boot = `<meta name="clean-urls" content="1">\n  <script>window.__PAGE=${JSON.stringify(page.file)};window.__HOME=${JSON.stringify('/' + page.file)};${tool ? `window.__TOOL=${JSON.stringify(tool.id)};` : ''}window.__ROUTES=${JSON.stringify(R)};window.__CRUMBS=${JSON.stringify({ c: page.label, f: '/' + page.file, t: Object.fromEntries(page.tools.map(t => [t.id, t.name])) })};</script>\n  `;
  h = h.replace('<script src="js/route.js', boot + '<script src="js/route.js');
  const seo = `<nav class="sr-only" aria-label="Tous les outils"><ul>${allLinks}</ul></nav>`;
  return version(h.replace('</body>', (tool ? `<section class="sr-only"><h2>${esc(tool.name)}</h2><p>${esc(tool.desc)}</p></section>` : '') + seo + '\n</body>'));
}

for (const page of info) {
  const src = await minHtml(read(page.file));
  const home = variant(page, null, src);
  const pd = gitDate(page.file, 'js/' + page.dir, ...(['utils', 'web', 'dev'].includes(page.dir) ? ['js/utils'] : []));
  dates.set(page.file, pd);
  out.set(page.file, Buffer.from(home)); sitemap.push(`${SITE}/${page.file}`); pre.push('/' + page.file);
  for (const t of page.tools) {
    out.set(`${t.slug}/index.html`, Buffer.from(variant(page, t, src)));
    dates.set(`${t.slug}/index.html`, pd);
    sitemap.push(SITE + t.url); fallback[t.url] = '/' + page.file;
  }
}
const hub = await minHtml(read('index.html'));
dates.set('index.html', gitDate('index.html', ...PAGES.map(p => p[0])));
out.set('index.html', Buffer.from(version(hub))); pre.push('/index.html');

const refs = new Set();
for (const f of ['index.html', ...PAGES.map(p => p[0])]) for (const m of out.get(f).toString().matchAll(/(?:src|href)="((?:js\/|[A-Za-z.-]+\.css|assets\/|fonts\/|manifest)[^"#]*)"/g)) refs.add(m[1]);
refs.forEach(r => { if (/vendor\/|og\.png/.test(r)) return; if (!out.has(r.split('?')[0])) return console.warn('Référence introuvable (ignorée) : ' + r); pre.push('/' + r); });
out.set('sw.js', Buffer.from(out.get('sw.js').toString().replace('__BUILD__', BUILD).replace('PRECACHE = []', 'PRECACHE = ' + JSON.stringify([...new Set(pre)])).replace('FALLBACK = {}', 'FALLBACK = ' + JSON.stringify(fallback))));

for (const [f, b] of out) { const p = path.join(DIST, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); }
for (const [f, d] of dates) if (d) fs.utimesSync(path.join(DIST, f), d, d); // dates Git → <lastmod> du sitemap Jekyll
const raw = files.reduce((n, f) => n + fs.statSync(path.join(ROOT, f)).size, 0), min = [...out.values()].reduce((n, b) => n + b.length, 0);
console.log(`dist/ : ${out.size} fichiers (${sitemap.length - 1} pages), ${(raw / 1024).toFixed(0)} Ko → ${(min / 1024).toFixed(0)} Ko, build ${BUILD}`);
