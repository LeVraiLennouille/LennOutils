(function () {
  'use strict';
  const { $, esc, seg, bindSeg, copy, download, debounce, mk } = Kit;
  const FMT = { apache: ['Apache', '.htaccess', 'text/plain'], nginx: ['Nginx', 'redirections.conf', 'text/plain'], netlify: ['Netlify', '_redirects', 'text/plain'] };
  const EX = 'ancienne-url;nouvelle-url\n/ancien-blog/article-1;/blog/article-1\nhttps://exemple.fr/a-propos.html;/a-propos\n/contact.php;/contact\n/produits/old;https://boutique.exemple.fr/produits';

  mk('redir', `<div class="stage-col">
    <div class="card"><div class="df-in-head"><label for="rd-in">Tableau des redirections</label><button type="button" class="btn btn-ghost" id="rd-ex">Exemple</button></div>
      <textarea class="text-input df-ta" id="rd-in" rows="9" spellcheck="false" placeholder="Une par ligne : ancienne URL ; nouvelle URL&#10;(collez directement deux colonnes d’un tableur)"></textarea>
      <p class="hint">Séparateurs acceptés : tabulation, point‑virgule, espace ou virgule. Les lignes commençant par # sont ignorées.</p></div>
    <div class="card" id="rd-wcard" hidden><div class="df-in-head"><h3 class="lr-h">À vérifier</h3></div><ul class="rd-warn" id="rd-warn"></ul></div>
    <div class="card"><div class="df-in-head"><h3 class="lr-h" id="rd-title">Résultat</h3><span class="hint" id="rd-n"></span></div>
      <textarea class="text-input df-ta" id="rd-out" rows="9" readonly spellcheck="false"></textarea></div></div>
    <div class="controls-col"><div class="card control-card"><h3>Serveur</h3>${seg('rd-fmt', Object.keys(FMT).map(k => [k, FMT[k][0]]), 'apache')}</div>
    <div class="card control-card"><h3>Exporter</h3><div class="df-btns"><button type="button" class="btn btn-ghost btn-block" id="rd-copy">Copier</button><button type="button" class="btn btn-ghost btn-block" id="rd-dl">Télécharger</button></div></div></div>`);

  const host = $('#view-redir'), inp = $('#rd-in', host), out = $('#rd-out', host);
  let fmt = 'apache';

  function clean(s) { return s.trim().replace(/^["']|["']$/g, ''); }
  function parse(text) {
    const rows = [], warn = [], seen = new Map();
    text.split(/\r?\n/).forEach((raw, i) => {
      const l = raw.trim();
      if (!l || /^(#|\/\/)/.test(l)) return;
      let p = l.includes('\t') ? l.split('\t') : l.includes(';') ? l.split(';') : l.split(/\s+/);
      if (p.length < 2 && l.includes(',')) p = l.split(',');
      p = p.map(clean).filter(Boolean);
      if (!rows.length && !seen.size && /^(ancien|old|source|from)[^/]*$/i.test(p[0])) return;
      if (p.length < 2) { warn.push(`Ligne ${i + 1} : il manque l’une des deux URL.`); return; }
      let o = p[0].replace(/^https?:\/\/[^/]+/i, ''), q = '';
      const qi = o.search(/[?#]/);
      if (qi > -1) { q = o.slice(qi); o = o.slice(0, qi); }
      if (!o.startsWith('/')) o = '/' + o;
      let n = p[1];
      if (!/^https?:\/\//i.test(n) && !n.startsWith('/')) n = '/' + n;
      if (q) warn.push(`Ligne ${i + 1} : « ${q} » est ignoré (les règles portent sur le chemin seul).`);
      if (o === n) { warn.push(`Ligne ${i + 1} : l’ancienne et la nouvelle URL sont identiques, ligne ignorée.`); return; }
      if (seen.has(o)) { warn.push(`Ligne ${i + 1} : « ${o} » est déjà redirigée à la ligne ${seen.get(o)}, doublon ignoré.`); return; }
      seen.set(o, i + 1);
      rows.push([o, n]);
    });
    const olds = new Map(rows.map(r => [r[0], r[1]]));
    rows.forEach(r => { if (olds.has(r[1])) warn.push(`Chaîne : ${r[0]} → ${r[1]} → ${olds.get(r[1])}. Pointez directement vers la destination finale.`); });
    return { rows, warn };
  }
  function build(rows, f) {
    if (!rows.length) return '';
    if (f === 'apache') return '# Redirections 301 : à placer dans le .htaccess, à la racine du site\n' + rows.map(r => `Redirect 301 ${r[0]} ${r[1]}`).join('\n') + '\n';
    if (f === 'nginx') return '# Redirections 301 : à inclure dans le bloc server { … }\n' + rows.map(r => `location = ${r[0]} { return 301 ${r[1]}; }`).join('\n') + '\n';
    return '# Fichier _redirects, à la racine du dossier publié\n' + rows.map(r => `${r[0]}  ${r[1]}  301`).join('\n') + '\n';
  }
  function render() {
    const { rows, warn } = parse(inp.value);
    out.value = build(rows, fmt);
    $('#rd-n', host).textContent = rows.length ? rows.length + (rows.length > 1 ? ' redirections' : ' redirection') : '';
    $('#rd-title', host).textContent = 'Résultat ' + FMT[fmt][0] + ' (' + FMT[fmt][1] + ')';
    $('#rd-wcard', host).hidden = !warn.length;
    $('#rd-warn', host).innerHTML = warn.map(w => `<li>${esc(w)}</li>`).join('');
  }
  bindSeg('rd-fmt', v => { fmt = v; render(); });
  inp.addEventListener('input', debounce(render, 120));
  $('#rd-ex', host).addEventListener('click', () => { inp.value = EX; render(); });
  $('#rd-copy', host).addEventListener('click', () => out.value ? copy(out.value, 'Règles copiées') : Kit.toast('Rien à copier.'));
  $('#rd-dl', host).addEventListener('click', () => out.value ? download(FMT[fmt][1], out.value, FMT[fmt][2] + ';charset=utf-8') : Kit.toast('Rien à télécharger.'));
  render();
  window.RedirCore = { parse, build };
})();
