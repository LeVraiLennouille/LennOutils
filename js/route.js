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
})();
