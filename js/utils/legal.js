(function () {
  'use strict';
  const { $, esc, seg, bindSeg, tog, copy, debounce, mk } = Kit;
  const FIELDS = [['name', 'Nom ou raison sociale'], ['form', 'Forme juridique (SAS, EURL…)'], ['capital', 'Capital social (€)'], ['siret', 'SIRET'], ['rcs', 'RCS ou RNE (ville et numéro)'], ['tva', 'N° de TVA intracommunautaire'], ['addr', 'Adresse'], ['email', 'E‑mail de contact'], ['tel', 'Téléphone'], ['dir', 'Directeur de la publication'], ['host', 'Hébergeur (nom)'], ['hostaddr', 'Hébergeur (adresse et téléphone)'], ['site', 'Adresse du site'], ['tools', 'Outils tiers utilisés (analytics, newsletter…)']];
  const OPTS = [['contact', 'Formulaire de contact ou e‑mail', true], ['news', 'Newsletter', false], ['stats', 'Mesure d’audience', false], ['pay', 'Paiement en ligne', false], ['embeds', 'Contenus tiers (vidéos, cartes, réseaux)', false]];

  mk('legal', `<div class="stage-col">
    <div class="card lg-warn" role="note"><strong>Modèle à faire valider.</strong> Ce texte est généré d’après vos informations et ne remplace pas l’avis d’un juriste. Vérifiez chaque rubrique, en particulier les durées de conservation, les outils tiers et les cookies réellement déposés par votre site.</div>
    <div class="card"><div class="df-in-head"><h3 class="lr-h">Document</h3></div><div class="lg-doc" id="lg-doc"></div></div></div>
    <div class="controls-col"><div class="card control-card"><h3>Document</h3>${seg('lg-type', [['ml', 'Mentions légales'], ['pc', 'Confidentialité']], 'ml')}${seg('lg-st', [['indiv', 'Indépendant'], ['soc', 'Société'], ['asso', 'Association']], 'indiv')}</div>
    <div class="card control-card"><h3>Votre structure</h3>${FIELDS.map(f => `<div class="field"><label for="lg-${f[0]}">${f[1]}</label><input type="text" id="lg-${f[0]}" autocomplete="off" spellcheck="false"></div>`).join('')}</div>
    <div class="card control-card" id="lg-opts"><h3>Données traitées</h3>${OPTS.map(o => tog('lg-o-' + o[0], o[1], o[2])).join('')}</div>
    <div class="card control-card"><h3>Copier</h3><div class="df-btns"><button type="button" class="btn btn-ghost btn-block" id="lg-ch">HTML</button><button type="button" class="btn btn-ghost btn-block" id="lg-cm">Markdown</button></div></div></div>`);

  const host = $('#view-legal'), doc = $('#lg-doc', host);
  let type = 'ml', st = 'indiv', blocks = [];
  const v = (k, ph) => { const x = $('#lg-' + k, host).value.trim(); return x || '[' + (ph || FIELDS.find(f => f[0] === k)[1]) + ']'; };
  const o = k => $('#lg-o-' + k, host).checked;

  function editor() {
    const n = v('name'), s = v('siret', 'SIRET');
    if (st === 'soc') return `${n}, ${v('form', 'forme juridique')} au capital de ${v('capital', 'capital')} €, immatriculée au RCS ${v('rcs')}, SIRET ${s}, TVA intracommunautaire ${v('tva')}, dont le siège est situé ${v('addr')}.`;
    if (st === 'asso') return `${n}, association régie par la loi du 1er juillet 1901, dont le siège est situé ${v('addr')}${$('#lg-siret', host).value.trim() ? ', SIRET ' + s : ''}.`;
    return `${n}, entrepreneur individuel, SIRET ${s}${$('#lg-tva', host).value.trim() ? ', TVA intracommunautaire ' + v('tva') : ''}, domicilié ${v('addr')}.`;
  }
  function mentions() {
    const site = v('site');
    return [
      { h: 'Éditeur du site', p: [`Le site ${site} est édité par ${editor()}`, `Contact : ${v('email')}${$('#lg-tel', host).value.trim() ? ' · ' + v('tel') : ''}.`] },
      { h: 'Directeur de la publication', p: [`${v('dir')}.`] },
      { h: 'Hébergeur', p: [`Le site est hébergé par ${v('host')}, ${v('hostaddr')}.`] },
      { h: 'Propriété intellectuelle', p: ['L’ensemble des contenus du site (textes, images, graphismes, logos, code) est protégé par le droit de la propriété intellectuelle. Toute reproduction ou représentation, totale ou partielle, sans autorisation écrite préalable de l’éditeur est interdite.'] },
      { h: 'Responsabilité', p: ['L’éditeur s’efforce de fournir des informations exactes et à jour, mais ne peut garantir l’absence d’erreurs ou d’omissions. Il ne saurait être tenu responsable de l’usage fait des informations du site ni du contenu des sites tiers vers lesquels il renvoie.'] },
      { h: 'Données personnelles', p: ['Le traitement des données personnelles est décrit dans la politique de confidentialité du site.'] },
      { h: 'Droit applicable', p: ['Les présentes mentions sont soumises au droit français. En cas de litige, les tribunaux français sont seuls compétents, sous réserve des règles impératives applicables aux consommateurs.'] }
    ];
  }
  function privacy() {
    const data = [], fin = [], dur = [];
    if (o('contact')) { data.push('identité et coordonnées, contenu de votre message'); fin.push('répondre à vos demandes (intérêt légitime ou mesures précontractuelles)'); dur.push('messages : 3 ans au plus après le dernier échange'); }
    if (o('news')) { data.push('adresse e‑mail, date d’inscription'); fin.push('envoi de la newsletter (consentement, retirable à tout moment par le lien de désinscription)'); dur.push('newsletter : jusqu’à votre désinscription'); }
    if (o('stats')) { data.push('données de navigation (pages vues, appareil, origine de la visite)'); fin.push('mesure d’audience et amélioration du site'); dur.push('mesure d’audience : 13 mois maximum pour les traceurs, 25 mois pour les statistiques'); }
    if (o('pay')) { data.push('données de facturation et de transaction'); fin.push('exécution de la commande et obligations comptables (contrat, obligation légale)'); dur.push('pièces comptables : 10 ans'); }
    if (!data.length) { data.push('aucune donnée n’est collectée volontairement par le site en dehors des journaux techniques de l’hébergeur'); fin.push('sécurité et bon fonctionnement du site (intérêt légitime)'); dur.push('journaux techniques : selon la politique de l’hébergeur'); }
    const tools = $('#lg-tools', host).value.trim();
    const dest = [`l’hébergeur du site (${v('host')})`].concat(tools ? [tools] : []);
    return [
      { h: 'Responsable du traitement', p: [`Le responsable du traitement est ${editor()} Contact : ${v('email')}.`] },
      { h: 'Données collectées', p: ['Sont susceptibles d’être collectées : ' + data.join(' ; ') + '.'] },
      { h: 'Finalités et bases légales', p: ['Vos données sont utilisées pour : ' + fin.join(' ; ') + '.'] },
      { h: 'Durées de conservation', p: [dur.join(' ; ') + '.'] },
      { h: 'Destinataires', p: ['Vos données ne sont ni vendues ni cédées. Elles peuvent être traitées par des prestataires agissant pour notre compte : ' + dest.join(', ') + '.', 'Si l’un de ces prestataires est situé hors de l’Union européenne, le transfert est encadré par des garanties appropriées (décision d’adéquation ou clauses contractuelles types).'] },
      { h: 'Cookies et traceurs', p: [o('stats') || o('embeds') ? 'Le site peut déposer des traceurs liés à la mesure d’audience ou aux contenus tiers intégrés. Hors traceurs strictement nécessaires, ils ne sont déposés qu’avec votre consentement, que vous pouvez retirer à tout moment, et leur durée de vie n’excède pas 13 mois.' : 'Le site ne dépose pas de cookies soumis à consentement.'] },
      { h: 'Vos droits', p: [`Conformément au RGPD et à la loi Informatique et Libertés, vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité, ainsi que du droit de définir des directives sur le sort de vos données après votre décès. Pour les exercer, écrivez à ${v('email')}.`, 'Vous pouvez aussi introduire une réclamation auprès de la CNIL (www.cnil.fr).'] },
      { h: 'Sécurité', p: ['Des mesures techniques et organisationnelles raisonnables sont mises en œuvre pour protéger vos données (connexion chiffrée, accès restreints).'] },
      { h: 'Mise à jour', p: ['Cette politique peut évoluer. Dernière mise à jour : ' + new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) + '.'] }
    ];
  }
  const title = () => type === 'ml' ? 'Mentions légales' : 'Politique de confidentialité';
  function render() {
    blocks = type === 'ml' ? mentions() : privacy();
    doc.innerHTML = `<h2>${title()}</h2>` + blocks.map(b => `<h3>${esc(b.h)}</h3>${b.p.map(p => `<p>${esc(p)}</p>`).join('')}`).join('');
    $('#lg-opts', host).hidden = type === 'ml';
  }
  const html = () => `<h1>${title()}</h1>\n` + blocks.map(b => `<h2>${esc(b.h)}</h2>\n${b.p.map(p => `<p>${esc(p)}</p>`).join('\n')}`).join('\n');
  const md = () => `# ${title()}\n\n` + blocks.map(b => `## ${b.h}\n\n${b.p.join('\n\n')}`).join('\n\n') + '\n';
  const rd = debounce(render, 100);
  host.addEventListener('input', e => { if (e.target.matches('input[type=text]')) rd(); });
  host.addEventListener('change', e => { if (e.target.type === 'checkbox') render(); });
  bindSeg('lg-type', x => { type = x; render(); });
  bindSeg('lg-st', x => { st = x; render(); });
  $('#lg-ch', host).addEventListener('click', () => copy(html(), 'HTML copié'));
  $('#lg-cm', host).addEventListener('click', () => copy(md(), 'Markdown copié'));
  render();
})();
