(function () {
  'use strict';
  const { $, $$, esc, seg, bindSeg, rng, bindRng, tog, copy, mk } = Kit;

  const WORDS = 'abeille acier agneau aigle alpage amande ancre angle argile arbre aurore avion bambou banane barque basalt biscuit blason bouton brume cactus cadran canard canyon carotte cascade cerise chalet citron cloche cobalt corail crayon cuivre dauphin delta dune ecureuil eglise emeraude enclume epine escale etoile falaise farine fenetre fougere fusee galet gazelle girafe glacier gorge granit guitare hamac harpe hibou horizon igloo iris jardin jonque jungle kayak koala lagune lanterne lavande lierre lilas lumiere lynx magnolia marais meteore miroir moulin nacre nuage oasis ocean olive opale orage orchidee ourson paille panda papier peche pelican perle phare piano pigeon plage plume pomme prairie pinceau quartz radeau rivage robinet rocher romarin rubis sable safran saule sentier sirop soleil source tambour tapis tigre tisane torrent toucan tulipe usine valise velours verger vigne violon volcan voilier yacht zebre zenith'.split(' ');
  const SYM = '!@#$%^&*()-_=+[]{};:,.?', AMB = 'Il1O0o|`';
  const SETS = { lo: 'abcdefghijklmnopqrstuvwxyz', up: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', di: '0123456789', sy: SYM };
  const NANO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';

  function rnd(n) {
    const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1);
    do { crypto.getRandomValues(b); } while (b[0] >= lim);
    return b[0] % n;
  }
  const pick = a => a[rnd(a.length)];
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function uuid4() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  function uuid7() {
    const b = crypto.getRandomValues(new Uint8Array(16)), t = Date.now();
    for (let i = 0; i < 6; i++) b[i] = Math.floor(t / 2 ** (8 * (5 - i))) & 255;
    b[6] = b[6] & 15 | 112; b[8] = b[8] & 63 | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  const strength = bits => bits < 40 ? 'faible' : bits < 60 ? 'moyenne' : bits < 80 ? 'solide' : 'très solide';

  mk('mdp', `<div class="stage-col"><div class="card"><div class="df-in-head"><h3 class="lr-h">Résultats</h3><span class="hint" id="mp-ent"></span></div>
      <ul class="mp-list" id="mp-list"></ul><div class="qr-msg is-error" id="mp-err" hidden></div></div></div>
    <div class="controls-col"><div class="card control-card"><h3>Type</h3>${seg('mp-mode', [['pw', 'Mot de passe'], ['ph', 'Phrase de passe'], ['uuid', 'UUID'], ['nano', 'nanoid']], 'pw')}</div>
    <div class="card control-card" data-p="pw"><h3>Mot de passe</h3>${rng('mp-len', 'Longueur', 8, 64, 20)}${tog('mp-lo', 'Minuscules', true)}${tog('mp-up', 'Majuscules', true)}${tog('mp-di', 'Chiffres', true)}${tog('mp-sy', 'Symboles', true)}${tog('mp-am', 'Exclure les caractères ambigus (Il1O0)', false)}</div>
    <div class="card control-card" data-p="ph" hidden><h3>Phrase de passe</h3>${rng('mp-wn', 'Nombre de mots', 3, 12, 8)}<div class="field"><label>Séparateur</label>${seg('mp-sep', [['-', 'Tiret'], ['.', 'Point'], [' ', 'Espace'], ['', 'Aucun']], '-')}</div>${tog('mp-cap', 'Majuscule à chaque mot', false)}${tog('mp-num', 'Ajouter un nombre', false)}<p class="hint">Liste de ${WORDS.length} mots : visez 56 bits ou plus (8 mots).</p></div>
    <div class="card control-card" data-p="uuid" hidden><h3>UUID</h3>${seg('mp-uv', [['4', 'v4 (aléatoire)'], ['7', 'v7 (triable)']], '4')}</div>
    <div class="card control-card" data-p="nano" hidden><h3>nanoid</h3>${rng('mp-nl', 'Longueur', 6, 64, 21)}<div class="field"><label for="mp-alpha">Alphabet</label><input type="text" id="mp-alpha" value="${NANO}" spellcheck="false" autocomplete="off"></div></div>
    <div class="card control-card"><h3>Quantité</h3>${rng('mp-n', 'Nombre de résultats', 1, 20, 5)}<div class="df-btns"><button type="button" class="btn btn-ghost btn-block" id="mp-regen">Régénérer</button><button type="button" class="btn btn-ghost btn-block" id="mp-all">Tout copier</button></div></div></div>`);

  const host = $('#view-mdp'), list = $('#mp-list', host), err = $('#mp-err', host);
  let mode = 'pw', uv = '4', sep = '-', cur = [];
  const on = id => $('#' + id, host).checked, val = id => +$('#' + id, host).value;

  function gen() {
    err.hidden = true; let bits = 0, n = val('mp-n'); cur = [];
    try {
      if (mode === 'pw') {
        const sets = ['lo', 'up', 'di', 'sy'].filter(k => on('mp-' + k)).map(k => [...SETS[k]].filter(c => !(on('mp-am') && AMB.includes(c))));
        if (!sets.length) throw new Error('Cochez au moins un type de caractère.');
        const len = Math.max(val('mp-len'), sets.length), all = sets.flat();
        for (let i = 0; i < n; i++) cur.push(shuffle([...sets.map(pick), ...Array.from({ length: len - sets.length }, () => pick(all))]).join(''));
        bits = len * Math.log2(all.length);
      } else if (mode === 'ph') {
        const w = val('mp-wn'), cap = on('mp-cap'), num = on('mp-num');
        for (let i = 0; i < n; i++) {
          const ws = Array.from({ length: w }, () => { const x = pick(WORDS); return cap ? x[0].toUpperCase() + x.slice(1) : x; });
          if (num) ws[rnd(w)] += rnd(100);
          cur.push(ws.join(sep));
        }
        bits = w * Math.log2(WORDS.length) + (num ? Math.log2(100 * w) : 0);
      } else if (mode === 'uuid') {
        for (let i = 0; i < n; i++) cur.push(uv === '7' ? uuid7() : uuid4());
        bits = uv === '7' ? 74 : 122;
      } else {
        const al = [...new Set($('#mp-alpha', host).value)];
        if (al.length < 2 || al.length > 255) throw new Error('L’alphabet doit contenir entre 2 et 255 caractères différents.');
        const l = val('mp-nl');
        for (let i = 0; i < n; i++) cur.push(Array.from({ length: l }, () => al[rnd(al.length)]).join(''));
        bits = l * Math.log2(al.length);
      }
      $('#mp-ent', host).textContent = Math.round(bits) + ' bits' + (mode === 'uuid' || mode === 'nano' ? '' : ' · ' + strength(bits));
    } catch (e) { err.textContent = e.message; err.hidden = false; $('#mp-ent', host).textContent = ''; }
    list.innerHTML = cur.map((c, i) => `<li><code>${esc(c)}</code><button type="button" class="btn btn-ghost" data-i="${i}" aria-label="Copier le résultat ${i + 1}">Copier</button></li>`).join('');
  }

  function panels() { $$('[data-p]', host).forEach(p => { p.hidden = p.dataset.p !== mode; }); }
  bindSeg('mp-mode', v => { mode = v; panels(); gen(); });
  bindSeg('mp-sep', v => { sep = v; gen(); });
  bindSeg('mp-uv', v => { uv = v; gen(); });
  ['mp-len', 'mp-wn', 'mp-nl', 'mp-n'].forEach(id => bindRng(id, '', gen));
  host.addEventListener('change', e => { if (e.target.type === 'checkbox') gen(); });
  $('#mp-alpha', host).addEventListener('input', gen);
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) copy(cur[+b.dataset.i], 'Copié'); });
  $('#mp-regen', host).addEventListener('click', gen);
  $('#mp-all', host).addEventListener('click', () => cur.length && copy(cur.join('\n'), 'Tout copié'));
  gen();
})();
