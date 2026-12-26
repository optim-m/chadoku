# Chadoku

Un jeu de logique pour iPhone, jouable dans le navigateur : **https://optim-m.github.io/chadoku/**

![Accueil, une grille en cours et une grille extrême](apercu.png)

## Règles

- Un chat par couleur, un par ligne et un par colonne.
- Deux chats ne se touchent jamais, même en diagonale.
- Un tap barre une case, un glissement en barre plusieurs, un double tap tente un chat.
- Une erreur coûte un poisson sur trois. Sans poisson, la grille est perdue.

Le jeu compte 300 niveaux, six styles de grilles, un mode au hasard et des grilles extrêmes. Il a un mode jour et un mode nuit, au choix ou selon l'iPhone. Chaque grille a une seule solution, qui se trouve sans deviner.

## Installer sur l'iPhone

Ouvrir le lien dans Safari, puis Partager et « Sur l'écran d'accueil ». Le jeu marche ensuite hors ligne. La progression reste sur l'appareil.

« Ma sauvegarde », sur l'accueil et dans les réglages, donne un code qui contient toute la progression : à garder dans Notes, puis à recoller après une réinstallation ou sur un autre iPhone.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/` | Le jeu : règles et indices (`logic.js`), grilles (`levels.js`), dessins (`cats.js`), animations (`fx.js`), code de sauvegarde (`code.js`), partie (`game.js`) |
| `web/` | Ce qu'ajoute la version en ligne : hors ligne, installation, icône, police |
| `tools/` | Fabrication de la version en ligne et des grilles ; dessin des chats (`tools/chats/`) |
| `test/` | Essais dans un iPhone simulé (Playwright) |

Les autres fichiers à la racine (`index.html`, `game.js`, `sw.js`, icônes…) sont la version en ligne, servie par GitHub Pages. `npm run build` les fabrique depuis `src/` et `web/` : ne pas les modifier à la main.

## Modifier le jeu

```
npm install
npx playwright install chromium
npm run build
npm test
```

À chaque livraison, augmenter `VERSION` dans `src/game.js` et `version` dans `package.json` : le numéro s'affiche sur l'accueil et dans les réglages.

Changer les couleurs sans toucher aux grilles : modifier `--c0` à `--c9` dans `src/index.html` et `PAL` dans `tools/colorize.js`, puis `node tools/colorize.js repeindre`. `node test/lisible.js` vérifie que les dix couleurs restent assez éloignées.

Changer les chats : `tools/chats/dessin.js` dessine une tête en SVG (dix pelages), `poses.js` liste les trente mimiques. `node tools/chats/essai.js /tmp/chats.png` en montre une planche, puis `node tools/chats/planches.js` écrit les images de `src/` (il faut Python et Pillow).

Refaire les grilles : `node tools/generate.js 5` remplit la réserve pendant cinq minutes, puis `node tools/colorize.js` choisit les grilles et écrit `src/levels.js`. Il faut alors augmenter `GRIDS` dans `src/game.js`.

## Crédits

Police [Fredoka](https://github.com/hafontia/Fredoka-One), sous licence SIL Open Font 1.1 (texte dans `web/fredoka-OFL.txt`).
