# Changelog

Tous les changements notables de ce projet sont documentés dans ce fichier.

---

## [Unreleased]

- [#14](https://github.com/legion-the-geth/space-explorer-3x/issues/14) — Migration de la configuration ESLint 9, correction des erreurs TypeScript et test de reproductibilité des étoiles du prototype.

### First Light — 18 décembre 2026

- [Référence artistique d’Héméra validée](docs/specs/2_IN_PROGRESS/feat-003-first-light.md#rythme-des-nappes--18-décembre-2026) avec les nappes, la convection à 132 % et les arcs et jets à 8 %. L’étude des anneaux d’Auréon et de la ceinture de FL-01 vient ensuite.
- Héméra dispose de deux vitesses indépendantes pour la convection et les projections. Les nappes et les gerbes partagent leur activité en trois temps égaux de montée, maintien et résorption.
- [Laboratoire d’Héméra](docs/specs/2_IN_PROGRESS/feat-003-first-light.md#nappes-de-plasma--18-décembre-2026) avec nappes de plasma, fontaines intermittentes et trois niveaux d’activité à comparer. En pause, un curseur parcourt le cycle du plasma à rotation fixe.

### First Light — 17 décembre 2026

- [Comparateur d’Héméra](docs/specs/2_IN_PROGRESS/feat-003-first-light.md#comparateur-dhéméra--17-décembre-2026) dans le laboratoire solaire. Deux profils, réglages des taches et du scintillement, filaments entrelacés et vue de la grande arche devant le disque avec absorption facultative.

- **Héméra** est le nom retenu pour l’étoile de FL-01. La [revue des deux études solaires](docs/MATRICE_ASTRES.md#étoiles--intentions-du-16-décembre-2026) distingue les réglages préférés du laboratoire et les pistes à essayer sur les filaments.

### First Light — 16 décembre 2026

- [Laboratoire solaire](soleil.html) de développement avec granulation animée, taches, couronne, arches et fontaines de plasma. Trois cadrages permettent de séparer la rotation du corps de l’évolution de sa matière.

- La [matrice de génération des astres](docs/MATRICE_ASTRES.md) rassemble les premiers résultats des laboratoires de glace, d’océan et de nuages. Chaque revue concluante l’enrichit pour préparer la génération des mondes.

### First Light — 15 décembre 2026

- Matthieu retient [Coton avec le limbe visible et la loupe adaptative](docs/RENDU_ASTRAL.md#géantes-gazeuses-et-anneaux) comme référence artistique d’Auréon. L’ouverture conserve le témoin historique.
- [Captures hors écran sur Intel UHD 630](docs/specs/2_IN_PROGRESS/feat-003-first-light.md#captures-sur-intel-uhd-630--15-décembre-2026) en WebGPU et WebGL 2. La [méthode d’étude 3D](docs/ETUDES_3D.md) détaille les comparaisons et la revue croisée avec Claude Code.

- [Comparateur de relief d’Auréon](docs/RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) dans **Nuages**. Le profil **Coton** permet de comparer les altitudes fixes ou adaptatives à 700, 500 et 280 px. Correction de la disparition des bancs sous un voile très mince.

- Essai du relief d’Auréon dans First Light. **Relief** place les bancs et le voile dans une enveloppe éclairée à leur altitude, à la manière de Nérée. **Limbe** laisse leurs crêtes dépasser du disque, devant ou derrière les anneaux. Le rendu actuel reste le témoin et **Profil 2** reprend le réglage préféré du 14 décembre.

- Matthieu valide le [relief adaptatif de Nérée](docs/RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) de 2 à 5 % au zoom continu. Le fondu des ombres sur l’eau reste à essayer.

- Le [laboratoire de Nérée](ocean.html) compare le relief fixe à 2 % ou 5 % et un relief adaptatif selon le diamètre du globe. Les raccourcis 700, 500 et 280 px conservent l’angle de vue. Le lien **Cyclone à l’aube** fige la sortie de nuit à 480 s pour examiner les sommets et les ombres sur l’eau.
- L’ouverture et la réinitialisation reprennent le mouvement validé par Matthieu, avec 240 % de dérive, 360 s pour les bras et 90 s près de l’œil. Le relief de référence reste à 2 % fixe.

### First Light — 14 décembre 2026

- Matthieu valide le [mouvement des nuages de Nérée](docs/RENDU_ASTRAL.md#nérée-en-mouvement). Son réglage de référence associe 240 % de dérive, un tour des bras en 360 s et une vitesse quadruplée près de l’œil, soit un tour en 90 s. Les réglages de démarrage du laboratoire restent inchangés.

- Sur Nérée, les modes **Rigide** et **Différentielle** permettent de comparer le mouvement des nuages. Par défaut, la dérive est à 200 %, les bras tournent en 300 s et le mur de l’œil en 120 s. Deux cases permettent de suspendre séparément la dérive et la rotation. Les ombres suivent les deux mouvements. Le laboratoire démarre à 20 % de couverture dense et 2 % d’épaisseur maximale.

- Les fiches affichent les noms validés Auréon (géante annelée) et Iska (lune glacée). Le laboratoire présente Nérée (monde océanique). Les désignations FL-01 et les graines restent inchangées.

- Le [laboratoire océanique](ocean.html) montre une couche de nuages en dérive lente, ses sommets au crépuscule et ses ombres sur l’eau. La couverture, l’épaisseur et la vitesse sont réglables. Le mode **Eau seule** conserve le rendu validé de FL-01 c.

- Le reflet océanique garde une forme plus stable pendant le scintillement. Le laboratoire démarre désormais en ×4, avec les courants à 15 %, le reflet à 50 % et le scintillement à 150 %.

- Dans le laboratoire océanique, comparer trois finesses de scintillement à caméra fixe. Le réglage initial passe à 13 % de contraste des courants, 50 % de reflet et 150 % de scintillement, avec les éclats ×2.

- [Laboratoire océanique](ocean.html) en développement ([#1](https://github.com/legion-the-geth/space-explorer-3x/issues/1)). Trois cadrages de FL-01 c sans nuages permettent de comparer les courants bleus, le reflet stellaire et le scintillement réglable.

- La géante annelée et sa lune glacée E ×2 constituent la première référence visuelle retenue pour [First Light](docs/specs/2_IN_PROGRESS/feat-003-first-light.md#référence-visuelle-et-prochaine-observation). Les [essais au voile sombre](docs/RENDU_ASTRAL.md#un-voile-sombre-sur-des-bancs-colorés) sont reproductibles depuis le panneau Nuages.

- Trois sélecteurs de couleur dans **Nuages** permettent de teinter les bancs et le voile en direct. **Palette d’origine** restaure les couleurs sans toucher aux autres réglages.

- Le panneau **Nuages** permet de comparer en direct l’opacité, la couverture et les altitudes de chaque couche. Un préréglage double les altitudes et une commande restaure les valeurs de référence.

- Les deux couches de la géante gagnent en largeur et en épaisseur. Le voile crème laisse mieux voir les bancs inférieurs et les bandes bleu pétrole.

- La géante présente un croissant plus contrasté à l’ouverture. Les nuages, les vents et les ombres entre couches gardent leurs réglages.
- La lune de First Light utilise désormais les 194 plaques inclinées de E ×2 et la glace fissurée du laboratoire.

- La géante gagne deux couches de nuages animées, leurs ombres et des tourbillons polaires. Trois modes de comparaison et une pause permettent d’isoler le relief des nuages. L’animation respecte la préférence de mouvement réduit.
- E ×2 devient la référence visuelle retenue pour la lune. Les variantes C et D restent disponibles dans le laboratoire.

- Les plaques planes de E gagnent un réglage ×2. La géométrie dessine seule les bords des blocs sur la glace fissurée, sans second réseau de joints.
- [Laboratoire des glaces](glaces.html) en développement ([#1](https://github.com/legion-the-geth/space-explorer-3x/issues/1)). Cinq études de matière à graine et caméra contrôlables, dont une glace mixte et de grandes plaques planes. La [génération par régions](docs/RENDU_ASTRAL.md#de-la-graine-aux-régions) précise la direction du futur simulateur.

- [#1](https://github.com/legion-the-geth/space-explorer-3x/issues/1) — Les plaques de la lune glacée gardent leur forme aux pôles. La lumière accroche les arêtes et se reflète différemment sur la glace polie et le givre. Les fractures turquoise suivent le relief.

### First Light — 13 décembre 2026

- [#1](https://github.com/legion-the-geth/space-explorer-3x/issues/1) — Premier gros plan interactif sur `/first-light.html` avec Three.js r187, TSL et Svelte 5. Géante annelée et lune glacée, fiches scientifiques, choix de cible, rotation et zoom. Le prototype PixiJS reste sur `/`.
- Première [simulation en TypeScript](src/simulation/firstLight.ts) des cinq astres et de la ceinture. Les tests sous Node vérifient les gravités, les périodes, la stabilité des graines et la séparation entre affleurements visibles et données enfouies ([#1](https://github.com/legion-the-geth/space-explorer-3x/issues/1)).
- Première revue en jeu du couple géante–lune. Le [rendu par couches](docs/RENDU_ASTRAL.md) et les [essais de surface proposés](docs/specs/2_IN_PROGRESS/feat-003-first-light.md#revue-du-premier-rendu) sont documentés.

### Cadrage du 13 décembre 2026

- Illustration D retenue comme référence de départ pour First Light, avec les nuages cotonneux de la géante et la croûte de glace facettée de sa lune. Le [curseur de stylisation](docs/PROJECT.md#direction-artistique) situe SE3X juste après Everspace 2, en direction de No Man’s Sky.
- Deux références retenues pour la loupe procédurale sur le monde océanique de First Light. Les nuages effilés de D illustrent la loupe faible et le relief accentué de la variante E, la loupe intense.
- La [carte galactique](docs/PROJECT.md#carte-de-la-région-galactique) reste régionale à tout niveau de zoom. Les études D et E sont retenues comme références pour les modes Exploration et Cartographe. Les cibles signalées par un scan longue portée restent visibles hors de la poche. Le journal intégré à la carte, la limite de marqueurs personnels et le voyage accéléré restent à tester. Une quête facultative pourrait débloquer un module d’orientation vers le centre. Les effets du milieu interstellaire sur les instruments sont envisagés pour plus tard.
- Vue Système E retenue pour First Light. Quelques fragments projettent leur ombre sur la poussière de la ceinture. Les [signaux inexpliqués](docs/PROJECT.md#signaux-inexpliqués) restent une piste pour les futurs instruments.
- Deux pistes pour la suite concernent la vie détectable au scan et les vestiges d’une civilisation disparue.
- Choix pour l’essai First Light de WebGPURenderer et TSL avec repli WebGL2. Direction Odyssée et Cartographe, indices de matière en lumière visible et observation depuis le vaisseau.
- Socle documentaire, [vision](docs/PROJECT.md), [jalons](docs/ROADMAP.md), [décision sur la simulation](docs/adr/001-simulation-independante.md) et [spec First Light](docs/specs/2_IN_PROGRESS/feat-003-first-light.md).
- [Archives de janvier](docs/specs/9_ARCHIVE/) et transfert du backlog local vers les [issues](https://github.com/legion-the-geth/space-explorer-3x/issues).
- Skill Three.js pour le futur essai graphique. Le code du prototype et ses dépendances restent inchangés.

### Added
- Documentation initiale du projet et de son backlog
- **FEAT_001.md** : Spécification complète du système de découverte et d'exploration
- Définition de la stack technique (Vite + TypeScript + PixiJS v8 + Zustand + seedrandom)
- Architecture de sauvegarde "Seed + Delta"
- Système de caméra avec pan/zoom fluide (smooth lerp)
- Grille infinie adaptative avec 4 niveaux de zoom
- HUD affichant coordonnées et niveau de zoom
- Système de double vue (Galaxy/System) avec ViewManager
- Vue détail système avec panel d'informations sur l'étoile
- Navigation : molette (zoom), bouton milieu/espace+drag (pan), clic gauche (détails)
- Raccourci ESC pour retour à la vue galaxie
- Effets visuels : hover sur étoiles (scale x1.5), glow autour des étoiles
- **Génération procédurale déterministe** :
  - UniverseGenerator avec seed globale ("space-explorer-3x-default-seed")
  - StarGenerator avec 7 classes spectrales (O, B, A, F, G, K, M)
  - Distribution réaliste lissée pour gameplay (M:45%, K:25%, G:15%, F:8%, A:4%, B:2%, O:1%)
  - Propriétés stellaires réalistes (température, masse, rayon, couleur)
  - Système de nommage : SEC-[Secteur]-[Type][Numéro] (ex: SEC-A7-M142)
  - Secteurs de 3000 unités (300 AL)
  - Échelle spatiale : 1 unité = 0.1 année-lumière
  - Placement sur grille avec jitter (espacement moyen 10 AL, probabilité spawn 80%)
  - SeededRandom utility avec gaussian, weightedChoice, etc.
  - Génération initiale dans région -1000 à 1000 (~348 systèmes)
  - Couleurs réalistes par température (bleu → blanc → jaune → orange → rouge)
  - Tailles variables selon type (O/B légèrement plus grosses)

### Changed
- Migration vers API PixiJS v8 (`.stroke()` au lieu de `.lineStyle()`)
- Fond d'écran : #0d0d0d (noir profond)
- Grille : #ededed (blanc cassé) pour meilleure visibilité

---

## 📝 Types de changements

- **Added** : Nouvelles fonctionnalités
- **Changed** : Modifications de fonctionnalités existantes
- **Deprecated** : Fonctionnalités obsolètes, à supprimer prochainement
- **Removed** : Fonctionnalités supprimées
- **Fixed** : Corrections de bugs
- **Security** : Corrections de vulnérabilités de sécurité

## 🔢 Versioning

Ce projet suit le Semantic Versioning (MAJOR.MINOR.PATCH) :

- **MAJOR** : Changements incompatibles avec les versions précédentes
- **MINOR** : Nouvelles fonctionnalités rétrocompatibles
- **PATCH** : Corrections de bugs rétrocompatibles

---

**État** — Prototype 0.0.0 en cours de recadrage.
