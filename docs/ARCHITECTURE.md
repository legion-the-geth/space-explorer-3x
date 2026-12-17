# Architecture — Space Explorer 3X

Ce document décrit le prototype PixiJS sur `dev`. [ADR-001](adr/001-simulation-independante.md) fixe la séparation des responsabilités pour la refonte. [First Light](specs/2_IN_PROGRESS/feat-003-first-light.md) encadre l’essai de Three.js et Svelte.

## Essai First Light

Vite construit deux entrées indépendantes. [first-light.html](../first-light.html) monte [App.svelte](../src/firstLight/App.svelte). L’interface lit les mesures de la [simulation](../src/simulation/firstLight.ts) et pilote la [scène Three.js](../src/firstLight/scene.ts). Le prototype reste accessible à la racine.

- [Repère local](../src/firstLight/geometry.ts) — La géante est à l’origine et son rayon sert d’unité. L’axe Z positif pointe vers la lune. Les phases orbitales déterminent la direction commune de l’étoile. La caméra proche de la lune donne sa taille apparente au croissant.
- [Surfaces](../src/firstLight/surfaces.ts) — Un Web Worker génère quatre textures à partir des graines de la fixture. Le [générateur de glace](../src/firstLight/ice.ts) répartit les cellules de référence sur une sphère de Fibonacci perturbée. La lune intégrée utilise la [glace fissurée sur plaques planes](../src/firstLight/iceVariants.ts). Le worker transmet le nombre de plaques avec les textures. La scène utilise la même graine pour construire le maillage.
- [Nuages](../src/firstLight/clouds.ts) — À 3 072 × 1 536, la géante combine une base sRGB et deux masques linéaires dans les canaux R et G d’une texture RGBA. Les valeurs suivantes décrivent le profil de référence. Près des pôles, les turbulences se calculent sur le disque projeté dans le plan XZ local. Pour chaque couche, le rayon vers la caméra traverse deux altitudes. Les bancs occupent de 0,6 à 1,4 % du rayon au-dessus du fond et le voile de 1,7 à 2,5 %. Le même masque donne une base diffuse et des sommets plus lumineux là où la densité est élevée. Le mélange en couleur linéaire plafonne à 75 % pour les bancs et 68 % pour le voile. Les ombres sont projetées à mi-hauteur de chaque couche. Les hauteurs servent uniquement au rendu.
- Les vents décalent les coordonnées des deux masques en fonction de la latitude et de la distance à l’œil. Un fondu entre deux phases décalées d’un demi-cycle limite l’étirement. La boucle visuelle de 16 secondes est indépendante de l’horloge de simulation.
- Le [panneau Nuages](../src/firstLight/CloudPanel.svelte) modifie les [paramètres visuels](../src/firstLight/cloudSettings.ts) par uniformes, sans régénérer les textures. Les ombres suivent l’opacité et l’altitude. La base et le sommet de chaque couche restent ordonnés par pas de 0,1 % du rayon visuel. Le plafond de 8 % sert à l’expérimentation.
- Le worker calcule une [courbe de couverture](../src/firstLight/cloudCoverage.ts) par couche en pondérant les densités par le cosinus de la latitude. Le curseur vise la proportion de surface dont le masque atteint au moins 0,5 avant projection et mouvement. Les canaux B et A conservent les écarts aux valeurs écrêtées de R et G, pour retrouver des motifs dans les zones initialement vides ou saturées. La texture occupe 18 Mio avant mipmaps, soit 9 Mio de plus que la version RG. Le décalage nul conserve les masques de référence. À forte couverture, les creux gardent une densité moindre que les sommets.
- Les deux textures lunaires de 2 048 × 1 024 partagent le même repère. La première contient la couleur sRGB et le masque de lueur en alpha. La seconde contient les normales dans le repère de la lune et la rugosité en alpha, sans conversion colorimétrique. Le niveau de mipmap commun dépend de la taille angulaire du pixel sur la sphère, ce qui évite le flou des UV aux pôles.
- [Matériaux](../src/firstLight/materials.ts) — Les nœuds TSL sont communs aux deux backends du WebGPURenderer de Three.js r187. Sur la géante, la lumière directe décroît avec le cosinus de l’angle d’incidence et une transition resserrée autour du terminateur. Un faible éclairage bleuté préserve les bandes dans la nuit. L’intersection avec le plan des anneaux projette leur ombre sur la géante. La distance du rayon lumineux au centre de la géante masque la lumière sur les anneaux.
- La scène se redessine sur interaction ou redimensionnement. La boucle des vents s’arrête en pause, en mode Base, sur la lune et dans un onglet masqué. Le démontage libère les contrôles, le worker, les textures, les géométries, les matériaux et le moteur.

**Enveloppe d’Auréon, en essai.** En mode **Relief**, la géante n’affiche que le [fond ombré](../src/firstLight/clouds.ts). Une [enveloppe transparente](../src/firstLight/giantShell.ts) enfant du maillage porte les deux couches. Son rayon dépasse de 0,4 % le sommet du voile. Chaque rayon avance par pas courts en hauteur dans les couches et plus longs le long du limbe, jusqu’à 160 pas. Un rayon qui atteint le plancher s’arrête à la base des bancs. Un rayon rasant peut traverser deux fois le sommet des bancs. Le parcours découpe ses pas à ces intersections et impose ailleurs une longueur minimale égale au trajet divisé par 156. Les quatre pas de marge couvrent les deux découpes et les arrondis. Un voile très fin ne peut donc pas épuiser le budget avant les bancs. La hauteur d’une colonne dérive de la densité non écrêtée. Chaque couche accumule sa propre opacité, plafonnée par son opacité maximale, et s’éclaire à son centre optique. Les anneaux sont dessinés en deux moitiés, avant et après l’enveloppe. Comme ils ne la traversent jamais, un point situé au-delà de l’approche la plus proche du centre se trouve derrière elle. Des [points de vue nommés](../src/firstLight/views.ts) et des paramètres d’URL servent aux comparaisons.

**Relief adaptatif d’Auréon.** La [projection commune](../src/firstLight/relief.ts) mesure le diamètre du disque de rayon 1 en pixels CSS. Le décalage du cadrage conserve la focale verticale. La [scène](../src/firstLight/scene.ts) recalcule le facteur à partir de la distance et de la projection courantes, y compris en pause, au redimensionnement et au retour d’Iska. Elle repart des quatre altitudes d’origine, les applique aux uniformes des deux couches et ajuste le rayon de l’enveloppe. Les ombres emploient ces mêmes uniformes. Le témoin et le relief fixe utilisent toujours le facteur 1.

**Limites actuelles.** La géante reste sphérique. En mode **Actuel**, deux échantillons par couche suggèrent le volume des nuages au-dessus d’un fond fixe. L’ombre de la géante sur les anneaux ignore les crêtes. Sur la lune, le maillage modifie la silhouette et la lumière locale, sans ombres portées entre plaques.

### Laboratoire des glaces

Vite sert [glaces.html](../glaces.html) uniquement en développement. Le [worker du laboratoire](../src/firstLight/lab/study.worker.ts) réutilise le parcours sphérique et le calcul des normales de la lune. Les [variantes de matière](../src/firstLight/lab/study.ts) séparent la morphologie des plaques, les fractures secondaires et le masque régional.

First Light et le laboratoire partagent le [matériau de glace](../src/firstLight/glossyIce.ts) et la [géométrie de E](../src/firstLight/plates.ts). Le matériau projette la glace bleutée à partir de la direction locale. Chaque cellule est découpée dans un plan tangent, puis projetée sur un plateau incliné. Les biseaux et les flancs rendent les dénivelés visibles. Leur position est fixe, sans simulation dynamique de la tectonique.

E garde les longues fractures de C et neutralise les contributions des petites plaques à la couleur, aux normales, à la rugosité et à la lueur. Le générateur conserve le nombre de cellules de référence et la séquence de tirages de la matière. Passer de C à E recalcule les textures. Changer la taille des plaques de E réutilise ces textures et reconstruit uniquement le maillage.

### Laboratoire océanique

Vite sert [ocean.html](../ocean.html) uniquement en développement. Le [worker](../src/firstLight/lab/ocean.worker.ts) reçoit la graine de surface de la fixture. Le [générateur](../src/firstLight/ocean.ts) déforme un champ de bruit 3D autour d’axes locaux sur la sphère. La texture linéaire de 2 048 × 1 024 contient le motif des courants dans le canal rouge et trois échantillons de pente dans les autres canaux.

Le [matériau TSL](../src/firstLight/oceanMaterial.ts) colore les courants de l’indigo au bleu pétrole. La normale lisse du globe porte le jour et la nuit. Une normale perturbée anime le reflet de l’étoile. La caméra tourne dans un repère local à éclairage fixe. Aucun calcul de dynamique des fluides ne fait avancer la simulation.

À ×1, les pentes proviennent de la carte d’origine. Pour ×2 et ×4, le worker produit une texture 3D RGBA de 64³ texels (1 Mio), échantillonnée dans le repère local de la sphère avec répétition et filtrage linéaire. De ×2 à ×4, la fréquence spatiale double. Le shader atténue les détails fins selon la surface couverte par un pixel. Le changement de finesse conserve le maillage, la carte des courants et la phase.

Pour animer les pentes, le shader applique deux rotations successives dans les plans XY et YZ. La seconde utilise la composante Y issue de la première. La longueur de chaque perturbation reste constante tandis que sa direction change. Le reflet conserve ainsi une étendue plus stable à caméra fixe.

**Nuages océaniques.** Le [générateur](../src/firstLight/oceanWeather.ts) calcule dans le worker une carte linéaire de 2 048 × 1 024, soit 8 Mio avant mipmaps. Le rouge code les formations, le vert le relief local et les deux derniers canaux les détails des crêtes. L’histogramme pondéré par latitude de la géante sert aussi à régler la fraction du globe où le masque décalé atteint 0,5. Cette fraction est indépendante de la projection et de l’épaisseur.

Le [shader TSL](../src/firstLight/oceanClouds.ts) parcourt une enveloppe sphérique dont la base se situe à 0,4 % du rayon au-dessus de l’eau. La silhouette peut dépasser le disque. Chaque rayon accumule l’opacité sur 12 à 64 pas selon la longueur traversée, avec arrêt anticipé dans les cœurs opaques. Trois sondages vers l’étoile depuis la profondeur moyenne visible approchent les ombres internes. Cinq sondages depuis l’eau atténuent la lumière et le reflet sous les bancs.

**Mouvement du ciel.** Le laboratoire calcule deux matrices de rotation à partir de phases indépendantes. La première ramène les directions dans le repère du ciel en dérive (un tour en 20 minutes à 100 %). La seconde tourne autour de l’axe qui sert à générer la spirale. Le générateur atténue les déformations près de l’œil pour le garder sur cet axe. À la périphérie du cyclone, le shader fond les bras dans la carte du ciel en dérive.

**Rotation différentielle.** Le [shader](../src/firstLight/oceanClouds.ts) utilise la période des bras comme référence. Une phase supplémentaire mesure l’avance du mur de l’œil sur les bras. À ×2,5, le mur gagne un tour et demi à chaque tour des bras. Dans les bras intérieurs, deux lectures de la même carte se relaient en fondu sur des intervalles de 15°. La déformation décroît avec la distance à l’axe et s’annule avant le raccord extérieur. Cette approximation préserve la spirale au fil des tours. Pendant le fondu, certains détails peuvent s’adoucir. La couverture dense est calibrée sur la carte initiale.

Le mode rigide et le facteur ×1 utilisent le même chemin sans déformation. Le laboratoire mémorise l’avance relative pendant la comparaison. Les cases de dérive et de rotation suspendent chacune leur mouvement sans changer les réglages.

Les rayons de la caméra, l’ombrage interne et les ombres sur l’eau utilisent le même échantillonnage. Régler la période conserve la phase. En mode **Eau seule**, toutes les phases du ciel restent figées. La pause, les onglets masqués et la préférence de mouvement réduit suspendent l’animation. Le laboratoire reste hors build.

**Comparateur de relief.** La [projection](../src/firstLight/relief.ts) utilise le disque de l’eau, centré sur l’axe de la caméra. Pour une sphère unité à la distance `d` et une focale verticale `f` en pixels CSS, les rayons tangents donnent le diamètre `2f / √(d² − 1)`. Les trois raccourcis inversent cette relation. La focale tient compte du champ vertical et de la hauteur CSS du canvas. Le ratio de pixels du tampon reste indépendant.

Au zoom et au redimensionnement, le [laboratoire](../src/firstLight/lab/ocean.ts) applique la même épaisseur à l’échelle de l’enveloppe et à l’uniforme partagé par les nuages et leurs ombres. Seul l’affichage du curseur est arrondi. Le paramètre `dawn` avance les phases de l’eau et du ciel de 480 s à partir des réglages initiaux. La carte météo, la graine et les mesures de la simulation restent inchangées.

### Laboratoire solaire

Vite sert [soleil.html](../soleil.html) en développement. La [scène](../src/firstLight/lab/solar.ts) anime séparément la rotation du groupe stellaire, la convection et les projections. Les cadrages rapprochés retrouvent les filaments dans le repère du corps. Le bouton Globe revient à l’angle initial de la caméra sans rembobiner l’astre.

Le [worker](../src/firstLight/lab/solar.worker.ts) génère un [volume périodique](../src/firstLight/lab/solarField.ts) de 128³ texels RGBA (8 Mio) à partir de la graine de surface. Les canaux rouge et vert décrivent la proximité des bords et des centres de cellules. Les deux autres portent des fluctuations indépendantes. La [photosphère](../src/firstLight/lab/solarMaterial.ts) déforme les coordonnées de lecture et combine deux échelles de cellules. Les détails fins s’atténuent selon la taille du pixel sur la sphère. Dix positions de taches sont composées à la main sur les deux hémisphères. Le nombre active les premières positions dans un ordre stable, avec une échelle commune de rayon et une intensité indépendante. Au-delà de 100 % de finesse, le rayon maximal des tourbillons varie en raison inverse de la fréquence des granules.

La couronne se dessine sur les faces arrière d’une sphère plus grande. La distance minimale du rayon de vue au centre donne l’altitude apparente au-dessus du limbe. L’activité varie selon la direction et le temps. Le disque occulte cette enveloppe. Les [arches et fontaines](../src/firstLight/lab/solarPlasma.ts) suivent des courbes en 3D ancrées sous la surface, regroupées en rubans orientés vers la caméra. Deux maillages alternatifs partagent la commande des arches. Un troisième porte les fontaines. Leurs positions sont composées pour l’étude et la graine fait varier les brins. La lumière se déplace le long des brins, les fontaines s’évasent puis s’effacent pendant la retombée. Ces effets artistiques n’interviennent pas dans l’éclairage des planètes.

**Comparateur d’Héméra.** La variante entrelacée utilise 80 segments par fil contre 48 pour le témoin. Les brins tournent par groupes de quatre autour d’une courbe commune, avec une amplitude qui s’annule aux pieds. La hauteur relative de chaque boucle dans son groupe d’arches détermine une teinte constante et une largeur moyenne. Seule la luminosité voyage. La dérivée écran du ruban élargit et atténue les cœurs sous le pixel. Le mélange ajoute l’émission et atténue le fond selon la densité du brin uniquement lorsque le rayon de vue passe devant le disque. Les croisements restent une approximation sans tri individuel des fils.

Pour les deux variantes historiques, la hauteur des fontaines est plafonnée par le réglage des arches et par 100 %. Quand on masque les arches, seul le second plafond reste actif. Au-delà de 100 %, le curseur des fontaines accroît leur luminosité. Le [laboratoire](../soleil.html) conserve l’ouverture historique et applique les profils sans modifier la phase du plasma ni la rotation en cours.

**[Nappes de plasma](../src/firstLight/lab/solarSheets.ts).** Chaque région reprend les coordonnées des arches ou des fontaines du témoin. Deux ou trois nappes se déploient dans le repère du corps. Le shader courbe une grille le long de la trajectoire, resserre ses pieds et la plisse dans la profondeur. Cinq instances décalées dans l’épaisseur simulent la densité de chaque nappe. Trois lectures du volume de convection transportent les turbulences le long du flux et érodent ses bords. La contribution des plis vus de profil s’atténue pour limiter les arêtes lumineuses. La transparence des couches reste approximative.

La graine fixe les périodes par région et les déphasages. Le sommet se vide pendant le déclin de l’arche. Pour une fontaine, le front et la traîne parcourent une trajectoire de montée puis de retombée. Les hauteurs des deux familles se règlent indépendamment. Le mode **Rasant** resserre aussi l’écartement des pieds. Les nappes et les gerbes sont dessinées uniquement dans les variantes qui les utilisent.

**Horloges visuelles.** Deux accumulateurs intègrent le temps écoulé multiplié par chaque vitesse. La convection entraîne la photosphère et la couronne. Les projections entraînent les arches et les fontaines dans toutes les variantes. Modifier un taux conserve les deux phases. Le paramètre `t` initialise les deux horloges et la rotation. En pause, le curseur déplace seulement les projections. Aucune de ces opérations ne fait avancer la simulation.

Dans une région, les nappes commencent et finissent en décalé. L’ensemble atteint sa pleine hauteur à 30 % du cycle et entame sa résorption à 60 %. À 90 %, la dernière nappe disparaît. Le dernier dixième sépare deux apparitions. Chaque région conserve sa propre période.

## Vue d'ensemble du prototype

L'application suit une architecture en 3 couches séparées par domaine de responsabilité :

```
src/
├── core/     → Moteur : caméra, input, gestion des vues (PixiJS)
├── game/     → Logique métier : modèles, génération procédurale
├── ui/       → Composants de rendu : grille, HUD, panneaux
└── main.ts   → Point d'entrée, orchestration globale
```

---

## Couches

### `core/` — Moteur

| Fichier | Rôle |
|---|---|
| `Camera.ts` | Viewport avec pan/zoom et interpolation smooth (lerp) |
| `InputManager.ts` | Souris (pan, zoom molette, clic) + clavier (ESC, espace) |
| `ViewManager.ts` | Bascule entre la vue Galaxie et la vue Système |

**Pattern ViewManager** : deux `Container` PixiJS séparés (`galaxy`, `system`) dont seul l'actif est visible. Le ViewManager expose ces containers pour que les systèmes de rendu y attachent leurs graphiques.

```typescript
// Exemple d'utilisation
viewManager.showSystemView(systemId); // cache galaxy, affiche system
viewManager.showGalaxyView();         // retour à la carte
```

---

### `game/` — Logique métier

| Fichier | Rôle |
|---|---|
| `StarSystem.ts` | Type/modèle d'un système stellaire (id, nom, position, étoile) |
| `generation/constants.ts` | Paramètres de génération (espacement grille, jitter, probabilités) |
| `generation/SeededRandom.ts` | RNG déterministe — méthodes : `random()`, `range()`, `gaussian()`, `weightedChoice()` |
| `generation/StarGenerator.ts` | Génère les propriétés d'une étoile (type spectral, T°, masse, couleur) |
| `generation/UniverseGenerator.ts` | Génère les systèmes dans une région, placement, nommage |

#### Pipeline de génération

```
universeSeed
  └── getSystemSeed(x, y)         → seed déterministe par coordonnée
        └── new SeededRandom(seed) → RNG local isolé
              ├── rng.random()     → test spawn (80%)
              ├── rng.range()      → jitter de position
              └── StarGenerator.generate(seed)
                    └── generateSystemName() → "SEC-A7-M142"
```

#### Placement grille + jitter

1. Grille régulière de pas `STAR_GRID_SPACING`
2. Chaque cellule : probabilité 80% de spawn (`STAR_SPAWN_PROBABILITY`)
3. Si spawn : décalage aléatoire dans la cellule (`STAR_JITTER`) pour éviter l'aspect artificiel

---

### `ui/` — Rendu

| Fichier | Rôle |
|---|---|
| `Grid.ts` | Grille infinie adaptative avec 4 niveaux de détail selon le zoom |
| `HUD.ts` | Overlay HTML : coordonnées caméra, niveau de zoom, infos du système actif |
| `SystemDetailView.ts` | Panneau de détails dans la vue système (propriétés de l'étoile) |

---

## Conventions spatiales

| Concept | Valeur |
|---|---|
| Échelle | 1 unité = 0,1 année-lumière |
| Taille d'un secteur | 3 000 unités = 300 AL |
| Identifiant de secteur | Base-26 + numéro : `A0`, `B5`, `AA12`… |
| Nom affiché du système | `SEC-[SectorId]-[StarType][LocalId]` — ex: `SEC-A7-M142` |
| ID interne du système | `sys_x_y` — clé dans le state, jamais affiché |

---

## State Management (Zustand)

Options de janvier, non implémentées sur `dev`. Le [prototype de découverte](https://github.com/legion-the-geth/space-explorer-3x/blob/9b1a4409109489e71742c8c0f1eb731b739f7c12/src/stores/useDiscoveryStore.ts) existe sur la branche expérimentale.

| Store | Domaine |
|---|---|
| `usePlayerStore` | Position joueur, ressources, inventaire |
| `useUniverseStore` | Systèmes connus, connexions (lignes de saut) |
| `useDiscoveryStore` | États de découverte : `UNKNOWN → VISIBLE → REACHABLE → VISITED → SCANNED` |
| `useUIStore` | Mode vue actif, système sélectionné, panneau ouvert |

---

## Sauvegarde prévue — stratégie "Seed + Delta"

- **Seed** : recrée l'univers entier de façon déterministe
- **Deltas** : seuls les changements sont persistés (systèmes découverts, ressources, position)
- **Taille estimée** : < 100 KB pour 1 000+ systèmes découverts
- **Storage** : IndexedDB (principal) + Export/Import JSON (backup manuel)

---

## API PixiJS v8

> Décision [DEC-006] dans [AGENTS.md](../AGENTS.md).

Le style de stroke est passé directement à `.stroke()`, non défini en amont :

```typescript
// ✅ v8
graphics
  .moveTo(x, y)
  .lineTo(x2, y2)
  .stroke({ width: 1, color: 0xffffff, alpha: 0.5 });

// ❌ v7 (deprecated — à ne pas utiliser)
graphics.lineStyle({ width: 1, color: 0xffffff });
graphics.moveTo(x, y);
graphics.lineTo(x2, y2);
graphics.stroke();
```

---

*Dernière mise à jour : 2026-12-13*
