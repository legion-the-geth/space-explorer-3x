# Rendu des astres par couches

Le 13 décembre 2026, Matthieu a retenu le principe de matériaux modulaires pour les planètes et les étoiles. Les propriétés physiques d’un astre déterminent les couches présentes. Chacune a ses paramètres, son échelle et, si nécessaire, son mouvement. Une lune sans atmosphère peut ainsi partager le rendu minéral d’une rocheuse sans ses effets atmosphériques.

La [direction artistique](PROJECT.md#direction-artistique) guide l’image. La [spec First Light](specs/2_IN_PROGRESS/feat-003-first-light.md) définit les engagements de la démonstration. Les techniques et niveaux de détail ci-dessous sont des pistes à éprouver. L’[architecture](ARCHITECTURE.md#essai-first-light) décrit ce qui tourne déjà.

## Partir du même monde

La [démo Earth de Three.js](https://threejs.org/examples/webgpu_tsl_earth.html) montre comment composer une planète en TSL. Son [code en r187](https://github.com/mrdoob/three.js/blob/r187/examples/webgpu_tsl_earth.html) charge des cartes terrestres de jour, de nuit et une texture regroupant relief, rugosité et nuages. Dans SE3X, les motifs propres à un monde viennent de ses paramètres et de sa graine.

- **Simulation** — Masse, rayon, orbite et propriétés du milieu restent indépendants de la caméra. Le [domaine](adr/001-simulation-independante.md) distingue ce qui existe de ce que le joueur peut observer.
- **Matière** — Dans le repère local de l’astre, un même champ de relief peut déterminer une crête, sa pente, son exposition et la répartition des glaces. Les détails doivent rester au même endroit quand le joueur zoome ou revient.
- **Lumière** — La direction de l’étoile, le point de vue et les occultations déterminent le reflet et les ombres. Un affleurement peut suggérer une prospection. La nature, la quantité et la rareté du minerai enfoui restent hors des entrées du rendu visible.

## De la graine aux régions

Le 14 décembre 2026, Matthieu a retenu la génération déterministe par astre et une bibliothèque de matières composables. Les variantes d’une matière peuvent cohabiter sur un même monde. Ce qui suit décrit la direction du simulateur après First Light. Aujourd’hui, la [fixture](../src/simulation/firstLight.ts) fixe les corps et leurs orbites à la main. Le [générateur de glace](../src/firstLight/ice.ts) calcule déjà les plaques, le relief, le givre et la lueur à partir d’une graine.

### Identité et reproductibilité

Un identifiant stable situe le système dans l’univers et chaque corps dans son système. La génération dérive une graine à chaque niveau, puis réserve des tirages indépendants aux phénomènes qui peuvent évoluer séparément.

```text
Graine de l’univers + version du générateur
└── Système (identifiant stable)
    └── Astre (identifiant stable)
        ├── Propriétés physiques et histoire
        ├── Structure de la croûte
        ├── Fractures et impacts
        └── Climat et dépôts
```

Le [contrat de simulation](adr/001-simulation-independante.md) conserve les versions avec la partie. À version constante, l’ordre des visites, les modules graphiques actifs, la caméra et la résolution ne doivent déplacer aucun repère. Par exemple, ajouter du givre ne doit pas consommer les tirages des cratères. En revanche, la répartition du givre peut dépendre de l’altitude des cratères. Le laboratoire illustre cette séparation avec deux graines dérivées, `:fractures` et `:slabs`. La séparation fine des autres tirages reste à concevoir.

### Ce que chaque étape décide

| Étape | Entrées et résultat attendu | Exemple sur une lune |
|---|---|---|
| Simulation physique | Masse, rayon, orbite, composition et environnement stellaire | Conditions thermiques et présence possible de glaces |
| Histoire et milieu | Activité interne, impacts, climat et âge des terrains | Régions anciennes cratérisées et zones récemment fracturées |
| Composition visible | Champs locaux de relief, température, contraintes et dépôts | Limites de plaques, givre, cassures et affleurements observables |
| Matériaux | Modules compatibles et paramètres déterministes par région | Pentes, rugosité, teinte, intensité des reflets et lueur éventuelle |
| Observation | Lumière stellaire, angle de vue, résolution et instrument | Éclat mobile sur une plaque fixe, signature thermique à rechercher au même endroit |

Les relations entre histoire et apparence restent des hypothèses à calibrer. Par exemple, une croûte active peut favoriser des fractures récentes. Une fissure visible ne garantit ni source chaude ni ressource. La simulation reste en TypeScript pur. Chaque instrument accède aux observables qui lui sont destinés, et le rendu visible ignore les données enfouies.

### Bibliothèque de matières

La [matrice de génération des astres](MATRICE_ASTRES.md) rassemble les réglages issus des laboratoires par milieu. Elle distingue les références artistiques des distributions envisagées pour le simulateur.

| Famille | Variantes à explorer | Réutilisation possible |
|---|---|---|
| Minéraux | Basalte, silicates, métaux, régolithe | Rocheuse, lune nue, affleurements sous la glace |
| Glaces | Blocs polis, glace fissurée, givre, inclusions | Croûte d’une lune, calottes, banquise et fragments flottants |
| Fluides | Eau, hydrocarbures, lave | Océans, mers isolées, coulées |
| Atmosphères | Brumes, nuages, tempêtes, diffusion | Géantes et mondes dotés d’une enveloppe gazeuse |
| Transformations du terrain | Impacts, éjectas, érosion, volcanisme et cryovolcanisme | Effets locaux sur le relief, les dépôts et les matériaux exposés |
| Phénomènes lumineux | Aurores, éclairs, émissions thermiques | Phénomènes localisés selon les conditions du milieu et la bande observée |

Une variante supplémentaire multiplie les compositions compatibles. Si trois types de croûte acceptent chacun quatre états de givre et deux régimes de fracturation, cela représente 24 combinaisons avant les variations spatiales. Un cinquième état de givre compatible partout en ajoute six. La plausibilité physique, la lisibilité et la diversité perceptible priment sur le nombre de combinaisons.

### Variation locale et cohérence

Un profil de glace pourrait borner la densité et l’irrégularité des plaques, la fréquence, la profondeur et la netteté des fractures, la couverture de givre, les impuretés et la translucidité. Le milieu détermine quelles plages sont plausibles. Les tirages introduisent de la variété dans ces plages. La traduction en rugosité et en contraste appartient au rendu. La [loupe procédurale](PROJECT.md#direction-artistique) peut accentuer les motifs d’un astre sans changer son rayon physique.

Sur une même lune, une vieille région opaque et cratérisée peut côtoyer une plaine bleutée, une bande de blocs soulevés et un pôle couvert de givre. Un masque régional pondère les contributions des matières. La même frontière de plaque guide la hauteur, la pente, les bords blanchis et la lueur éventuelle. Le calcul du relief précède celui des normales. La lumière se calcule ensuite, une fois pour la surface composée.

Le [laboratoire des glaces](../glaces.html) permet d’isoler trois questions. Changer la graine à matière constante montre la diversité de la famille. Garder la graine et passer de B ou C à D montre une cohabitation régionale. Comparer les tailles de E conserve la matière bleutée et ses longues fractures. Le maillage seul délimite les blocs pour éviter deux réseaux de joints superposés. Les différences de relief observées dans ces études ne modifient aucune mesure de la simulation.

## Composer une planète

### Sol, relief et glace

**Choix du 14 décembre 2026.** Matthieu retient E ×2 pour la lune de référence de First Light. La glace fissurée de C reste la variante sobre et D permet de combiner les régions. Dans l’univers généré, réserver aux lunes rares les grands soulèvements de E. Leur signature pourrait motiver un détour sur la [carte stellaire](PROJECT.md#signaux-inexpliqués). La fréquence reste à définir.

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

**Essai du 14 décembre 2026.** La première version de la lune (A) utilise ce relief sans déplacement des sommets. La [scène intégrée](ARCHITECTURE.md#essai-first-light) a ensuite adopté les 194 plaques planes de E ×2. Deux précautions ressortent des captures. Les distances et les pentes se calculent sur la sphère, y compris au passage d’un pôle. Le filtrage doit aussi tenir compte de la convergence des méridiens, sinon un flou radial subsiste. Un espacement minimal entre les centres de plaques évite que la lueur turquoise s’étale sur une facette entière.

### Océans

Une mer peu profonde sur un plateau continental doit pouvoir se distinguer des abysses. Les mondes froids peuvent porter des glaces flottantes et une banquise. Réserver les teintes turquoise tropicales aux milieux qui s’y prêtent. La [loupe procédurale](PROJECT.md#direction-artistique) peut accentuer les courants ou certains bancs nuageux sans changer la mesure du rayon.

**Scène à rechercher** — Sur un monde océanique en croissant, une longue traînée de lumière stellaire scintille entre deux bancs de nuages. Quand la caméra tourne, le reflet spéculaire glisse sur l’eau tandis que les hauts-fonds restent reconnaissables.

**Premier essai sans nuages, 14 décembre 2026.** Dans le [laboratoire océanique](ARCHITECTURE.md#laboratoire-océanique), choisir **Jour** pour repérer les tourbillons. Passer en **Rasant** et en pause, puis tourner lentement la caméra. Le reflet doré doit traverser les volutes bleues. Reprendre le mouvement à caméra fixe pour juger le scintillement. À cette distance, les petites pentes de la surface se lisent dans la lumière. La silhouette reste lisse et les courants gardent leur position.

Les trois curseurs vont de 0 à 200 % de l’intensité d’origine. À 0 % de contraste, la teinte de l’eau est uniforme avant éclairage. À 0 % de scintillement, le reflet est lisse. À 0 % de reflet, le liseré bleu reste visible.

**Finesse des éclats.** Matthieu retient **×4** pour la sensation d’immensité, avec les courants à 15 %, le reflet à 50 % et le scintillement à 150 %. Ces valeurs ouvrent le laboratoire. Le mode **×2** lui convient aussi. Les deux modes utilisent la même texture et le même nombre de lectures. Un éventuel gain de performance reste à mesurer sur le GPU cible.

**Stabilité du reflet.** En vue **Rasant**, laisser la caméra immobile pendant un cycle de huit secondes environ. Les éclats individuels doivent apparaître et disparaître sans que toute la traînée alterne entre étirement en hauteur et en largeur. Mettre ensuite en pause et tourner la caméra pour suivre son déplacement sur l’eau.

### Nuages, haute atmosphère et magnétosphère

#### Nérée en mouvement

Le 14 décembre 2026, Matthieu a validé l’eau puis le mouvement des nuages de Nérée (FL-01 c) dans le [laboratoire océanique](ARCHITECTURE.md#laboratoire-océanique). Une couche unique inspirée de l’étude E réunit une spirale, des fronts et des bancs isolés. Les cœurs denses masquent l’eau, les bords la laissent transparaître. Les trouées laissent assez de place au reflet pour donner la mesure de l’océan.

| Réglage | Ouverture et réinitialisation de `ca255fd` | Choix de Matthieu en gros plan |
|---|---:|---:|
| Contraste des courants | 15 % | 15 % |
| Reflet stellaire | 50 % | 50 % |
| Scintillement et finesse | 150 %, ×4 | 150 %, ×4 |
| Couverture dense | 20 % | 20 % |
| Épaisseur maximale en proportion du rayon | 2 % | 2 % |
| Dérive du ciel | 200 % | **240 %** |
| Tour des bras extérieurs | 300 s | **360 s** |
| Accélération près de l’œil en mode différentiel | ×2,5 | **×4** |
| Tour du mur de l’œil, calculé | 120 s | **90 s** |

Depuis le 15 décembre, l’ouverture et la réinitialisation du laboratoire reprennent la colonne de droite. Le raccourci [Cyclone à l’aube](http://localhost:5173/ocean.html?still&dawn) montre la même scène après 480 s, en pause.

**Équilibre du mouvement.** La première rotation rigide en 105 s donnait l’impression que le cyclone tournait trop vite par rapport au ciel. Rapprocher la vitesse en bord de spirale de la vitesse de dérive a fourni un premier repère à 200 % et 300 s. Les couples 100 % et 600 s ou 400 % et 150 s gardent ce même rapport. À l’essai, Matthieu a préféré accélérer la dérive et ralentir les bras, tout en accélérant le mur de l’œil. Avec ce réglage, le ciel fait le tour de Nérée en 500 s, les bras en 360 s et le mur en 360 ÷ 4 = 90 s. Matthieu trouve le mouvement naturel, le raccord avec les nuages voisins convaincant et le relais au centre très fluide.

**Scène à retrouver.** En vue **Rasant**, conserver la dérive et regarder le cyclone sortir de la nuit. Les premières crêtes prennent une teinte orangée alors que l’eau en dessous reste sombre. C’est le moment que Matthieu a particulièrement aimé. Pour isoler le mouvement interne, décocher ensuite **Dérive**, laisser tourner et comparer **Rigide** et **Différentielle**. En pause, alterner **Nuages** et **Ombres** pour examiner leur projection sur l’eau.

**Choix de rendu.** Les petites variations de la normale suffisent à suggérer l’agitation de l’eau à cette distance. Les nuages dérivent sans bourgeonnement général. Le cyclone tourne autour de son œil tout en dérivant avec le ciel. Sur les essais de [rotation différentielle](ARCHITECTURE.md#laboratoire-océanique), un cycle court appliqué à toute la spirale ramenait trop souvent le cœur à sa forme initiale. Un cycle long étirait les bras en stries. Le mur de l’œil peut désormais accomplir des tours complets, tandis que deux lectures de la texture des bras intérieurs se relaient en fondu sur 15°.

#**Sens apparent de la spirale.** Distinguer le sens de rotation, le déplacement radial des nuages et la circulation verticale. Dans un [cyclone tropical terrestre](https://www.noaa.gov/jetstream/tropical/tropical-cyclone-introduction/tropical-cyclone-structure), l’air converge près de la surface, s’élève surtout dans le mur de l’œil et s’éloigne en altitude. Dans l’œil même, il descend. Pour suggérer cette circulation sur Nérée, une piste serait d’essayer quelques filaments hauts qui s’écartent du mur en conservant le mouvement validé des bras.

### Variété des atmosphères

Pour chaque famille de mondes, définir des valeurs centrales et des bornes adaptées à ses propriétés. Tirer les écarts à partir de la graine en raréfiant progressivement les extrêmes. Pour la rotation, essayer une dispersion bornée sur le logarithme de la vitesse autour d’une valeur liée aux vents. Distinguer la durée à l’écran de la période physique. Réserver les groupes de petits cyclones rapides à un régime rare qui lie nombre, taille et vitesse. Les liens éventuels avec l’activité interne restent à étudier.

Le réglage préféré sur Nérée sert de repère visuel. La fréquence de tels phénomènes dans la galaxie reste ouverte. Privilégier la génération procédurale et, si une texture externe est utile, l’employer comme matière première déclinable.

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

**Essai du 14 décembre 2026.** Dans [First Light](ARCHITECTURE.md#essai-first-light), le grand vortex reste fixe dans le repère de la géante. Des bancs irréguliers suivent les bandes, survolés par des filaments ivoire plus rapides. Les vents changent de sens selon la latitude et tournent autour de l’œil. Pour juger la profondeur, figer le mouvement et alterner les trois modes en regardant le bord des bandes bleu pétrole. Tourner ensuite la caméra pour séparer le décalage apparent des nuages et la position de leurs ombres.

Matthieu apprécie les pôles, les deux sens de circulation, les différences de vitesse et la rotation apparente du vortex. Il a validé le contraste jour-nuit plus marqué avec la lune E ×2.

**Relief des nuages.** Le nouvel essai élargit les deux couches. Les bancs inférieurs reprennent la teinte locale des bandes et leurs crêtes se distinguent des flancs plus sombres. Le voile crème, plus rapide, laisse davantage transparaître les bancs. Distinguer la surface couverte de l’opacité maximale permet de donner de l’ampleur aux nuages tout en conservant les trouées bleu pétrole. Matthieu apprécie le relief cotonneux ainsi obtenu. Ce rendu sert de référence pour le [panneau de réglage](../src/firstLight/CloudPanel.svelte).

**Plages à explorer.** Pour trouver les limites visuelles de chaque matière, faire varier séparément l’opacité, la couverture et les altitudes à caméra et vents figés. Reprendre ensuite le mouvement pour juger la séparation des couches. Sur la géante, les bancs de référence ont 75 % d’opacité maximale et environ 37 % de couverture dense. Le voile atteint 68 % d’opacité et environ 13 % de couverture dense.

**Point de départ du 15 décembre 2026.** À côté des grandes plaques d’Iska et des sommets de Nérée, Auréon semblait encore trop réaliste à Matthieu. Ses couches s’effaçaient au bord du disque. Le défi consistait à les prolonger au-delà du limbe tout en préservant les bandes fines et les deux régimes de vent.

**Essai du 15 décembre 2026, l’enveloppe de Nérée à deux étages.** Les bancs et le voile deviennent des champs de hauteur dans une enveloppe transparente. Le fond de bandes sert de plancher nuageux, prolongé jusqu’à la base des bancs au bord du disque. Le relief se lit là où le regard rase, au limbe, et là où la lumière rase, au terminateur. Les bancs gardent des dômes nets. Le voile se comporte comme une brume d’altitude aux bords adoucis et garde au limbe l’aspect tacheté qu’il a vu de face. Chaque couche s’éclaire à sa propre altitude. Avec les altitudes par défaut, l’effet de crépuscule reste discret. Il dépend de la racine de la hauteur, qui sépare peu les crêtes des creux dans des couches de 0,8 % d’épaisseur. Le profil 2 montre des sommets orangés qui avancent dans la nuit. La [spec](specs/2_IN_PROGRESS/feat-003-first-light.md#relief-dauréon--15-décembre-2026) détaille les comparaisons et les mesures.

**Référence validée le 15 décembre 2026.** Matthieu retient le [profil Coton avec loupe adaptative](http://localhost:5173/first-light.html?clouds&still&profil=coton&relief=adaptatif&vue=recul) et les crêtes visibles au limbe. Une fois les nuages en volume, abaisser les deux étages suffit à retrouver un bord net de près. Les bancs à 0,3–1 % et le voile à 1,5–2 % gardent les opacités et couvertures du [profil 2](#trois-profils-pour-fl-01-d). Au recul, la [loupe](#dépenser-le-budget-graphique-là-où-le-détail-se-voit) accentue ensemble le relief et l’écart entre les étages. Le témoin historique reste à l’ouverture.

C’est cette combinaison qui rapproche les bandes cotonneuses d’Auréon des nuages de Nérée et de la glace facettée d’Iska. Pour juger la [direction artistique](PROJECT.md#direction-artistique) d’un nouvel astre, regarder à la fois sa silhouette parmi ses voisins et la finesse de sa matière en mouvement.

**Continuité des vents.** Sur Auréon, la [génération](../src/firstLight/surfaces.ts) enroule les bandes autour de l’œil avant de calculer les deux masques. Le [vent](../src/firstLight/clouds.ts) raccorde progressivement la rotation locale aux courants de latitude. L’œil reste en place. Le voile défile environ 2,4 fois plus vite que les bancs. Matthieu apprécie la continuité des filaments entre le vortex et le reste du globe. La sensation que les gaz sortent de l’œil est un effet de la spirale en mouvement. Aucun flux vertical n’est simulé. Les [vitesses observées par Hubble dans la Grande Tache rouge](https://science.nasa.gov/asset/hubble/winds-in-jupiters-great-red-spot/) fournissent un repère pour comparer la rotation à différentes distances du centre. Sur Nérée, l’œil dérive avec le ciel et les bras accomplissent des tours complets. Conserver les deux mouvements pour les comparaisons.

Dans les anneaux, faire varier la densité des particules, les lacunes et la transparence. Utiliser le même profil radial pour le disque et son ombre sur la géante. À l’opposé de l’étoile, la géante plonge une partie des anneaux dans l’ombre. Vérifier la continuité de ces effets en faisant passer la caméra de part et d’autre du plan.

#### Trois profils pour FL-01 d

Le 14 décembre 2026, Matthieu a comparé trois réglages sur la géante annelée de First Light. **Le 2 est son favori des trois essais pour FL-01 d**. Après réinitialisation, il apprécie aussi le profil de démarrage, qui reste la référence pour comparer les variantes. Les altitudes sont exprimées en pourcentage du rayon visuel. Pour reproduire les essais 2 et 3, utiliser directement les altitudes du tableau. Le bouton **Altitudes ×2** a servi de point de départ.

| Réglage | Couche | Opacité maximale | Couverture dense | Base | Sommet |
|---|---|---:|---:|---:|---:|
| Défaut | Bancs bas | 75 % | 37 % | 0,6 % | 1,4 % |
| Défaut | Voile crème | 68 % | 13 % | 1,7 % | 2,5 % |
| 1 | Bancs bas | 95 % | 20 % | 0,5 % | 2 % |
| 1 | Voile crème | 95 % | 20 % | 2,5 % | 5 % |
| 2 | Bancs bas | 95 % | 30 % | 0,5 % | 3 % |
| 2 | Voile crème | 50 % | 20 % | 3,5 % | 6 % |
| 3 | Bancs bas | 50 % | 70 % | 0,5 % | 3 % |
| 3 | Voile crème | 50 % | 70 % | 3,5 % | 6 % |

Le 1 fait ressortir les crêtes claires. Le 2 garde des bancs denses et des trouées colorées sous un voile plus transparent. Le 3 conserve les altitudes du 2 et étend les deux couches. Là où elles atteignent toutes deux 50 % d’opacité, le mélange laisse 25 % de contribution directe au fond avant éclairage. Les 70 % de couverture de chaque couche ne renseignent pas à eux seuls sur leur recouvrement. Le rendu crème paraît très clair à Matthieu sur ce dernier profil.

**Palette des nuages.** Le [shader](../src/firstLight/clouds.ts) interpole les tons chauds (`#F8D3AC`) et froids (`#4DACC4`) des bancs selon la dominante bleue locale. Avant le relief et les ombres, les bancs combinent 58 % de cette teinte et 42 % de la couleur du fond en RVB linéaire. Le **Voile haut** possède une teinte unique, crème (`#FFF2DE`) par défaut. Les codes sRGB affichés sont arrondis. **Palette d’origine** restaure les valeurs linéaires exactes des trois teintes sans modifier les curseurs.

Sur le réglage 3, le bleu ardoise (`#7894B2`) fait ressortir les trouées bleu pétrole et les liserés orangés. L’ocre (`#DEA65C`) rapproche le voile des bandes caramel. Matthieu apprécie les deux essais et penche pour l’ocre.

#### Un voile sombre sur des bancs colorés

Le 14 décembre 2026, Matthieu a essayé deux palettes avec le même voile sombre (`#241F31`), puis une variante de la première. Les trois essais gardent les bancs entre **0,3 et 2 %** du rayon visuel et le voile entre **2,5 et 5 %**. Dans les deux dernières colonnes, chaque paire indique **opacité maximale / couverture dense**. La numérotation de ces palettes est indépendante des trois profils précédents.

| Palette | Bancs chauds | Bancs froids | Bancs bas | Voile haut |
|---|---|---|---|---|
| 1 | `#A51D2D` | `#57E389` | 95 % / 20 % | 95 % / 16 % |
| 2 | `#F66151` | `#8FF0A4` | 100 % / 70 % | 50 % / 70 % |
| 1 ajustée | `#A51D2D` | `#57E389` | 95 % / 35 % | 75 % / 30 % |

- **Palette 1.** Les rares filaments sombres soulignent les crêtes. Le vert clair se mêle au bleu des bandes et laisse apparaître plusieurs nuances de turquoise.
- **Palette 2.** Le voile étendu atténue les rouges et les verts, avec des percées plus vives. Même à 100 % d’opacité maximale, seuls les cœurs denses des bancs atteignent ce plafond. Leur teinte inclut toujours une part du fond.
- **Palette 1 ajustée.** Matthieu apprécie aussi ce compromis. À couleurs et altitudes fixes, étendre les deux couches et rendre le voile plus transparent permet de comparer le relief aux deux autres essais. Le profil de démarrage reste inchangé.

**À retenir pour la génération.** Autoriser une couche supérieure plus sombre que les bancs. Une même couleur peut dessiner des filaments très contrastés ou atténuer toute une région selon le couple couverture et opacité. La teinte du voile et son ombre portée sont deux effets distincts. Pour les départager, passer de **Couches** à **Ombres** à vents figés. Comparer ensuite le gros plan, le disque entier et l’ouverture avec la lune. Pour retrouver un essai, conserver ensemble la graine, les trois couleurs, les huit curseurs et les conditions de vue. Des préréglages et des liens partageables restent une piste pour le panneau.

**Génération future.** Retenir les bornes du panneau comme enveloppe d’exploration initiale. L’opacité et la couverture vont de 0 à 100 %, les altitudes de 0 à 8 % du rayon visuel. Garder les quatre altitudes ordonnées, avec un écart minimal de 0,1 point. À partir des propriétés de chaque monde, choisir des plages compatibles avec sa composition, ses motifs et ses couleurs, puis faire varier les paramètres ensemble à partir de la graine. Éprouver ces combinaisons sous plusieurs éclairages avant de fixer leur fréquence. Sur un monde océanique, vérifier aussi ce qui reste visible des courants et du reflet stellaire.

### Anneaux planétaires et ceintures d’astéroïdes

**Prochaine étude après Héméra.** Partir des anneaux d’Auréon et de la ceinture de FL-01 pour éprouver ce qui se partage. À graine fixe, essayer un profil radial de densité avec des lacunes, un ruban de poussière et des fragments qui accrochent la lumière. Au rapprochement, vérifier que les concentrations de grains restent au même endroit quand les fragments deviennent discernables.

| Vue | Point à préserver | Comparaison proposée |
|---|---|---|
| Anneaux d’Auréon | Finesse, transparence, ombres réciproques et occultation par les nuages | Passer au-dessus et au-dessous du plan, puis suivre l’ombre de la géante sur une lacune. |
| Ceinture de FL-01 | Largeur entre 2,1 et 3,2 UA et rares éclats sur la poussière | Comparer la vue système inclinée et une vue rapprochée du même secteur. |

Dans First Light, la ceinture sert de repère visuel. Pour la [prospection ultérieure](PROJECT.md#signaux-inexpliqués), un instrument pourrait retrouver les secteurs déjà observés et y accumuler du temps d’exposition. Les positions des anomalies et la progression du joueur relèvent de la simulation. Elles doivent rester stables quand le rendu change le nombre de grains affichés.

## Observer une étoile

La photosphère granulée et la couronne irrégulière donnent sa signature à Héméra, l’étoile de First Light. À terme, faire évoluer la granulation, les taches stellaires et la rotation selon la latitude. Des arches de plasma et des éruptions localisées pourraient traduire une activité plus intense. Le joueur apprendrait à reconnaître un environnement agité avant de disposer d’une mesure du vent stellaire.

**[Essai du 17 décembre sur Héméra](specs/2_IN_PROGRESS/feat-003-first-light.md#comparateur-dhéméra--17-décembre-2026).** Autour d’une même arche, entrelacer quelques brins en volume avec une torsion souple et irrégulière. Les boucles basses portent les fils les plus épais et lumineux, jaune chaud. Les plus hautes s’affinent et tirent vers le rouge. Garder la teinte propre à chaque fil et faire voyager la lumière le long de son cœur net, entouré d’un halo fin. Devant le disque, comparer l’émission seule à une légère absorption de la lumière du fond. Vérifier aussi les croisements de profil et en vue plongeante.

**[Étude du 18 décembre](specs/2_IN_PROGRESS/feat-003-first-light.md#nappes-de-plasma--18-décembre-2026).** Les fils du 17 décembre restent reconnaissables quand la lumière circule. Pour juger la transformation de la matière, comparer maintenant deux ou trois nappes plissées dont le sommet se vide, une activité au ras du limbe et la couronne seule. Matthieu apprécie les petites gerbes et les phases de naissance et de résorption des nappes. Le [second essai](specs/2_IN_PROGRESS/feat-003-first-light.md#rythme-des-nappes--18-décembre-2026) sépare les vitesses de surface et de projection et partage l’activité en trois temps égaux.

**Référence artistique validée le 18 décembre 2026.** Avec la convection à 132 % et les arcs et jets à 8 %, la granulation bouillonne pendant qu’une grande nappe se constitue lentement au limbe. La rotation lente renforce la perception de l’échelle. Conserver le temps accordé à la naissance et à la résorption des nappes lors de l’intégration.

**Pistes ultérieures.** Essayer des retombées de plasma le long des brins et une déformation locale de la granulation autour des taches. Réserver l’éjection coronale 3D à l’étude des [événements aléatoires](ROADMAP.md#horizon). Le front qui se détache dans l’étude parallèle est une référence de mouvement. Explorer comment l’arche se dénoue, comment une partie de la matière retombe et comment le front se dissipe dans l’espace sous plusieurs angles de vue.

## Éclairer et observer

La lumière stellaire éclaire les matières en tenant compte des ombres et occultations. La diffusion atmosphérique contribue à l’image HDR. Un halo sélectif autour des fortes luminances précède l’exposition, le rendu des tons et l’étalonnage colorimétrique. Préserver le noir du ciel et les nuances de la face nocturne. Une lumière secondaire réfléchie par un voisin, les éclipses ou une adaptation douce de l’exposition sont à explorer. Les captures comparatives gardent le temps et l’exposition fixes.

Après First Light, les [instruments](https://github.com/legion-the-geth/space-explorer-3x/issues/5) pourraient interroger les mêmes structures avec leur propre résolution et leurs incertitudes. Sur une lune d’apparence ordinaire, l’infrarouge pourrait signaler des fissures chaudes au pôle sud. Une signature spectrométrique près de ces fissures donnerait une raison d’y envoyer une sonde. Ultraviolet, magnétométrie, radar et recherche de biosignatures ouvrent d’autres lectures. Les fausses couleurs doivent être identifiables.

## Dépenser le budget graphique là où le détail se voit

**Relief de Nérée, validé le 15 décembre 2026.** Matthieu a testé le mode **Adaptatif** au zoom continu dans les deux sens. La transition passe inaperçue en mouvement et la différence se sent immédiatement au retour à 2 % fixe. Il retient la courbe et son amplitude. De près, le relief modéré préserve l’impression d’immensité de l’océan. De loin, les crêtes restent lisibles. Cette correction d’affichage complète la [loupe procédurale](PROJECT.md#direction-artistique) propre au monde.

Dans le [laboratoire à l’aube](http://localhost:5173/ocean.html?still&dawn), comparer les deux épaisseurs fixes au mode **Adaptatif**. Le calcul vise une épaisseur maximale projetée d’environ 7 px CSS au bord du globe, au-dessus de la base des nuages. Le relief de chaque colonne dépend ensuite de sa densité et de sa hauteur locale. Le profil de référence à l’ouverture reste à 2 % fixe.

| Diamètre du disque d’eau | Épaisseur maximale en mode adaptatif |
|---|---|
| 700 px et plus | 2 % du rayon visuel |
| 500 px | 2,8 % |
| 280 px et moins | 5 % |

Entre les bornes, l’épaisseur suit l’inverse du diamètre, avec un raccord progressif de 2 à 2,2 % et de 4,5 à 5 %.

**Auréon en mode adaptatif.** Le profil Coton multiplie les quatre altitudes par le même facteur. La distance entre les deux couches suit donc la même courbe que leur épaisseur. Les curseurs conservent leurs valeurs de référence.

| Diamètre du disque | Facteur | Bancs bas | Voile haut |
|---|---:|---:|---:|
| 700 px et plus | ×1 | 0,3–1 % | 1,5–2 % |
| 500 px | ×1,4 | 0,42–1,4 % | 2,1–2,8 % |
| 280 px et moins | ×2,5 | 0,75–2,5 % | 3,75–5 % |

Pour les autres profils, la progression garde les mêmes bornes en pixels. Le facteur maximal est limité à ×2,5 et l’accentuation s’arrête au plus à 5 % pour le sommet du voile. Les réglages manuels à 5 % ou plus restent inchangés.

**Bornes à explorer selon le monde.** Pour une couche comme celle de Nérée, Matthieu propose une épaisseur maximale comprise entre 1 et 5 % du rayon visuel. Un ciel discret pourrait ainsi garder un relief faible à distance. Sur Auréon, le plafond de la loupe porte sur l’altitude du sommet du voile. Les épaisseurs des deux couches et l’espace entre elles varient ensemble.

Le [profil 2](#trois-profils-pour-fl-01-d), avec ses bancs à 0,5–3 % et son voile à 3,5–6 %, reste un repère visuel pour une exagération poussée. Matthieu propose de le confronter un jour à un petit monde de très faible gravité. Le lien avec la gravité reste une hypothèse artistique. La course des curseurs jusqu’à 8 % sert aussi à éprouver les limites du rendu.

**Ombres sur l’eau, proposition à essayer.** Pour Matthieu, les ombres restent utiles à 500 px et pourraient disparaître vers 350 px. Le fondu doit être progressif dans les deux sens du zoom. Premier essai proposé sur le diamètre du disque d’eau en pixels CSS, à comparer aux témoins **Nuages** et **Ombres** en vue rasante et en croissant.

| Diamètre | Part de l’ombre portée sur l’eau |
|---|---|
| 450 px et plus | 100 % |
| 400 px | 50 % |
| 350 px et moins | 0 % |

Appliquer une interpolation douce (`smoothstep`) à l’atténuation de l’eau et du reflet, avec une pente nulle aux extrémités. Conserver l’ombrage interne des crêtes. Le gain de calcul arrive quand le poids atteint zéro et que le shader peut sauter les cinq sondages vers l’étoile. Vérifier en particulier que le reflet ne s’éclaircit pas brusquement. Le laboratoire conserve ses témoins actuels sans fondu.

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
