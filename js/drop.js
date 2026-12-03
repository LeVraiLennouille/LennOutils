(function () {
  'use strict';
  const PAGE = window.__PAGE || (location.pathname.split('/').pop() || 'index.html'), KEY = 'drop';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = {
    pdf: [['Compresser', 'pdf.html', 'compresser'], ['Fusionner', 'pdf.html', 'fusionner'], ['Organiser et diviser', 'pdf.html', 'organiser'], ['Supprimer et extraire', 'pdf.html', 'supprimer'], ['Modifier (métadonnées, numérotation…)', 'pdf.html', 'modifier'], ['Sécurité', 'pdf.html', 'securite'], ['Convertir', 'pdf.html', 'convertir'], ['Comparer', 'pdf.html', 'comparer']],
    img: [['Compresser', 'img.html', 'compresser'], ['Redimensionner', 'img.html', 'redimensionner'], ['Convertir', 'img.html', 'convertir'], ['Recadrer', 'img.html', 'recadrer'], ['Améliorer', 'img.html', 'ameliorer'], ['Détourer', 'img.html', 'detourer'], ['Filigrane', 'img.html', 'filigrane'], ['Favicon', 'img.html', 'favicon'], ['Métadonnées', 'img.html', 'exif'], ['Extraire les couleurs', 'colors.html', 'extracteur']],
    svg: [['Optimiseur SVG', 'web.html', 'svg'], ['Convertir en image', 'img.html', 'convertir'], ['Favicon', 'img.html', 'favicon']],
    csv: [['CSV et tableaux', 'dev.html', 'csv'], ['Comparateur', 'utils.html', 'diff']],
    json: [['Formateur', 'utils.html', 'format'], ['CSV et tableaux', 'dev.html', 'csv'], ['Comparateur', 'utils.html', 'diff'], ['Encodeurs', 'dev.html', 'encode']],
    code: [['Formateur', 'utils.html', 'format'], ['Comparateur', 'utils.html', 'diff'], ['Compteur de texte', 'utils.html', 'count']],
    text: [['Compteur de texte', 'utils.html', 'count'], ['Comparateur', 'utils.html', 'diff'], ['Encodeurs', 'dev.html', 'encode']]
  };
  function kind(f) {
    const n = f.name.toLowerCase(), t = f.type;
    if (t === 'application/pdf' || /\.pdf$/.test(n)) return 'pdf';
    if (t === 'image/svg+xml' || /\.svg$/.test(n)) return 'svg';
    if (/^image\//.test(t) || /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp)$/.test(n)) return 'img';
    if (/\.(csv|tsv)$/.test(n)) return 'csv';
    if (/\.json$/.test(n)) return 'json';
    if (/\.(html?|css|m?js|jsx?)$/.test(n)) return 'code';
    if (/^text\//.test(t) || /\.(txt|md)$/.test(n)) return 'text';
    return '';
  }
  const isText = k => /^(csv|json|code|text)$/.test(k);

  const idb = () => new Promise((ok, ko) => { const r = indexedDB.open('lennoutils', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const put = async v => { const d = await idb(); return new Promise((ok, ko) => { const t = d.transaction('h', 'readwrite'); t.objectStore('h').put(v, KEY); t.oncomplete = ok; t.onerror = () => ko(t.error); }); };
  const take = async () => { const d = await idb(); return new Promise(ok => { const t = d.transaction('h', 'readwrite'), s = t.objectStore('h'), g = s.get(KEY); g.onsuccess = () => { s.delete(KEY); ok(g.result); }; g.onerror = () => ok(null); }); };

  function inject(view, files, k) {
    const root = document.getElementById('view-' + view);
    if (!root) return;
    const ta = root.querySelector('textarea:not([readonly])'), inp = root.querySelector('input[type=file]');
    if (isText(k) && ta) { files[0].text().then(t => { ta.value = t; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus({ preventScroll: true }); }); return; }
    if (inp) {
      const dt = new DataTransfer();
      (inp.multiple ? files : files.slice(0, 1)).forEach(f => dt.items.add(f));
      inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  async function go(files, k, t) {
    if (t[1] === PAGE) { location.hash = t[2]; setTimeout(() => inject(t[2], files, k), 80); return; }
    try { await put({ files, k, view: t[2], ts: Date.now() }); } catch (e) { return window.Utils && Utils.toast && Utils.toast('Transfert impossible : le stockage du navigateur est bloqué.'); }
    location.href = t[1] + '#' + t[2];
  }
  function choose(files) {
    const k = kind(files[0]), list = T[k] || [];
    const d = document.createElement('dialog');
    d.className = 'drop-dialog';
    d.setAttribute('aria-labelledby', 'drop-h');
    d.innerHTML = `<form method="dialog"><h2 id="drop-h">Que faire de « ${esc(files[0].name)} »${files.length > 1 ? ' et ' + (files.length - 1) + ' autre(s)' : ''} ?</h2>${list.length ? `<div class="drop-list">${list.map((t, i) => `<button type="button" class="btn btn-ghost" data-i="${i}">${esc(t[0])}</button>`).join('')}</div>` : '<p>Aucun outil ne prend en charge ce type de fichier.</p>'}<button class="btn btn-ghost" value="x">Annuler</button></form>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { d.close(); go(files, k, list[+b.dataset.i]); } });
    d.addEventListener('close', () => d.remove());
    d.showModal();
  }

  const hasFiles = e => e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') > -1;
  window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', e => {
    if (!hasFiles(e) || e.defaultPrevented) return;
    e.preventDefault();
    const fs = [].slice.call(e.dataTransfer.files);
    if (fs.length) choose(fs);
  });

  if (window.indexedDB) take().then(h => { if (h && Date.now() - h.ts < 60000) setTimeout(() => inject(h.view, h.files, h.k), 150); }).catch(() => { });
})();
