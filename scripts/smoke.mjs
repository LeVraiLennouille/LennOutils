import { chromium } from 'playwright';
import { serve } from './serve.mjs';
const PORT = 8231, B = `http://localhost:${PORT}`;
const srv = await serve(process.argv[2] || 'dist', PORT);
const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
const errs = []; let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };
const open = async u => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(u + ' ' + e)); await p.goto(B + u); await p.waitForTimeout(500); return p; };
const vis = (p, v) => p.isVisible(`#view-${v}`);

let p = await open('/qr-code/');
ok(await vis(p, 'qr') && new URL(p.url()).pathname === '/qr-code/', 'URL propre /qr-code/ affiche le QR code');
ok(/QR/i.test(await p.title()), 'titre dédié : ' + await p.title());
await p.click('.rail a[data-route="count"]'); await p.waitForTimeout(300);
ok(new URL(p.url()).pathname === '/compteur/' && await vis(p, 'count'), 'clic rail → /compteur/ sans rechargement');
await p.goBack(); await p.waitForTimeout(300);
ok(new URL(p.url()).pathname === '/qr-code/' && await vis(p, 'qr'), 'bouton retour → /qr-code/');
await p.close();

p = await open('/utils.html#format');
ok(new URL(p.url()).pathname === '/formateur/' && await vis(p, 'format'), 'ancien lien #format → /formateur/');
await p.close();

p = await open('/signature-email/');
await p.fill('#sg-name', 'Zoé Test'); await p.waitForTimeout(200);
ok((await p.textContent('#sg-pv')).includes('Zoé Test') && (await p.inputValue('#sg-code')).includes('<table'), 'signature : aperçu et HTML mis à jour');
await p.fill('#sg-logo', 'https://exemple.fr/logo.png'); await p.waitForTimeout(200);
ok((await p.inputValue('#sg-code')).includes('<img src="https://exemple.fr/logo.png"'), 'signature : logo https intégré');
await p.close();

p = await open('/mentions-legales/');
ok((await p.textContent('#lg-doc')).includes('Éditeur du site') && (await p.textContent('#lg-doc')).includes('['), 'mentions légales : sections et champs à compléter');
await p.click('#lg-type button[data-v=pc]'); await p.waitForTimeout(200);
ok((await p.textContent('#lg-doc')).includes('Vos droits'), 'confidentialité : rubrique droits RGPD');
await p.close();

p = await open('/banc-typo/');
await p.fill('#bc-size', '24'); await p.dispatchEvent('#bc-size', 'input'); await p.waitForTimeout(500);
await p.reload(); await p.waitForTimeout(600);
ok(await p.inputValue('#bc-size') === '24', 'réglage mémorisé après rechargement');
await p.click('main:not([hidden]) .PageActions .btn'); await p.waitForTimeout(500);
const link = await p.evaluate(() => navigator.clipboard.readText());
ok(/\?s=/.test(link), 'lien de partage généré');
const q = await ctx.newPage(); await q.goto(link); await q.waitForTimeout(800);
ok(await q.inputValue('#bc-size') === '24', 'lien de partage restitue l’état');
await q.close(); await p.close();

p = await open('/redirections-301/');
await p.click('#rd-ex'); await p.waitForTimeout(200);
await p.click('main:not([hidden]) .send-menu summary'); await p.click('main:not([hidden]) .send-list button:has-text("Comparateur")'); await p.waitForTimeout(900);
ok(new URL(p.url()).pathname === '/comparateur/' && (await p.inputValue('#df-a')).includes('Redirect 301'), '« Envoyer vers… » : résultat arrivé dans le comparateur');
await p.close();

p = await open('/compteur/');
await p.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['Un petit texte déposé.'], 'note.txt', { type: 'text/plain' })); document.body.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); });
await p.waitForTimeout(300);
ok(await p.isVisible('dialog.drop-dialog'), 'dépôt global : boîte de choix affichée');
await p.click('dialog [data-i]:has-text("Comparateur")'); await p.waitForTimeout(700);
ok(new URL(p.url()).pathname === '/comparateur/' && (await p.inputValue('#df-a')).includes('petit texte'), 'dépôt global : fichier transmis au comparateur');
await p.close();

p = await open('/mots-de-passe/');
ok((await p.$$('#mp-list li')).length === 5, 'mots de passe : 5 résultats');
await p.click('#mp-mode button[data-v=ph]'); await p.waitForTimeout(150);
ok(/bits/.test(await p.textContent('#mp-ent')), 'phrase de passe : entropie affichée');
await p.click('.lang-btn'); await p.waitForTimeout(400);
ok(/Passwords and IDs|Password/.test(await p.textContent('.rail')), 'FR/EN : barre latérale traduite');
await p.reload(); await p.waitForTimeout(600);
ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'FR/EN : langue mémorisée');
await p.evaluate(() => I18N.set('fr')); await p.close();

p = await open('/qr-code/');
await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(1500);
await ctx.setOffline(true);
const o = await ctx.newPage(); let off = false;
try { await o.goto(B + '/qr-code/', { timeout: 8000 }); await o.waitForTimeout(500); off = await o.isVisible('#view-qr'); } catch (e) { }
ok(off, 'hors ligne : /qr-code/ s’ouvre sans réseau');
await ctx.setOffline(false);

ok(!errs.length, 'aucune erreur JavaScript' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
await br.close(); srv.close();
process.exit(fails ? 1 : 0);
