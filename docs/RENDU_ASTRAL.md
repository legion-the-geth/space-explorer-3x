# Rendu des astres par couches

Le 13 décembre 2026, Matthieu a retenu le principe de matériaux modulaires pour les planètes et les étoiles. Les propriétés physiques d’un astre déterminent les couches présentes. Chacune a ses paramètres, son échelle et, si nécessaire, son mouvement. Une lune sans atmosphère peut ainsi partager le rendu minéral d’une rocheuse sans ses effets atmosphériques.

La [direction artistique](PROJECT.md#direction-artistique) guide l’image. La [spec First Light](specs/2_IN_PROGRESS/feat-003-first-light.md) définit les engagements de la démonstration. Les techniques et niveaux de détail ci-dessous sont des pistes à éprouver. L’[architecture](ARCHITECTURE.md#essai-first-light) décrit ce qui tourne déjà.

## Partir du même monde

La [démo Earth de Three.js](https://threejs.org/examples/webgpu_tsl_earth.html) montre comment composer une planète en TSL. Son [code en r187](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_tsl_earth.html) charge des cartes terrestres de jour, de nuit et une texture regroupant relief, rugosité et nuages. Dans SE3X, les motifs propres à un monde viennent de ses paramètres et de sa graine.

- **Simulation** — Masse, rayon, orbite et propriétés du milieu restent indépendants de la caméra. Le [domaine](adr/001-simulation-independante.md) distingue ce qui existe de ce que le joueur peut observer.
- **Matière** — Dans le repère local de l’astre, un même champ de relief peut déterminer une crête, sa pente, son exposition et la répartition des glaces. Les détails doivent rester au même endroit quand le joueur zoome ou revient.
- **Lumière** — La direction de l’étoile, le point de vue et les occultations déterminent le reflet et les ombres. Un affleurement peut suggérer une prospection. La nature, la quantité et la rareté du minerai enfoui restent hors des entrées du rendu visible.

## Composer une planète

### Sol, relief et glace

Donner à chaque famille de structures une cause et une échelle. Les continents, chaînes montagneuses et bassins définissent d’abord les grandes masses. Les failles recoupent les plaques. Les cratères d’impact associent dépression, rempart et éjectas. Une érosion approximée, les variations minéralogiques et les calottes polaires liées au climat peuvent ensuite modifier ces formes. Combiner plusieurs familles de bruits et déformer leurs coordonnées (*domain warping*) pour que la variété des mondes tienne aussi à leur géographie.

| Propriété | Effet attendu sur la lune glacée |
|---|---|
| Couleur de base (*albedo*) | Distinguer glace claire, givre et fond des fractures avant éclairage |
| Hauteur et normales | Faire accrocher la lumière rasante aux arêtes et incliner légèrement les facettes de chaque plaque |
| Rugosité | Resserrer le reflet sur la glace polie et l’étaler sur le givre |
| Occlusion locale | Assombrir les creux et les parois encaissées |
| Émission | Laisser filtrer une faible lueur turquoise dans certaines fractures |
| Déplacement géométrique, à évaluer | Modifier la silhouette si le relief reste discernable depuis l’orbite |

Une carte de normales modifie la réaction de la surface à la lumière en conservant la silhouette du maillage. Le déplacement des sommets ne se justifie que si sa contribution est visible à l’échelle choisie. Sur la lune, les bords des plaques, les normales et le masque de lueur doivent rester alignés.

**Essai du 14 décembre 2026.** La [lune de First Light](ARCHITECTURE.md#essai-first-light) utilise ce relief sans déplacement des sommets. Deux précautions ressortent des captures. Les distances et les pentes se calculent sur la sphère, y compris au passage d’un pôle. Le filtrage doit aussi tenir compte de la convergence des méridiens, sinon un flou radial subsiste. Un espacement minimal entre les centres de plaques évite que la lueur turquoise s’étale sur une facette entière.

### Océans

Une mer peu profonde sur un plateau continental doit pouvoir se distinguer des abysses. Les mondes froids peuvent porter des glaces flottantes et une banquise. Réserver les teintes turquoise tropicales aux milieux qui s’y prêtent. La [loupe procédurale](PROJECT.md#direction-artistique) peut accentuer les courants ou certains bancs nuageux sans changer la mesure du rayon.

**Scène à rechercher** — Sur un monde océanique en croissant, une longue traînée de lumière stellaire scintille entre deux bancs de nuages. Quand la caméra tourne, le reflet spéculaire glisse sur l’eau tandis que les hauts-fonds restent reconnaissables.

### Nuages, haute atmosphère et magnétosphère

Priorité aux ombres des nuages sur le sol ou l’océan, même approximées. Elles donnent à lire l’altitude et la direction de la lumière. Une éclaircie doit découvrir la surface qui lui correspond.

| Distance d’observation | Piste pour les nuages |
|---|---|
| Vue système | Texture procédurale simple, éventuellement animée |
| Vue rapprochée | Plusieurs couches d’altitudes et de vitesses différentes, ombres sur les couches inférieures |
| Gros plan remarquable | Évaluer un *ray marching* volumétrique localisé si le gain visuel justifie son coût |

Pour l’atmosphère, essayer une approximation des diffusions de Rayleigh et de Mie et de l’absorption. L’épaisseur, la densité, la composition et le spectre de l’étoile doivent influer sur les teintes. Observer en particulier le liseré en lumière rasante et le crépuscule au terminateur, la frontière entre jour et nuit.

La magnétosphère peut se manifester indirectement par des aurores polaires. La représentation du champ lui-même relève d’un futur instrument.

### Géantes gazeuses et anneaux

Les bandes suivent les latitudes, avec une rotation différentielle et des turbulences à leurs frontières. Un vortex persistant sert de repère au milieu des filaments, des tempêtes secondaires et des crêtes nuageuses cotonneuses. Des ombres entre couches suggèrent leur volume. Des éclairs occasionnels sur la face nocturne et des aurores sont des pistes pour certains mondes.

Commencer par des déformations procédurales animées. Une simulation GPU locale reste envisageable après mesure du coût et du bénéfice. La simulation intégrale des fluides reste hors périmètre.

Dans les anneaux, faire varier la densité des particules, les lacunes et la transparence. Utiliser le même profil radial pour le disque et son ombre sur la géante. À l’opposé de l’étoile, la géante plonge une partie des anneaux dans l’ombre. Vérifier la continuité de ces effets en faisant passer la caméra de part et d’autre du plan.

## Observer une étoile

La photosphère granulée et la couronne irrégulière donnent sa signature à l’étoile de First Light. À terme, faire évoluer la granulation, les taches stellaires et la rotation selon la latitude. Des arches de plasma et des éruptions localisées pourraient traduire une activité plus intense. Le joueur apprendrait à reconnaître un environnement agité avant de disposer d’une mesure du vent stellaire.

## Éclairer et observer

La lumière stellaire éclaire les matières en tenant compte des ombres et occultations. La diffusion atmosphérique contribue à l’image HDR. Un halo sélectif autour des fortes luminances précède l’exposition, le rendu des tons et l’étalonnage colorimétrique. Préserver le noir du ciel et les nuances de la face nocturne. Une lumière secondaire réfléchie par un voisin, les éclipses ou une adaptation douce de l’exposition sont à explorer. Les captures comparatives gardent le temps et l’exposition fixes.

Après First Light, les [instruments](https://github.com/legion-the-geth/space-explorer-3x/issues/5) pourraient interroger les mêmes structures avec leur propre résolution et leurs incertitudes. Sur une lune d’apparence ordinaire, l’infrarouge pourrait signaler des fissures chaudes au pôle sud. Une signature spectrométrique près de ces fissures donnerait une raison d’y envoyer une sonde. Ultraviolet, magnétométrie, radar et recherche de biosignatures ouvrent d’autres lectures. Les fausses couleurs doivent être identifiables.

## Dépenser le budget graphique là où le détail se voit

Ordres de grandeur proposés pour le diamètre apparent. Les seuils restent à mesurer et les transitions doivent préserver les motifs reconnaissables.

| Diamètre indicatif | Représentation envisagée |
|---|---|
| Moins de 4 px | Point ou sprite |
| De 4 à moins de 30 px | Disque éclairé simplifié |
| De 30 à moins de 150 px | Sphère avec matériau léger |
| De 150 à moins de 500 px | Surface détaillée et atmosphère éventuelle |
| À partir de 500 px | Matières complètes, nuages, ombres et effets utiles au gros plan |

La carte peut recourir à l’instanciation des étoiles. En vue système, répartir le détail selon la taille apparente. En gros plan, privilégier la cible et les voisins qui participent à la composition.

| Générer à la demande et réutiliser | Faire évoluer à l’affichage |
|---|---|
| Continents, reliefs, cratères, composition exposée et biomes | Rotation, éclairage, ombres et reflets |
| Structure des anneaux, températures de référence et repères stables des tempêtes | Nuages, diffusion atmosphérique, turbulence et activité stellaire |

Le premier essai dessine à la demande. Les futures animations devront respecter le mouvement réduit et laisser intact l’état de l’expédition. Les effets essentiels restent accessibles en WebGL 2. Le choix du moteur dépend encore de la recette visuelle et des mesures sur matériel réel prévues dans First Light.
