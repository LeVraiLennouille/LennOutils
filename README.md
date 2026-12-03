# LennOutils

Outils gratuits (images, couleurs, PDF, web, dev), 100 % côté navigateur.

## Commandes

| Commande | Effet |
|---|---|
| `npm install` | installe esbuild et Playwright (build et tests) |
| `npm test` | tests unitaires (QR, comparateur, formateurs, CSV, compteur) et tests du build |
| `npm run build` | génère `dist/` : JS/CSS/HTML minifiés, `?v=hash`, une page par outil, sitemap, service worker |
| `npm run smoke` | parcours de bout en bout sur `dist/` (URL propres, partage, dépôt global, hors ligne…) |
| `npm run a11y` | audit d'accessibilité (noms, titres, landmarks, contrastes, clair et sombre) |
| `npm run vendor` | télécharge les bibliothèques PDF du CDN dans `js/vendor/npm/` (à lancer une fois, avec réseau) |

Déployez le contenu de `dist/` (aucune configuration serveur requise : chaque outil est un dossier `/<outil>/index.html`).

## Traduction EN

`js/i18n-en.js` contient le dictionnaire FR → EN. Dans la console, `I18N.missing()` liste les textes encore non traduits de l'outil affiché ; ajoutez-les au dictionnaire.
