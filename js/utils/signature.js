(function () {
  'use strict';
  const { $, esc, seg, bindSeg, colorField, bindColor, copy, download, debounce, mk } = Kit;
  const FIELDS = [['name', 'Nom', 'Camille Martin'], ['role', 'Fonction', 'Responsable communication'], ['company', 'Société', 'Exemple SAS'], ['phone', 'Téléphone', '+33 1 23 45 67 89'], ['email', 'E‑mail', 'camille@exemple.fr'], ['web', 'Site web', 'exemple.fr'], ['addr', 'Adresse', '12 rue des Lilas, 75011 Paris'], ['logo', 'URL du logo (https, PNG ou JPG)', ''], ['li', 'LinkedIn (URL)', ''], ['ig', 'Instagram (URL)', '']];

  mk('signature', `<div class="stage-col">
    <div class="card"><div class="df-in-head"><h3 class="lr-h">Aperçu</h3></div><div class="sg-pv" id="sg-pv"></div>
      <p class="hint">Mise en page en tableaux et styles en ligne, sans image intégrée : c’est ce que Gmail, Outlook et Apple Mail affichent le plus fidèlement. Le logo doit être hébergé en ligne (https).</p></div>
    <div class="card"><div class="df-in-head"><label for="sg-code">Code HTML</label></div><textarea class="text-input df-ta" id="sg-code" rows="8" readonly spellcheck="false"></textarea></div></div>
    <div class="controls-col"><div class="card control-card"><h3>Informations</h3>${FIELDS.map(f => `<div class="field"><label for="sg-${f[0]}">${f[1]}</label><input type="text" id="sg-${f[0]}" value="${esc(f[2])}" autocomplete="off" spellcheck="false"></div>`).join('')}</div>
    <div class="card control-card"><h3>Style</h3>${seg('sg-lay', [['row', 'Logo à gauche'], ['col', 'Logo au‑dessus']], 'row')}${colorField('sg-acc', 'Couleur d’accent', '#c2410c')}</div>
    <div class="card control-card"><h3>Exporter</h3><div class="df-btns"><button type="button" class="btn btn-ghost btn-block" id="sg-rich">Copier la signature</button><button type="button" class="btn btn-ghost btn-block" id="sg-html">Copier le HTML</button><button type="button" class="btn btn-ghost btn-block" id="sg-dl">Télécharger .html</button></div></div></div>`);

  const host = $('#view-signature'), pv = $('#sg-pv', host), code = $('#sg-code', host);
  let layout = 'row', accent = '#c2410c', html = '';
  const val = k => $('#sg-' + k, host).value.trim();
  const web = u => /^https?:\/\//i.test(u) ? u : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u) ? 'https://' + u : '';

  function build() {
    const d = {}; FIELDS.forEach(f => { d[f[0]] = val(f[0]); });
    const F = 'font-family:Arial,Helvetica,sans-serif;';
    const a = (h, t) => `<a href="${esc(h)}" style="color:${accent};text-decoration:none;">${esc(t)}</a>`;
    const row = (inner, st) => `<tr><td style="${F}font-size:13px;line-height:20px;color:#555555;${st || ''}">${inner}</td></tr>`;
    const rows = [];
    if (d.name) rows.push(row(esc(d.name), 'font-size:16px;line-height:22px;font-weight:bold;color:#111111;'));
    const who = [d.role, d.company].filter(Boolean).map(esc).join(' · ');
    if (who) rows.push(row(who));
    const c = [];
    if (d.phone) c.push(a('tel:' + d.phone.replace(/[^\d+]/g, ''), d.phone));
    if (d.email) c.push(a('mailto:' + d.email, d.email));
    if (web(d.web)) c.push(a(web(d.web), d.web.replace(/^https?:\/\//i, '')));
    if (c.length) rows.push(row(c.join(' &nbsp;|&nbsp; '), 'padding-top:6px;'));
    if (d.addr) rows.push(row(esc(d.addr)));
    const s = [['LinkedIn', d.li], ['Instagram', d.ig]].filter(x => /^https?:\/\//i.test(x[1])).map(x => a(x[1], x[0]));
    if (s.length) rows.push(row(s.join(' &nbsp;·&nbsp; '), 'padding-top:6px;'));
    const text = `<table cellpadding="0" cellspacing="0" border="0" role="presentation">${rows.join('')}</table>`;
    const logo = /^https:\/\//i.test(d.logo) ? `<img src="${esc(d.logo)}" alt="${esc(d.company || d.name)}" width="80" style="display:block;border:0;outline:none;width:80px;height:auto;">` : '';
    if (layout === 'row') return `<table cellpadding="0" cellspacing="0" border="0" role="presentation"><tr>${logo ? `<td valign="top" style="padding:0 16px 0 0;">${logo}</td>` : ''}<td valign="top" style="${logo ? `border-left:3px solid ${accent};padding-left:16px;` : ''}">${text}</td></tr></table>`;
    return `<table cellpadding="0" cellspacing="0" border="0" role="presentation">${logo ? `<tr><td style="padding:0 0 10px 0;">${logo}</td></tr>` : ''}<tr><td style="border-top:3px solid ${accent};padding-top:10px;">${text}</td></tr></table>`;
  }
  function render() { html = build(); pv.innerHTML = html; code.value = html; }
  const rd = debounce(render, 80);
  host.addEventListener('input', e => { if (e.target.matches('input[type=text]')) rd(); });
  bindSeg('sg-lay', v => { layout = v; render(); });
  bindColor('sg-acc', v => { accent = v; render(); });
  $('#sg-html', host).addEventListener('click', () => copy(html, 'HTML copié'));
  $('#sg-dl', host).addEventListener('click', () => download('signature.html', '<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><body>' + html + '</body></html>', 'text/html;charset=utf-8'));
  $('#sg-rich', host).addEventListener('click', async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([pv.innerText], { type: 'text/plain' }) })]);
      Kit.toast('Signature copiée : collez‑la dans les réglages de votre messagerie.');
    } catch (e) {
      const r = document.createRange(); r.selectNodeContents(pv);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      Kit.toast(document.execCommand('copy') ? 'Signature copiée.' : 'Copie impossible : sélectionnez l’aperçu à la main.');
    }
  });
  render();
})();
