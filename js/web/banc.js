(function () {
  'use strict';
  const { $, esc, seg, bindSeg, rng, bindRng, copy, mk, debounce } = Kit;

  const FONTS = {
    sans: ['Sans‑serif', 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
    serif: ['Serif', 'Georgia, "Times New Roman", serif'],
    mono: ['Mono', 'ui-monospace, Menlo, Consolas, monospace'],
    syne: ['Syne', 'Syne, system-ui, sans-serif']
  };
  const SAMPLE = 'La typographie est la voix silencieuse d’une page. Une taille trop petite fatigue l’œil, un interligne trop serré rend les lignes difficiles à suivre, et une colonne trop large oblige le lecteur à chercher le début de la ligne suivante. Réglez les curseurs, observez le nombre de caractères par ligne et trouvez l’équilibre qui rend votre texte agréable à lire, sur mobile comme sur grand écran.';

  mk('banc', `<div class="stage-col">
    <div class="card"><div class="df-in-head"><h3 class="lr-h">Aperçu</h3><span class="hint" id="bc-info"></span></div>
      <div class="bc-gauge" aria-hidden="true"><span class="bc-zone"></span><i id="bc-mark"></i></div>
      <p class="bc-verdict" id="bc-verdict" role="status"></p>
      <div class="bc-wrap"><div class="bc-pv" id="bc-pv"></div></div></div>
    <div class="card"><div class="df-in-head"><label for="bc-text">Texte d’essai</label></div>
      <textarea class="text-input df-ta" id="bc-text" spellcheck="false" rows="4"></textarea></div>
    <div class="card"><div class="df-in-head"><h3 class="lr-h">CSS</h3><button type="button" class="btn btn-ghost" id="bc-copy">Copier</button></div>
      <pre class="bc-css" id="bc-css"></pre></div></div>
    <div class="controls-col"><div class="card control-card"><h3>Police</h3>${seg('bc-font', Object.keys(FONTS).map(k => [k, FONTS[k][0]]), 'sans')}</div>
    <div class="card control-card"><h3>Réglages</h3>${rng('bc-size', 'Taille', 12, 36, 18, ' px')}${rng('bc-lh', 'Interligne (×100)', 100, 220, 150)}${rng('bc-wt', 'Graisse', 100, 900, 400)}${rng('bc-ls', 'Approche (centièmes d’em)', -5, 20, 0)}${rng('bc-w', 'Largeur de colonne', 200, 900, 560, ' px')}</div></div>`);

  const host = $('#view-banc'), pv = $('#bc-pv', host), txt = $('#bc-text', host);
  txt.value = SAMPLE;
  $('#bc-wt', host).step = 100;
  const S = { font: 'sans', size: 18, lh: 150, wt: 400, ls: 0, w: 560 };

  function lineCounts(el) {
    const n = el.firstChild;
    if (!n || n.nodeType !== 3) return [];
    const t = n.textContent, r = document.createRange(), out = [];
    let top = null, c = 0;
    for (let i = 0; i < t.length; i++) {
      r.setStart(n, i); r.setEnd(n, i + 1);
      const rc = r.getClientRects()[0];
      if (!rc) continue;
      if (top === null || Math.abs(rc.top - top) > 2) { if (top !== null) out.push(c); top = rc.top; c = 0; }
      c++;
    }
    out.push(c);
    return out;
  }

  function render() {
    pv.style.cssText = `font-family:${FONTS[S.font][1]};font-size:${S.size}px;line-height:${S.lh / 100};font-weight:${S.wt};letter-spacing:${S.ls / 100}em;width:${S.w}px`;
    pv.textContent = txt.value.replace(/\s+/g, ' ').trim() || ' ';
    const ls = lineCounts(pv), full = ls.length > 1 ? ls.slice(0, -1) : ls;
    const cpl = full.length ? Math.round(full.reduce((a, b) => a + b, 0) / full.length) : 0;
    const v = cpl < 45 ? ['short', 'Ligne courte (' + cpl + ' caractères) : lecture hachée, idéale pour une colonne étroite ou un texte court.']
      : cpl <= 75 ? ['ok', 'Longueur idéale : ' + cpl + ' caractères par ligne (cible 45 à 75).']
        : ['long', 'Ligne trop longue (' + cpl + ' caractères) : l’œil perd le fil, réduisez la largeur ou augmentez la taille.'];
    $('#bc-info', host).textContent = cpl + ' car./ligne · ' + ls.length + (ls.length > 1 ? ' lignes' : ' ligne');
    const vd = $('#bc-verdict', host);
    vd.textContent = v[1]; vd.dataset.s = v[0];
    $('#bc-mark', host).style.left = Math.min(cpl, 100) + '%';
    const rem = +(S.size / 16).toFixed(3);
    $('#bc-css', host).textContent = `font-family: ${FONTS[S.font][1]};\nfont-size: ${rem}rem;\nline-height: ${S.lh / 100};\nfont-weight: ${S.wt};\nletter-spacing: ${S.ls / 100}em;\nmax-width: ${cpl || 65}ch;`;
  }
  const rd = debounce(render, 30);
  bindSeg('bc-font', v => { S.font = v; rd(); });
  [['bc-size', ' px', 'size'], ['bc-lh', '', 'lh'], ['bc-wt', '', 'wt'], ['bc-ls', '', 'ls'], ['bc-w', ' px', 'w']].forEach(a => bindRng(a[0], a[1], v => { S[a[2]] = v; rd(); }));
  txt.addEventListener('input', rd);
  $('#bc-copy', host).addEventListener('click', () => copy($('#bc-css', host).textContent, 'CSS copié'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  window.addEventListener('resize', rd);
  window.addEventListener('hashchange', rd);
  render();
})();
