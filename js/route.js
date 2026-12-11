(function () {
  'use strict';
  if (!document.querySelector('meta[name="clean-urls"]')) return;
  var R = window.__ROUTES || {}, HOME = window.__HOME || location.pathname, rev = {};
  Object.keys(R).forEach(function (p) { rev[R[p]] = p; });
  var tool = window.__TOOL || R[location.pathname] || '';
  var pathFor = function (k) { return k && k !== 'accueil' && rev[k] ? rev[k] : HOME; };
  var current = function () { try { return decodeURIComponent(location.hash.slice(1)).toLowerCase(); } catch (e) { return ''; } };
  if (tool && !location.hash) history.replaceState(null, '', '#' + tool);

  function settle() {
    if (!location.hash) return;
    var k = current();
    history.replaceState(null, '', pathFor(k) + location.search);
  }
  function apply(k) {
    history.replaceState(null, '', '#' + (k || 'accueil'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    settle();
  }
  function relink() {
    [].forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
      var k = a.getAttribute('href').slice(1).toLowerCase();
      if (k.length < 2) return;
      a.setAttribute('data-route', k);
      a.setAttribute('href', pathFor(k) + '#' + k);
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-route]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    var k = a.getAttribute('data-route');
    history.pushState(null, '', pathFor(k));
    apply(k);
  }, true);
  window.addEventListener('popstate', function () { if (location.hash) return; apply(R[location.pathname] || ''); });
  window.addEventListener('hashchange', function () { setTimeout(settle, 0); });
  document.addEventListener('DOMContentLoaded', function () { relink(); settle(); });

  // Fil d'Ariane visible : Laboratoire › catégorie › outil (données fournies par le build)
  var C = window.__CRUMBS;
  function crumbs() {
    var old = document.querySelector('.Crumbs'); if (old) old.remove();
    if (!C) return;
    var view = document.querySelector('main[data-view]:not([hidden])'); if (!view) return;
    var head = view.querySelector('.PageHead'); if (!head) return;
    var k = view.getAttribute('data-view'), isTool = k !== 'accueil' && C.t[k];
    var nav = document.createElement('nav'); nav.className = 'Crumbs'; nav.setAttribute('aria-label', 'Fil d\u2019Ariane');
    var ol = document.createElement('ol');
    var li = function (inner) { var l = document.createElement('li'); if (typeof inner === 'string') l.textContent = inner; else l.appendChild(inner); ol.appendChild(l); return l; };
    var link = function (txt, href, route) { var a = document.createElement('a'); a.href = href; a.textContent = txt; if (route) a.setAttribute('data-route', route); return a; };
    li(link('Laboratoire', '/'));
    if (isTool) { li(link(C.c, C.f, 'accueil')); li(C.t[k]).setAttribute('aria-current', 'page'); }
    else li(C.c).setAttribute('aria-current', 'page');
    nav.appendChild(ol); head.parentNode.insertBefore(nav, head);
  }
  var later = function () { setTimeout(crumbs, 0); setTimeout(crumbs, 200); };
  window.addEventListener('hashchange', later); window.addEventListener('popstate', later); window.addEventListener('load', later);
  document.addEventListener('DOMContentLoaded', later);
})();
