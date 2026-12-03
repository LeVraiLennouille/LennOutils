(function () {
  'use strict';
  const D = window.I18N_EN || {}, KEY = 'lo-lang', ATTR = ['title', 'aria-label', 'placeholder', 'alt'];
  let lang = 'fr', obs;
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'fr'; } catch (e) { }
  const changed = [];
  const skip = n => /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT)$/.test(n.parentNode.nodeName);

  function text(n) {
    const s = n.nodeValue, t = s.trim();
    if (!t || n.__fr !== undefined && n.__en === s) return;
    const e = D[t];
    if (e) { n.__fr = s; n.nodeValue = s.replace(t, e); n.__en = n.nodeValue; changed.push(n); }
  }
  function attrs(el) {
    ATTR.forEach(a => {
      const v = el.getAttribute(a);
      if (v && D[v.trim()] && !el.hasAttribute('data-fr-' + a)) { el.setAttribute('data-fr-' + a, v); el.setAttribute(a, D[v.trim()]); }
    });
  }
  function heads(root) {
    [].forEach.call(root.querySelectorAll ? root.querySelectorAll('.MainTitle,.tool-card h2') : [], el => {
      const h = el.innerHTML.trim();
      if (D[h] && el.__frh === undefined) { el.__frh = el.innerHTML; el.innerHTML = D[h]; }
    });
  }
  function walk(root) {
    if (root.nodeType === 3) return skip(root) ? 0 : text(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    let n; while ((n = w.nextNode())) if (!skip(n)) list.push(n);
    list.forEach(text);
    [].forEach.call(root.querySelectorAll('[title],[aria-label],[placeholder],[alt]'), attrs);
    heads(root);
  }
  function title() {
    if (lang !== 'en') return;
    const t = document.title, p = t.split(' — ').map(x => D[x] || x).join(' — ');
    if (p !== t) document.title = p;
  }
  function watch() {
    obs = new MutationObserver(ms => {
      if (lang !== 'en') return;
      obs.disconnect();
      ms.forEach(m => { if (m.type === 'characterData') walk(m.target); else m.addedNodes.forEach(walk); });
      title(); watch();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  function set(l) {
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { }
    document.documentElement.lang = l;
    if (obs) obs.disconnect();
    if (l === 'en') { walk(document.body); title(); }
    else {
      changed.splice(0).forEach(n => { if (n.__fr !== undefined) { n.nodeValue = n.__fr; delete n.__fr; } });
      [].forEach.call(document.querySelectorAll('*'), el => {
        if (el.__frh !== undefined) { el.innerHTML = el.__frh; delete el.__frh; }
        ATTR.forEach(a => { if (el.hasAttribute('data-fr-' + a)) { el.setAttribute(a, el.getAttribute('data-fr-' + a)); el.removeAttribute('data-fr-' + a); } });
      });
    }
    btn && (btn.textContent = l === 'en' ? 'FR' : 'EN', btn.setAttribute('lang', l === 'en' ? 'fr' : 'en'));
    watch();
  }

  const host = document.querySelector('.rail-end') || document.querySelector('.rail');
  let btn = null;
  if (host) {
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn btn-ghost lang-btn'; btn.setAttribute('aria-label', 'Change language / Changer de langue');
    btn.addEventListener('click', () => set(lang === 'en' ? 'fr' : 'en'));
    host.appendChild(btn);
  }
  window.I18N = {
    set, get: () => lang,
    missing() {
      const out = new Set(), root = document.querySelector('main:not([hidden])') || document.body, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t.length > 2 && !skip(n) && !D[t] && n.__fr === undefined) out.add(t); }
      return [...out];
    }
  };
  set(lang);
})();
