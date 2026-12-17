# 🌌 Space Explorer 3X

Un jeu d'exploration spatiale contemplative et sans combat, axé sur la découverte scientifique et la construction d'un réseau de connexions interstellaires.

> **Inspiré par** : No Man's Sky (exploration) + Stellaris (gestion) − Combat = Space Explorer 3X

## ✨ Concept

Une anomalie gravitationnelle vous a transporté dans un système inconnu. Vos observations ne correspondent à aucune région connue de la Voie lactée. Avez-vous changé de galaxie ?

À bord d’un vaisseau scientifique, vous cartographiez les étoiles, cherchez de quoi vous ravitailler et choisissez les risques à prendre pour mieux comprendre ces mondes.

## État du projet

Le prototype de `dev` permet de parcourir la carte et d’observer une étoile. Les [essais de janvier](https://github.com/legion-the-geth/space-explorer-3x/tree/9b1a4409109489e71742c8c0f1eb731b739f7c12) contiennent aussi le scan, les sauts et les orbites. Le [système de référence](src/simulation/firstLight.ts) de [First Light](docs/specs/2_IN_PROGRESS/feat-003-first-light.md) se teste sous Node avec `npm test -- --run`. Le premier essai visuel présente la géante annelée et sa lune glacée, à partir des [références retenues](docs/PROJECT.md#direction-artistique).

## 🚀 Démarrage rapide

Avec Node.js et npm, depuis la racine du dépôt sur `feat-003-first-light` :

```bash
npm ci
npm run dev
```

**First Light** — Ouvrir [Auréon et sa lune Iska](http://localhost:5173/first-light.html). Glisser avec le bouton gauche pour tourner autour de la cible et utiliser la molette pour régler la distance. Choisir la géante ou la lune avec les boutons, à la souris ou avec Tab puis Entrée. La flèche circulaire réinitialise la caméra. H masque ou réaffiche l’interface. Échap réaffiche les commandes, ferme les réglages des nuages ou revient au cadrage initial de la géante.

Sur la géante, **Pause** fige les vents. Comparer **Base** (bandes et vortex), **Couches** (bancs et filaments en altitude) et **Ombres** (projection de leurs ombres). **Animer** reprend au même instant. La [vue figée](http://localhost:5173/first-light.html?still) et la préférence système de réduction des mouvements démarrent en pause.

Ouvrir **Nuages** ou accéder directement aux [réglages en pause](http://localhost:5173/first-light.html?clouds&still). Cliquer sur les pastilles pour changer les deux teintes des **Bancs bas** et la couleur du **Voile haut**. Les codes hexadécimaux indiquent les teintes avant éclairage. **Palette d’origine** restaure les trois couleurs en conservant les curseurs.

**Relief** fait passer les bancs et le voile dans une enveloppe en relief, à la manière de Nérée. **Limbe** laisse leurs crêtes dépasser du disque. **Profil 2** reprend le réglage préféré du 14 décembre. Les liens de comparaison acceptent `relief=enveloppe`, `limbe=0`, `profil=2`, `mode=0`, `1` ou `2`, `t=` en secondes et `vue=ouverture`, `pres`, `recul`, `aube`, `anneaux-nord` ou `anneaux-sud`, par exemple le [terminateur rasant au profil 2](http://localhost:5173/first-light.html?clouds&still&vue=aube&profil=2&relief=enveloppe).

**[Auréon en relief adaptatif](http://localhost:5173/first-light.html?clouds&still&profil=coton&relief=adaptatif&vue=recul)** — Matthieu a retenu **Coton** avec **Adaptatif** et **Limbe** pour Auréon. L’ouverture sans paramètres conserve le témoin. **Coton** reprend les opacités et couvertures du profil 2, avec des bancs à 0,3–1 % et un voile à 1,5–2 % du rayon. Comparer **Relief fixe** et **Adaptatif** à **700 px**, **500 px** et **280 px**. Les deux modes activent le relief. Maintenir le bouton du milieu et glisser pour juger la transition au zoom continu. Les onglets indiquent les altitudes à l’écran, les curseurs règlent le profil de référence. **Relief** dans le pied de page permet de revenir au témoin puis au dernier mode de relief.

Ajuster l’opacité, la couverture et les deux altitudes de chaque couche. La couverture estime la part du globe où la densité de la couche atteint au moins 50 %. Pour monter les bancs au-delà du voile actuel, relever d’abord le sommet puis la base du voile. **Altitudes ×2** double les altitudes de référence des deux couches en conservant les autres réglages. **Réinitialiser** restaure les deux couches, couleurs comprises. Les réglages restent actifs pendant la visite et se réinitialisent au rechargement.

Choisir **Lune** et tourner doucement autour de la frontière entre jour et nuit pour observer les reflets sur les 194 plaques inclinées de la variante E ×2 et la lueur turquoise des fractures. Le moteur actif apparaît en haut à droite. [Forcer WebGL 2](http://localhost:5173/first-light.html?webgl) permet de comparer le rendu ou de réessayer après un échec WebGPU. Les textures sont calculées sur place au chargement.

**[Laboratoire solaire](http://localhost:5173/soleil.html)** — En développement, l’ouverture conserve le témoin. Essayer [Héméra en mouvement](http://localhost:5173/soleil.html?profil=hemera) puis comparer les deux profils en pause. Le changement de profil préserve le cadrage, la phase et la case de rotation. Les boutons 0, 20 et 40 % isolent le scintillement. Décocher **Rotation du corps** pour voir la convection seule sur le disque.

[Étude des nappes de plasma](http://localhost:5173/soleil.html?plasma=nappes&vue=arc&still) — Les boutons **Calme**, **Rasant** et **Nappes** permettent de comparer l’étoile sans projections, l’activité à 20 % et les nappes déployées. **Base** et **Fils** rappellent les deux techniques précédentes. Ces cinq boutons conservent la surface, la phase et la caméra. Dans une URL sans profil explicite, `plasma=nappes`, `plasma=rasant`, `plasma=calme`, `plasma=fils` et `plasma=base` partent des réglages d’Héméra avec dix taches à 80 % de taille.

[Voir naître la grande arche](http://localhost:5173/soleil.html?plasma=nappes&vue=arc&t=6.3). Dans **Vitesses**, le profil Héméra règle **Convection** à 110 % pour la surface et la couronne et **Arcs et jets** à 15 % pour les projections. Pour retrouver le rendu validé le 18 décembre, sélectionner **Nappes**, puis régler **Convection à 132 %** et **Arcs et jets à 8 %**. Mettre l’un des deux curseurs à zéro pour isoler l’autre mouvement. La rotation reste indépendante.

En pause, déplacer **Temps des arcs et jets** de 0 à 12 s pour parcourir un cycle à surface et rotation fixes. Examiner le déclin vers 3,8 s, le repos à 5,5 s et la remontée vers 8,2 s. Les secondes du curseur sont celles des projections. À 15 %, une seconde du curseur correspond à environ 6,7 secondes à l’écran. Comparer les vues **Arche**, **Disque** et **Fontaine**. Désactiver **Absorption devant le disque** pour isoler l’émission des fils ou des nappes.

On peut également ajouter `vue=jet`, `scintillement=0`, `fils=0`, `absorption=0`, `t=60` (phase initiale de 60 s) et `webgl` pour forcer WebGL 2. Glisser pour tourner, zoomer à la molette, masquer les commandes avec H et les retrouver avec H ou Échap. **Réinitialiser** ramène au globe témoin à zéro seconde et conserve la pause éventuelle.

**[Laboratoire des glaces](http://localhost:5173/glaces.html?mode=C)** — Avec `npm run dev`, comparer la glace initiale (A), les blocs polis (B), la glace fissurée (C), la glace mixte (D) et les plaques planes (E). La caméra reste en place. Changer de graine pour générer une autre surface. Sur [E ×2](http://localhost:5173/glaces.html?mode=E&factor=2), seules les faces du maillage délimitent les plaques. Les boutons ×2, ×6, ×8 et ×12 règlent leur surface moyenne par rapport à B. Le laboratoire reste en dehors du build du jeu.

**[Laboratoire océanique](http://localhost:5173/ocean.html)** — En développement, observer Nérée (FL-01 c) en **Jour**, **Rasant** et **Croissant**. Glisser pour tourner, zoomer à la molette. En [pause](http://localhost:5173/ocean.html?still), alterner entre **Eau seule**, **Nuages** et **Ombres**. Les deux derniers modes montrent la même couche, avec ses ombres sur l’eau dans le troisième. Régler la couverture dense de 15 à 40 % et l’épaisseur maximale de 0,5 à 5 % du rayon visuel.

**Cyclone de Nérée.** Passer de **Rigide** à **Différentielle** à caméra fixe. Décocher **Dérive** pour observer la rotation sur place. Décocher **Tour des bras extérieurs** pour arrêter toute la rotation locale. Les curseurs conservent leurs valeurs. La dérive va de 100 à 400 %, le tour des bras de 120 à 600 s. En mode différentiel, **Près de l’œil** règle le facteur de vitesse de ×1 à ×4 et indique la période correspondante.

**[Cyclone à l’aube](http://localhost:5173/ocean.html?still&dawn)** — La vue **Rasant** s’ouvre en pause quand les crêtes orangées sortent de la nuit. Choisir **700 px**, **500 px** ou **280 px** pour retrouver le même diamètre du globe en changeant d’angle. Comparer **2 % fixe**, **5 % fixe** et **Adaptatif**. Dans ce dernier mode, la molette fait varier l’épaisseur entre les deux bornes. Revenir à un mode fixe pour reprendre le curseur à la main. Passer de **Nuages** à **Ombres** pour isoler les ombres sur l’eau.

Déplier **Réglages de l’eau** pour isoler les courants (reflet à 0 %), lisser le reflet (scintillement à 0 %) ou comparer les éclats ×1, ×2 et ×4. **Réinitialiser** conserve la caméra et restaure les phases de l’ouverture, y compris à l’aube. Le [profil de référence](docs/RENDU_ASTRAL.md#nérée-en-mouvement) associe 15 % de contraste, 50 % de reflet et 150 % de scintillement en ×4. Le ciel retrouve ses ombres portées, 20 % de couverture, 2 % d’épaisseur fixe et 240 % de dérive. Les bras tournent en 360 s, le mur de l’œil en 90 s (×4). [Forcer WebGL 2 à l’aube](http://localhost:5173/ocean.html?webgl&still&dawn).

**Prototype PixiJS** — Ouvrir http://localhost:5173. Utiliser la molette pour zoomer, le bouton milieu ou Espace + glisser pour se déplacer, le clic gauche pour examiner une étoile et Échap pour revenir.

Les [conventions](docs/CONVENTIONS.md) détaillent le build, le formatage et les limites des contrôles actuels.

## 🛠️ Prototype actuel

| Domaine | Outil |
|---|---|
| Langage | TypeScript (strict mode) |
| Bundler | Vite 6 |
| Rendering | PixiJS 8 |
| État | Zustand 5 disponible, sans store actif sur `dev` |
| Persistance | `idb` installé, sauvegarde et transfert JSON prévus |
| Génération | `seedrandom` (RNG déterministe) |
| Tests | Vitest sous Node pour la génération, la simulation et les surfaces |
| Lint/Format | ESLint + Prettier |

## 📚 S’orienter

- [Vision du jeu](docs/PROJECT.md) et [jalons de la refonte](docs/ROADMAP.md)
- [Index documentaire](DOC_INDEX.md) et [historique](CHANGELOG.md)
- [GitHub Issues](https://github.com/legion-the-geth/space-explorer-3x/issues) pour le suivi des travaux
- [Instructions de contribution](AGENTS.md)

Projet solo en pré-alpha (0.0.0). Licence à définir.
