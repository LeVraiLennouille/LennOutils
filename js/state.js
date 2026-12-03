(function () {
  'use strict';
  const PAGE = window.__PAGE || (location.pathname.split('/').pop() || 'index.html'), KEY = 'lo:' + PAGE + ':', SKEY = 'lo-send';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));
  const views = $$('[data-view]').filter(m => m.dataset.view !== 'accueil');
  const toast = m => (window.Utils && Utils.toast ? Utils.toast(m) : null);

  const controls = (root, full) => $$('input[id],select[id],textarea[id]', root).filter(el => {
    if (/^(file|password|button|submit|hidden)$/.test(el.type) || el.readOnly || el.disabled) return false;
    return full || el.tagName === 'SELECT' || /^(range|checkbox|radio|color|number)$/.test(el.type);
  });
  function read(root, full) {
    const v = {}, s = {};
    controls(root, full).forEach(el => { v[el.id] = el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value; });
    $$('.seg[id]', root).forEach(g => { const b = $('button[aria-pressed="true"]', g); if (b) s[g.id] = b.dataset.v; });
    return { v, s };
  }
  function fire(el, t) { el.dispatchEvent(new Event(t, { bubbles: true })); }
  function write(d) {
    Object.keys(d.v || {}).forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!d.v[id]; else el.value = d.v[id];
      fire(el, 'input'); fire(el, 'change');
    });
    Object.keys(d.s || {}).forEach(id => {
      const g = document.getElementById(id), b = g && $$('button', g).find(x => x.dataset.v === d.s[id]);
      if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
    });
  }

  views.forEach(root => {
    const k = KEY + root.dataset.view;
    try { const raw = localStorage.getItem(k); if (raw) write(JSON.parse(raw)); } catch (e) { }
    let t;
    const save = () => { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(k, JSON.stringify(read(root, false))); } catch (e) { } }, 300); };
    root.addEventListener('input', save); root.addEventListener('change', save); root.addEventListener('click', e => { if (e.target.closest('.seg')) save(); });
  });

  const b64 = u8 => btoa(String.fromCharCode.apply(null, u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function pipe(u8, S) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer()); }
  async function enc(o) {
    let u8 = new TextEncoder().encode(JSON.stringify(o)), p = 'p';
    if (window.CompressionStream) { u8 = await pipe(u8, CompressionStream); p = 'z'; }
    return p + b64(u8);
  }
  async function dec(s) {
    let u8 = unb64(s.slice(1));
    if (s[0] === 'z') u8 = await pipe(u8, DecompressionStream);
    return JSON.parse(new TextDecoder().decode(u8));
  }
  async function share(root) {
    const view = root.dataset.view;
    let data = await enc({ w: view, d: read(root, true) }), partial = false;
    if (data.length > 7000) { data = await enc({ w: view, d: read(root, false) }); partial = true; }
    const url = location.origin + location.pathname + '?s=' + data + '#' + view;
    try { await navigator.clipboard.writeText(url); toast(partial ? 'Lien copié : seuls les réglages sont inclus (contenu trop long).' : 'Lien copié : il restitue cet outil dans le même état.'); }
    catch (e) { prompt('Copiez ce lien :', url); }
  }

  const SEND = {
    format: { out: '#fm-out', to: [['diff', 'Comparateur (version A)', 'utils.html', '#df-a'], ['count', 'Compteur de texte', 'utils.html', '#cn-in'], ['encode', 'Encodeurs', 'dev.html', '#en-in']] },
    csv: { out: '#cs-out', to: [['format', 'Formateur', 'utils.html', '#fm-in'], ['diff', 'Comparateur (version A)', 'utils.html', '#df-a'], ['encode', 'Encodeurs', 'dev.html', '#en-in']] },
    svg: { out: '#sv-out', to: [['diff', 'Comparateur (version A)', 'utils.html', '#df-a'], ['format', 'Formateur', 'utils.html', '#fm-in'], ['encode', 'Encodeurs', 'dev.html', '#en-in']] },
    regex: { out: '#rx-res', to: [['count', 'Compteur de texte', 'utils.html', '#cn-in'], ['diff', 'Comparateur (version A)', 'utils.html', '#df-a']] },
    redir: { out: '#rd-out', to: [['diff', 'Comparateur (version A)', 'utils.html', '#df-a']] },
    signature: { out: '#sg-code', to: [['format', 'Formateur', 'utils.html', '#fm-in'], ['diff', 'Comparateur (version A)', 'utils.html', '#df-a']] },
  };
  const mine = n => n === PAGE;
  function deliver(h) {
    const el = $(h.sel);
    if (!el) return;
    el.value = h.text; fire(el, 'input'); el.focus({ preventScroll: true });
  }
  function sendTo(root, t) {
    const src = $(SEND[root.dataset.view].out, root), text = src ? ('value' in src ? src.value : src.textContent) : '';
    if (!text.trim()) return toast('Rien à envoyer : l’outil n’a pas encore de résultat.');
    const h = { view: t[0], sel: t[3], text, ts: Date.now() };
    if (mine(t[2])) { location.hash = t[0]; setTimeout(() => deliver(h), 60); return; }
    try { sessionStorage.setItem(SKEY, JSON.stringify(h)); } catch (e) { return toast('Envoi impossible : le stockage du navigateur est bloqué.'); }
    location.href = t[2] + '#' + t[0];
  }
  try {
    const raw = sessionStorage.getItem(SKEY);
    if (raw) { sessionStorage.removeItem(SKEY); const h = JSON.parse(raw); if (Date.now() - h.ts < 30000) setTimeout(() => deliver(h), 80); }
  } catch (e) { }

  views.forEach(root => {
    const head = $('.PageHead', root);
    if (!head) return;
    const bar = document.createElement('div');
    bar.className = 'PageActions';
    const sh = document.createElement('button');
    sh.type = 'button'; sh.className = 'btn btn-ghost'; sh.textContent = 'Copier le lien de cet outil';
    sh.addEventListener('click', () => share(root));
    bar.appendChild(sh);
    const cfg = SEND[root.dataset.view];
    if (cfg) {
      const d = document.createElement('details');
      d.className = 'send-menu';
      d.innerHTML = '<summary class="btn btn-ghost">Envoyer vers…</summary><div class="send-list"></div>';
      const list = $('.send-list', d);
      cfg.to.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost'; b.textContent = t[1]; b.addEventListener('click', () => { d.open = false; sendTo(root, t); }); list.appendChild(b); });
      bar.appendChild(d);
    }
    head.appendChild(bar);
  });

  const q = new URLSearchParams(location.search).get('s');
  if (q) {
    dec(q).then(o => {
      if (o.w && !views.some(v => v.dataset.view === o.w)) return;
      if (o.w) location.hash = o.w;
      write(o.d);
      history.replaceState(null, '', location.pathname + location.hash);
    }).catch(() => toast('Ce lien de partage est illisible.'));
  }

  $$('.toggle-row').forEach(r => { const i = $('input', r), t = $('.tt', r); if (i && t && !i.getAttribute('aria-label') && !(i.labels && i.labels.length)) i.setAttribute('aria-label', t.textContent.trim()); });

  $$('textarea').forEach(t => { if (t.getAttribute('aria-label') || (t.labels && t.labels.length)) return; const c = t.closest('.card'), h = c && $('label,h3', c); t.setAttribute('aria-label', (h && h.textContent.trim()) || 'Zone de texte'); });

  const skip = document.createElement('a');
  skip.href = '#'; skip.className = 'skip-link'; skip.textContent = 'Aller au contenu';
  skip.addEventListener('click', e => { e.preventDefault(); const h = $('main:not([hidden]) h1'); if (h) { h.setAttribute('tabindex', '-1'); h.focus(); } });
  document.body.insertBefore(skip, document.body.firstChild);
})();
