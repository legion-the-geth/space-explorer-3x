---
title: First Light — observer le système d’arrivée
status: IN_PROGRESS
priority: must-have
complexity: high
branch: feat-003-first-light
depends-on: []
created: 2026-12-13
updated: 2026-12-17
---

# feat-003 — First Light, observer le système d’arrivée

## 1. Contexte

### Constat

Le prototype PixiJS sur `dev` affiche une étoile. La branche historique [feat-002](https://github.com/legion-the-geth/space-explorer-3x/tree/9b1a4409109489e71742c8c0f1eb731b739f7c12) ajoute des disques et des orbites. Elle tire le type des planètes indépendamment de leur étoile. Le potentiel visuel et scientifique de la refonte reste à éprouver.

### Objectif

Après une anomalie gravitationnelle, un scientifique humain reprend ses observations. Le système est inconnu. Le premier quart d’heure doit donner envie de quitter la vue d’ensemble pour examiner chaque monde. Cette démonstration tranche la viabilité du rendu avant la génération de la galaxie.

## 2. Périmètre

### In Scope

| Domaine | Limite de la démonstration |
|---|---|
| Scène | Une étoile de type solaire, une rocheuse chaude, un monde océanique, une géante annelée, une lune glacée de cette géante et une ceinture d’astéroïdes |
| Observation | Vue orbitale inclinée, gros plan des cinq corps, panneau scientifique, ambiance sonore originale à générer localement, activation facultative |
| Support | Firefox et Chromium de bureau (versions consignées à la recette), souris et clavier, exécution locale sans service distant |

### Out of Scope

Carte galactique, génération statistique, navigation interstellaire, scan progressif, extraction, avaries, sauvegarde de partie et résolution de l’anomalie. Les modes instrumentaux et les sondes viendront plus tard. Le scientifique et le vaisseau forment une seule entité jouable. La caméra d’observation reste en orbite, sans atterrissage, sortie extravéhiculaire ni déplacement à pied. La ceinture sert de repère visuel. Ses fragments ne sont pas sélectionnables.

## 3. Décisions de design

### D1 — Un système de référence reproductible

Les paramètres physiques sont écrits à la main et les détails de surface dérivent de la graine fixe `first-light-v1` et de l’identifiant du corps. Le monde océanique ne confirme ni la vie ni la présence d’une autre Terre. Cette scène de test ne définit aucune fréquence d’apparition dans la future galaxie.

Valeurs de la maquette, à conserver dans une seule fixture. Les phases initiales sont mesurées depuis l’axe X positif dans le plan orbital commun. Les masses et rayons sont exprimés relativement au Soleil pour l’étoile, à la Terre pour les autres corps.

| ID | Parent | Masse | Rayon | Orbite circulaire | Phase |
|---|---|---:|---:|---|---|
| star | — | 1 | 1 | — | — |
| rock | star | 0,65 | 0,88 | 0,35 UA | 25° |
| ocean | star | 1,6 | 1,2 | 1,08 UA | 145° |
| giant | star | 95 | 9,4 | 5,2 UA | 285° |
| ice | giant | 0,025 | 0,32 | 600 000 km | 340° |

La ceinture occupe l’intervalle de 2,1 à 3,2 UA. Sa densité visuelle est ajustable selon le budget GPU. Elle ne possède aucune fiche.

### D2 — Deux échelles lisibles

En vue orbitale, rayons et distances sont compressés avec la mention « Vue schématique ». Les mesures du panneau restent physiques. En gros plan, la lumière vient de la direction de l’étoile. La phase orbitale est fixe pour faciliter la comparaison de captures. La rotation et les effets atmosphériques sont visuels.

### D3 — Essai réversible du rendu

La démonstration utilise Three.js `WebGPURenderer`, des matériaux et effets nodaux TSL et Svelte 5. WebGPU est prioritaire. Le même rendu doit fonctionner sur le backend WebGL2 de ce moteur. Aucun shader de calcul réservé à WebGPU ne conditionne l’observation. Le choix définitif dépend des mesures et de la revue visuelle. Un point d’entrée dédié `/first-light.html` préserve le prototype sur `/`. L’animation ne modifie aucune donnée scientifique.

### D4 — Odyssée pour les astres, Cartographe pour les instruments

Le 13 décembre 2026, Matthieu a retenu **la variante D de la géante et de sa lune** comme référence de départ pour leurs matières. Le 15 décembre, la revue du trio précise la [direction artistique](../../PROJECT.md#direction-artistique). Les reliefs peuvent être très accentués tandis que les textures et les effets atmosphériques gardent leur finesse.

- **Géante** — Les crêtes crème du vortex ont un aspect cotonneux. Leurs volumes doux se défont en fins filaments dans les bandes nuageuses. Les anneaux restent fins et translucides, dans des tons bronze et ardoise.
- **Lune** — Des plaques de glace irrégulières forment des facettes lisibles jusque dans l’ombre indigo. Au bord du croissant, les fractures donnent l’impression qu’une faible lueur turquoise filtre sous la croûte.

La géométrie des anneaux de l’illustration reste approximative. La revue sur les captures du jeu vérifiera leur continuité et leurs occultations.

En gros plan sur la géante, un croissant de glace net se détache devant les bandes ocre et la courbe inclinée des anneaux. Les bandes crème et caramel présentent quelques nuances bleu pétrole. Une vaste plage de noir ponctuée d’étoiles suggère l’isolement et ménage une place pour la fiche à droite. Après ce cadrage initial, la caméra reste libre. Depuis la géante, l’étoile est à 105° et la lune à 340°. Une caméra lointaine proche de l’axe géante → lune voit ainsi environ 21 % du disque lunaire éclairé (angle de phase proche de 125°). Un léger décalage place le croissant près du bord éclairé de la géante. La lumière reste commune aux deux corps.

**Vue Système** — Matthieu a retenu la variante E. La vue inclinée conserve de l’espace entre les astres. La géante hors anneaux donne le diamètre maximal des planètes. La ceinture garde toute sa largeur. De rares fragments accrochent la lumière et projettent des ombres sur un bandeau de poussière fine. Un trait fin peut relier chaque étiquette à son astre pour distinguer notamment la géante de sa lune.

**Monde océanique** — Matthieu a retenu les deux références océaniques. En loupe faible (D), des nuages effilés laissent voir les volutes de différents bleus dans l’eau. En loupe intense (E), le relief de certains bancs s’accentue et les courants restent visibles entre eux. La lumière dorée sur les crêtes dépend de l’orientation de l’étoile. Ces deux études illustrent le principe de [loupe procédurale](../../PROJECT.md#direction-artistique). La génération de ce réglage par monde reste un sujet pour la suite.

Parmi les six [références visuelles](../../PROJECT.md#direction-artistique), quatre inspirent First Light (`system-E.png`, `first-light-D.png`, `ocean-D.png`, `ocean-E.png`). Les deux cartes régionales concernent Stellar Cartography. Les illustrations ne fixent aucun critère de conformité graphique. La recette évalue les captures du jeu selon les critères de cette spec.

| Dimension | Direction | Limite |
|---|---|---|
| Volume | Ombres cohérentes, reflet orienté, lumière rasante et terminateur lisible | Pas de contour dessiné ni d’aplats de lumière en paliers |
| Matière | Grandes masses lisibles de loin, transitions de teinte légèrement peintes, détails fins concentrés dans les fractures et les tourbillons | La touche suit le relief et tourne avec le corps. Aucun grain uniforme collé à l’écran |
| Couleur | Une dominante par scène, un accent coloré local, ombres nuancées et fond calme | Éviter la saturation globale, le halo qui efface les reliefs et les nébuleuses systématiques |
| Interface | Texte blanc cassé, traits fins, cyan de navigation, ambre d’alerte, unités explicites | Les libellés restent distincts des matières. L’astre reste lisible sans légende |

**Référence de ton** — Suivre les [repères de stylisation de SE3X](../../PROJECT.md#direction-artistique) pour les teintes et la touche peinte des matières. Dans SE3X, le contraste maximal appartient au sujet observé. La composition et les textures sont originales.

Le principe de [rendu des astres par couches](../../RENDU_ASTRAL.md) est retenu pour les planètes et les étoiles. Les techniques avancées et les seuils de détail y restent exploratoires. Les livrables de First Light sont ceux du § 4.

### D5 — Reconnaître un milieu, garder le doute sur le gisement

Le modèle fournit le matériau exposé et sa répartition. Le rendu en déduit une influence locale sur la réflectance, la rugosité et la teinte avant éclairage. Un même milieu peut accueillir plusieurs ressources. Le minerai enfoui, sa quantité et sa rareté ne pilotent jamais directement la palette.

Pour la démonstration, une bande d’affleurements sombres sur `rock` prend un éclat d’étain sous un angle rasant. La graine du corps fixe son emplacement. Ce motif de prospection est une convention artistique. Il peut, dans le jeu futur, inciter à chercher des métaux du groupe du platine. Aucune signature optique spécifique à l’iridium n’est postulée.

Trois variantes de recette partagent terrain, graine, lumière, rotation et caméra. A est la scène normale avec affleurements. B neutralise seulement la contribution du matériau exposé. C conserve A et change uniquement une donnée de test enfouie, absente des entrées du rendu. B et C sont réservées aux tests. Aucun inventaire ni système de gisements n’est requis.

## 4. Phases d’implémentation

### Phase 1 — Référence physique

**Objectif** — Obtenir une description vérifiable sans navigateur.

**Livrables**

- [x] Définir les cinq corps, leurs identifiants, leurs parents, les paramètres de la ceinture et les unités. Utiliser masses et rayons solaires pour l’étoile, terrestres pour les autres corps, distances en UA autour de l’étoile et en km autour de la géante.
- [x] Dériver la gravité de surface et la période orbitale circulaire des corps en orbite à partir de leur masse, de leur rayon, de leur distance et de la masse du parent. Documenter les constantes et les approximations.
- [x] Exposer en TypeScript pur les données et les graines de surface, sans import de moteur graphique, d’interface ou d’API navigateur.
- [x] Décrire dans la fixture le matériau exposé de `rock` et la graine de son masque. Séparer ces paramètres observables des données cachées de recette.

**TU prévus**

- [x] Vérifier sous Node les références Terre/Soleil (9,81 m/s² et 365,25 jours à 1 % près), la conversion km/UA, le parent de la lune et la stabilité des graines après permutation des corps.
- [x] Vérifier que A et C produisent les mêmes entrées visuelles, et que B ne modifie ni géométrie ni graine de relief.

**Bilan de complétion du 13 décembre 2026** — Les [10 tests sous Node](../../../src/simulation/firstLight.test.ts) passent. La [fixture](../../../src/simulation/firstLight.ts) utilise les identifiants comme clés. La lune tourne autour de la géante en 5,492 jours. Les variantes A et C produisent les mêmes entrées de surface. B neutralise uniquement les affleurements. La comparaison des images reste en phase 3.

Les [calculs](../../../src/simulation/orbitalPhysics.ts) utilisent les [paramètres gravitationnels du JPL](https://ssd.jpl.nasa.gov/astro_par.html) et le [rayon moyen terrestre](https://ssd.jpl.nasa.gov/planets/phys_par.html). La gravité vaut `GM / r²` au rayon de référence, en supposant une sphère et en négligeant la rotation. La période vaut `2π √(d³ / (GM_parent + GM_corps))` pour une orbite circulaire à deux corps, avec la distance entre centres. Les autres interactions sont négligées.

Les [contrôles](../../CONVENTIONS.md#développement) passent depuis la correction du prototype dans 8b6ed97 ([#14](https://github.com/legion-the-geth/space-explorer-3x/issues/14)).

### Phase 2 — Observer et revenir

En vue orbitale, glisser avec le bouton du milieu ou Espace + bouton gauche déplace la caméra. La molette zoome vers le curseur. En gros plan, le glisser gauche fait tourner la caméra autour du corps et la molette règle sa distance. Dans les deux vues, la liste reste accessible en cas de superposition. Tab parcourt ses boutons avec focus visible, Entrée ou Espace choisit un corps. Les raccourcis de caméra ne capturent pas ces touches sur les contrôles. Le retour restitue le focus au contrôle d’origine.

**Objectif** — Passer de la première observation au détail d’un monde sans perdre ses repères.

**Livrables**

- [x] Ajouter le point d’entrée au serveur Vite et au build multipage, avec initialisation asynchrone du moteur. Consigner le backend actif. Signaler le repli sur WebGL2 et afficher un diagnostic si aucun backend ne démarre.
- [x] Éprouver en premier la géante et la lune avec bandes, vortex, anneaux translucides, ombres réciproques géante/anneaux et fractures éclairées de biais.
- [ ] Séparer les couches utiles par corps. Combiner surface et nuages mobiles sur l’océan, atmosphère en lumière rasante, photosphère et couronne sur l’étoile. Moduler les matériaux visibles à partir de la fixture selon D5.
- [ ] Réserver les effets coûteux au gros plan. Conserver les grands motifs en vue orbitale. Composer en HDR, limiter le halo aux fortes luminances puis appliquer une courbe de rendu des tons. Figer l’exposition et le temps pour les comparaisons.
- [ ] Afficher le journal d’arrivée en français. Aucune correspondance fiable avec les cartes de la Voie lactée. Localisation indéterminée.
- [ ] Dessiner les orbites, les corps et la ceinture. Proposer pan, zoom à la molette, sélection au clic ou au clavier via la liste, retour par Échap ou bouton avec restauration du cadrage.
- [ ] Afficher nom provisoire, nature, rayon, masse et, pour les satellites et planètes, parent, distance, période et gravité avec unités. Identifier les valeurs calculées.
- [ ] Donner à chaque corps une signature visible en gros plan. Granulation et couronne pour l’étoile, relief minéral pour la rocheuse, reflets et nuages pour l’océan, bandes et anneaux inclinés pour la géante, fractures pour la lune.
- [ ] Synthétiser une ambiance légère avec Web Audio, désactivée au départ, avec activation et coupure accessibles. Signaler un échec audio dans l’interface en laissant la visite accessible. Respecter la préférence de mouvement réduit en supprimant les travellings et animations non essentielles.

**TU et intégration prévus**

- [ ] Tester la sélection, la restauration du cadrage, le format des mesures et le croissant de la lune au cadrage initial de la géante (moins de la moitié du disque éclairée). Vérifier les deux points d’entrée sur le build servi localement.

**Point intermédiaire du 13 décembre 2026** — Premier [gros plan interactif](../../ARCHITECTURE.md#essai-first-light) sur les deux corps. Les [commandes](../../../README.md#-démarrage-rapide) permettent de changer de cible, de masquer la fiche et de retrouver le cadrage initial. La vue système et le retour à son cadrage restent à construire.

| Essai local sous Linux | Résultat |
|---|---|
| Installation verrouillée et contrôles | 14 tests Vitest réussis, ESLint, Prettier, svelte-check et build multipage réussis. Avertissement de taille du module First Light de 879 ko avant compression. |
| Chromium 160.0.8195.19, SwiftShader, 1 600 × 900 | Les deux entrées fonctionnent en développement et sur le build sans accès externe. WebGL 2 en repli et forcé, WebGPU avec compositeur Vulkan logiciel. Sélection au clavier, rotation, zoom, redimensionnement à 1 024 × 768 et retour vérifiés. |
| Comparaison des captures locales sans interface | Après réinitialisation, PNG identique au cadrage initial sur chaque backend. Écart absolu moyen entre WebGPU et WebGL 2 forcé de 0,19 sur 255 par composante RVB. |
| Firefox 162.0 sans affichage | Aucun backend accessible, diagnostic visible en mode automatique et forcé. Rendu à revoir sur poste graphique. |

La tentative WebGPU avec le compositeur par défaut de Chromium a perdu le périphérique à la présentation. Le contrôle WebGPU réussi utilise `--enable-unsafe-webgpu --use-vulkan=swiftshader --use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface` dans le navigateur de test isolé. Aucune mesure de performance sur GPU physique à ce stade.

#### Revue du premier rendu

Le 13 décembre 2026, Matthieu a manipulé la scène de `ee5386f`. Il retrouve l’esprit des planches conceptuelles et apprécie la fiche scientifique. Avec un peu plus de recul, le halo de la géante et la petite taille de la lune se lisent mieux. Le cadrage d’ouverture reste à choisir. Cette première revue porte sur deux corps. La recette des cinq astres et la décision sur le moteur restent ouvertes.

**Constats du 13 décembre** — Les textures s’étirent aux pôles. Le relief de la glace repose encore sur la couleur. Les [matériaux du premier essai](../../ARCHITECTURE.md#essai-first-light) utilisent les normales des sphères lisses, sans variation locale de rugosité. La géante et sa lune partagent déjà la même lumière. Les bandes et le vortex sont fixes.

**Reprise proposée le 14 décembre 2026** — Commencer par la projection, puis éprouver la glace avant de généraliser la méthode. Ces essais guident l’itération visuelle. Le choix technique et le zoom par défaut restent à valider sur captures.

- [x] **Pôles.** Comparer les deux pôles, l’équateur et la couture à graine et caméra fixes sur les deux corps. Essayer de calculer les motifs à partir des directions XYZ locales sur la sphère, avec bruit 3D pour les turbulences et distances sphériques ou 3D pour les cellules de glace. Conserver les bandes liées à la latitude. Vérifier la continuité et la taille des motifs lors de la rotation et après rechargement. Comparer le coût de génération dans le worker. La projection triplanaire ou les faces d’un cube restent des alternatives.
- [x] **Lune.** Utiliser les mêmes frontières de plaques pour dériver hauteurs, normales et rugosité. Comparer sous lumière rasante les arêtes, les creux et le reflet de la glace polie ou givrée. Préserver la faible émission turquoise et l’ombre indigo. Évaluer le déplacement des sommets seulement si la silhouette le justifie.
- [x] **Géante.** Essayer plusieurs altitudes de nuages et leurs ombres, puis des vitesses différentielles et des filaments autour du vortex. Garder les anneaux fins et les ombres réciproques. Vérifier une image figée et le mouvement réduit.
- [ ] **Cadrage et lumière.** Comparer le cadrage initial à une vue légèrement reculée, avec et sans fiche. Préserver le croissant, le halo, l’espace sombre et la lisibilité de la lune. Vérifier le retour au cadrage retenu et la cohérence entre WebGPU et WebGL 2.

Pour reprendre sur `feat-003-first-light`, voir le [démarrage rapide](../../../README.md#-démarrage-rapide). Les captures de travail de `ee5386f` sont locales et hors Git dans `captures.local/` (`first-light.png`, `first-light-clean.png`, `first-light-ice.png`, `webgl-clean.png`). Elles servent de point de comparaison avec le rendu suivant. Les illustrations de référence restent séparées dans `concepts.local/`.

#### Relief de la lune — 14 décembre 2026

La [glace](../../../src/firstLight/ice.ts) combine plaques sphériques, hauteur des arêtes, occlusion locale des fractures et givre. Le [matériau](../../../src/firstLight/materials.ts) utilise une normale par texel et module la largeur et l’intensité du reflet selon la rugosité. Le croissant conserve un bord circulaire. Matthieu a validé les pôles de la lune et le gain de volume. Il souhaite des ruptures plus nettes et des reflets plus francs, sans augmenter systématiquement le dénivelé.

- Les captures locales `before-*` et `sculpt-*` comparent sept cadrages en WebGL 2 forcé avec la même graine et le même éclairage. Avec Vite, ouvrir `/captures.local/lune.html` sur le poste de développement. Les plaques ont changé de place avec la redistribution sphérique. Les deux pôles ont perdu leur motif radial. Le raccord, le plein jour, les fractures et le croissant ont été examinés. La comparaison de la géante suit ci-dessous.
- Dans un Web Worker de Chromium 160 sur dev-workstation, cinq générations alternées de la lune seule donnent une médiane de 254 ms pour la texture de 1 536 × 768 et de 719 ms pour les deux textures de 2 048 × 1 024. Cette mesure exclut le transfert, le rendu et la génération de la géante.
- Les 17 tests passent, dont la continuité polaire et méridienne, les normales, la plage de rugosité et l’alignement des fortes émissions avec les creux. Build et lint validés. Chromium 160 sous SwiftShader affiche la scène en WebGPU, WebGL 2 forcé et repli automatique. Firefox 162 sans affichage signale toujours l’indisponibilité des moteurs. Les performances sur GPU physique restent à mesurer.

#### Laboratoire des glaces — 14 décembre 2026

Le [laboratoire de développement](../../../glaces.html) compare les matières sur une lune isolée. Les lettres ci-dessous sont propres à cette étude, indépendante des contrôles de la rocheuse en D5. La scène jouable utilise désormais E ×2.

| Variante | Construction | Retour de Matthieu ou point à examiner |
|---|---|---|
| A · Glace initiale | Rendu de `fa6d4e1` | Pôles validés, jonctions trop douces |
| B · Blocs polis | Inclinaisons dans la carte de normales, ruptures franches et reflet blanc | À conserver. Bonne lecture de loin, joints trop réguliers de près |
| C · Glace fissurée | Longues fractures blanchies, nuances bleues et éclats spéculaires sur une sphère opaque | Référence préférée de Matthieu, à conserver telle quelle. La profondeur perçue lui convient |
| D · Glace mixte | La matière bleue de C recouvre des zones lisses et des régions de blocs inclinés, selon un masque local | À conserver pour des reliefs régionaux |
| E · Plaques planes | La glace bleutée et les longues fissures de C couvrent des polygones inclinés avec biseaux et flancs. Seul le maillage délimite les plaques | Matthieu valide le relief de ×6. Il envisage ×12 pour de très petits corps. Il retient ×2 pour la lune de First Light |

- [x] Conserver B et C et comparer les cartes de couleur et de détail aux essais locaux. *Identiques octet par octet en 2 048 × 1 024 pour la graine d’origine, y compris A par rapport à `fa6d4e1`.*
- [x] Essayer D et E à caméra et lumière fixes. *Surface moyenne visée par rapport à B, avec arrondi du nombre de plaques. Sur `first-light-v1:ice`, B compte 388 plaques et E en affiche 65, 49 ou 32 pour ×6, ×8 ou ×12. La géométrie change la silhouette sans modifier les mesures physiques.*
- [x] Vérifier la planéité des plateaux, la reproductibilité, les changements de graine et le retour de caméra. *21 tests Vitest réussis et revue du laboratoire sous Chromium 160 avec SwiftShader en WebGPU et WebGL 2 forcé.*
- [x] Retirer de E le dessin des petites plaques sous la géométrie et ajouter ×2. *Avec la graine d’origine, ×2 donne 194 plaques contre 65 en ×6. Les deux tailles conservent les mêmes fissures.*
- [x] Comparer E ×2 et ×6 avec Matthieu. *E ×2 est retenue. Conserver C et D et réserver les forts soulèvements aux lunes rares dans le futur univers généré.*

**Mesure locale indicative.** Sur `dev-workstation` (i5-9500T), médiane de cinq générations en worker à 2 048 × 1 024, 717 ms pour A et 1 728 ms pour C. Après chargement, en WebGL 2 logiciel, la médiane de dix rotations synchronisées par lecture d’un pixel atteint environ 172 ms pour C et 150 ms pour E dans un tampon de 824 × 760. Ce protocole inclut une synchronisation forcée et laisse entière la recette de phase 3 sur GPU physique.

#### Nuages de la géante — 14 décembre 2026

Le [matériau](../../../src/firstLight/clouds.ts) ajoute deux altitudes au fond fixe. Les modes **Base**, **Couches** et **Ombres** isolent la contribution des bancs, des filaments et de leurs ombres. Le cadrage d’ouverture reste inchangé. Matthieu valide les pôles, la rotation apparente du vortex et les différences de vitesse. Il souhaite une géante plus sombre et un relief des nuages plus marqué.

- Le comparateur local `/captures.local/nuages.html` juxtapose les deux générations à caméra, graine et lumière fixes en WebGL 2. Les tourbillons polaires remplacent les cercles concentriques grâce à une projection locale sur le plan XZ. Les tests de continuité couvrent le raccord et chaque pôle sur la base et les deux masques.
- Sur `dev-workstation`, cinq générations alternées de la géante seule dans un worker Chromium 160 à 3 072 × 1 536 donnent une médiane de 2 810 ms auparavant et 3 631 ms avec les masques. La texture RG ajoute 9 Mio avant mipmaps. Le mouvement réutilise ces cartes.
- Les 24 tests, le lint et le build passent. Sous Chromium 160 avec SwiftShader, le build en pause retrouve exactement les pixels du cadrage initial après rotation, zoom et réinitialisation en WebGPU, WebGL 2 forcé et repli automatique. À 1 600 × 900, l’écart absolu moyen entre WebGPU et WebGL 2 forcé vaut 0,19 sur 255 par composante RVB.
- En WebGL 2, pause, reprise, arrêt sur la lune et réduction des mouvements au démarrage et en cours de visite ont été vérifiés. Après plusieurs changements de cible, les compteurs restent à trois géométries et six textures. La fluidité sur GPU physique reste à mesurer.

#### Crépuscule et lune intégrée — 14 décembre 2026

- [x] Isoler le changement d’éclairage de la géante. Au terminateur, avant l’ombre des anneaux, la part de lumière directe passe d’environ 66 % à 7 %. L’orientation de l’étoile, le cadrage, les deux masques, le mouvement et les ombres entre couches restent identiques.
- [x] Intégrer la variante E ×2. La scène et le laboratoire partagent les mêmes cartes de glace, le matériau et le maillage. La graine de référence produit 194 plaques. Le rayon, l’orbite et les mesures de la lune sont inchangés.
- [x] Comparer les deux changements séparément. Le comparateur local `/captures.local/crepuscule.html` permet d’isoler la lumière, la lune ou les deux à la même phase. En WebGL 2, le gros plan lunaire reste identique après le changement de lumière. Après intégration de E ×2, les quatre vues sans lune restent identiques.
- [x] Vérifier le build sous Chromium 160 et SwiftShader. En pause, retour au cadrage initial identique au pixel près en WebGPU, WebGL 2 forcé et repli automatique. Écart absolu moyen entre WebGPU et WebGL 2 forcé à 1 600 × 900 de 0,20 sur 255 par composante RVB à l’ouverture. Quatre allers-retours entre les deux cibles en WebGL 2 conservent quatre géométries et six textures. Les cinq variantes du laboratoire fonctionnent. Les 25 tests, le lint et le build passent.
- [x] Après revue du contraste, essayer des bancs plus denses et plus larges en gardant la translucidité et la teinte locale. Comparer les ombres avant de modifier leur intensité.

#### Épaisseur des nuages — 14 décembre 2026

Matthieu valide la lune E ×2 devant la géante, le contraste et les courants de sens opposés. Le [matériau](../../../src/firstLight/clouds.ts) échantillonne chaque masque mobile à la base et au sommet de sa couche. La projection des ombres suit la nouvelle altitude moyenne. Les coefficients d’ombre, les vents et la lumière restent inchangés.

- Le comparateur local `/captures.local/epaisseur.html` isole le relief à opacité constante, puis le voile crème à 81 % ou 68 % d’opacité maximale. Les bancs restent à 75 %. Le voile à 68 % sert désormais de référence. L’onglet **Ombres** compare les deux modes quatre secondes après le début du cycle.
- À 3 072 × 1 536, pour `first-light-v1:giant`, la fraction de surface où le masque atteint au moins 128 sur 255 passe de 21,5 à 37,4 % pour les bancs et de 6,3 à 12,6 % pour le voile. La mesure pondère les texels par le cosinus de la latitude, avant animation et mélange. La capture du mode **Base** est identique au pixel près.
- Les 26 tests, le lint et le build passent. Sous Chromium 160 et SwiftShader, retour au cadrage initial identique en pause en WebGPU, WebGL 2 forcé et repli automatique. Écart absolu moyen entre WebGPU et WebGL 2 forcé de 0,20 sur 255 par composante RVB à 1 600 × 900. Pause, mouvement réduit et trois allers-retours entre les deux cibles vérifiés en WebGL 2. Quatre géométries et six textures après ces changements. Le coût des lectures supplémentaires reste à mesurer sur GPU physique.

#### Réglages des deux couches — 14 décembre 2026

Matthieu apprécie l’aspect cotonneux de `2220ae7`. Les [réglages](../../../src/firstLight/cloudSettings.ts) servent à comparer les amplitudes utiles à la génération de mondes, y compris pour de futures atmosphères océaniques.

- [x] Régler séparément l’opacité maximale et la couverture de chaque couche entre 0 et 100 %. La couverture est une estimation de surface dense avant animation. Sur la graine de référence à 512 × 256, les consignes 0, 5, 25, 50, 90 et 100 % sont reproduites à moins d’un point sur les deux masques.
- [x] Modifier les altitudes minimale et maximale en préservant l’ordre des couches. Doubler les altitudes de référence, puis réinitialiser sans changer la phase des vents. Conserver les réglages lors du passage sur la lune.
- [x] Consigner les [trois profils essayés par Matthieu sur FL-01 d](../../RENDU_ASTRAL.md#trois-profils-pour-fl-01-d). Il préfère le 2 pour cette géante. Le 3 ouvre une piste de comparaison des teintes à forte couverture. Les bornes des curseurs servent à explorer les variantes par monde. Le profil de démarrage reste inchangé.
- [x] Régler en direct les deux teintes des bancs et celle du voile. **Palette d’origine** conserve les curseurs. Comparaison locale du réglage 3 à teintes de bancs constantes dans `/captures.local/voiles.html` (crème, ocre, bleu ardoise).
- [x] Vérifier les changements de couleur en pause, les deux restaurations et trois allers-retours sur la lune. Sous Chromium et SwiftShader à 1 440 × 810, la réinitialisation complète retrouve les pixels de départ en WebGPU, WebGL 2 forcé et repli automatique. En WebGL 2 forcé, l’ouverture est aussi identique à la capture antérieure aux sélecteurs. Les 30 tests, le lint et le build passent.
- [x] Vérifier les extrêmes, la remise à zéro et le mode pause. Sur le build sous Chromium 160 et SwiftShader à 1 600 × 900, les deux opacités nulles donnent le mode **Base** au pixel près. Le retour aux réglages de départ est également identique en WebGPU, WebGL 2 forcé et repli automatique. La couverture maximale conserve le relief. Les 29 tests, le lint et le build passent. Les performances sur GPU physique restent à mesurer.

#### Référence visuelle et prochaine observation

- [x] Le 14 décembre 2026, Matthieu retient la géante annelée et sa lune E ×2 comme première référence visuelle de First Light. Le [panneau de réglage](../../../src/firstLight/CloudPanel.svelte) de `276fc6a` conserve le profil initial au démarrage et à la réinitialisation.
- [x] Conserver les [deux palettes au voile sombre et la variante ajustée](../../RENDU_ASTRAL.md#un-voile-sombre-sur-des-bancs-colorés). Les deux premières ont été rejouées en WebGL 2 forcé sous trois angles à phase fixe. Matthieu a essayé et apprécié les trois dans la scène interactive.
- [x] Isoler l’eau et le reflet stellaire du [monde océanique](../../RENDU_ASTRAL.md#océans) de D1 dans le laboratoire ci-dessous.
- [x] Revoir l’eau seule avec Matthieu. Il apprécie le scintillement et préfère les courants à 13 %, le reflet à 50 % et le scintillement à 150 %.
- [x] Matthieu retient ×4 et ajuste le contraste des courants à 15 %. Le reflet reste à 50 % et le scintillement à 150 %.
- [x] Matthieu valide l’eau seule après stabilisation du scintillement.
- [x] Le 14 décembre 2026, Matthieu compare les silhouettes de Nérée, d’Auréon et d’Iska. Il valide le mouvement du [cyclone de Nérée](../../RENDU_ASTRAL.md#nérée-en-mouvement) dans le laboratoire.
- [ ] Après la revue du relief et des ombres ci-dessous, intégrer Nérée à First Light.
- [x] **Auréon, 15 décembre 2026.** [Adapter le relief de Nérée à Auréon](../../RENDU_ASTRAL.md#géantes-gazeuses-et-anneaux) en gardant les bandes fines, les deux couches, leurs vents, les ombres et les occultations avec les anneaux. Matthieu confirme le gain de cohérence avec Iska et Nérée.
- [x] Matthieu valide le [profil Coton avec loupe adaptative et limbe visible](#relief-dauréon--15-décembre-2026) comme référence artistique d’Auréon.
- [ ] Choisir le cadrage et les réglages à l’ouverture de First Light. Le témoin historique reste en place.
- [ ] Étudier les [anneaux d’Auréon et la ceinture de FL-01](../../RENDU_ASTRAL.md#anneaux-planétaires-et-ceintures-dastéroïdes) ensemble à la prochaine séance, après la validation artistique d’Héméra. Construire un concept indépendant avant de découvrir la proposition parallèle d’Opus. Comparer les densités, les lacunes, la poussière et les occultations aux deux échelles. La prospection reste hors périmètre.

Le choix du cadrage initial, la revue des cinq astres et la mesure sur GPU cible restent ouverts. La validation de ce premier ensemble permet de poursuivre la phase 2.

#### Laboratoire océanique — 14 décembre 2026

Le [laboratoire de développement](../../../ocean.html) a d’abord présenté Nérée (FL-01 c) sans nuages, avec la graine de la fixture. La V1 garde les courants fixes et représente l’agitation de l’eau dans le reflet. La [scène](../../ARCHITECTURE.md#laboratoire-océanique) est indépendante du gros plan de la géante.

- [x] Ajouter les [trois finesses](../../RENDU_ASTRAL.md#océans) et reprendre les réglages de Matthieu à l’ouverture. En WebGL 2 forcé, ×1 reproduit exactement les pixels du globe de `267c19e` avec ces réglages à 1 440 × 810, avant et après zoom.
- [x] Vérifier sous Chromium 160 et SwiftShader le retour à ×2 par réinitialisation en WebGPU, WebGL 2 forcé et repli automatique. Sur les deux moteurs, en pause, l’aller-retour entre les finesses conserve la phase. Les variantes donnent les mêmes pixels quand le reflet ou le scintillement est nul. Les 34 tests et le lint passent.

- [x] Comparer **Jour**, **Rasant** et **Croissant** sous une étoile fixe. En pause, tourner la caméra pour observer le déplacement du reflet. Modifier indépendamment le contraste des courants, le reflet et le scintillement.
- [x] Vérifier la reproductibilité, les dimensions et la continuité du champ aux pôles et au méridien. Les 33 tests, le lint, le contrôle Svelte et le build passent. Vite signale toujours le module First Light de 892 ko.
- [x] Dans Chromium 160 avec SwiftShader à 1 440 × 810, retrouver les pixels du globe initial après changement de vue et réinitialisation en pause, en WebGPU, WebGL 2 forcé et repli automatique. Sur les deux moteurs, vérifier aussi le zoom, les réglages extrêmes, la pause, la reprise et la réduction des mouvements. Essais logiciels, performances sur GPU physique à mesurer.

**Stabilité du scintillement, 14 décembre 2026.** Matthieu remarque que l’ensemble du reflet change périodiquement de proportions. Les deux rotations orthogonales du [matériau](../../../src/firstLight/oceanMaterial.ts) remplacent le mélange qui corrélait les axes. L’ouverture et la réinitialisation reprennent le réglage 15 / 50 / 150 en ×4.

En vue **Rasant** à 1 440 × 810, caméra fixe, comparer 24 phases régulièrement espacées sur un cycle. Dans la zone du reflet (x = 480, y = 50, 445 × 500 px), mesurer l’écart type des coordonnées X et Y pondérées par la partie du canal rouge au-dessus de 100 sur 255. L’amplitude crête à crête divisée par la moyenne mesure la variation d’étendue des éclats brillants. Dans Chromium 160 avec SwiftShader en WebGL 2 forcé, elle passe de 18,49 % à 1,73 % en largeur et de 11,63 % à 1,84 % en hauteur par rapport à `61dbc68`, à réglages identiques. WebGPU donne les mêmes pourcentages après correction.

#### Première couche nuageuse de FL-01 c — 14 décembre 2026

- [x] Viser l’étude E avec une [enveloppe à épaisseur variable](../../ARCHITECTURE.md#laboratoire-océanique). Conserver le mode **Eau seule**, ajouter **Nuages** et **Ombres**. Dérive régulière, sans déformation des formations. Les réglages de l’eau restent accessibles.
- [x] Tester la reproductibilité, les pôles, le méridien et la couverture dense à 15, 24, 30 et 40 % à moins d’un point sur la carte de test. Les 37 tests, le lint et le build passent.
- [x] Vérifier sous Chromium 160 avec SwiftShader les extrêmes, la remise à zéro, les changements de mode, la dérive seule, le scintillement seul et la réduction des mouvements en WebGPU et WebGL 2 forcé. À 1 440 × 810 en WebGL 2 forcé, le mode **Eau seule** en pause retrouve les pixels de `4bede4f`. Repli automatique, changement d’épaisseur et accès aux réglages de l’eau sur écran étroit vérifiés. Performances à mesurer sur GPU physique.
- [x] Matthieu apprécie les sommets au crépuscule. La réserve sur la géante est précisée dans la [revue du trio](#référence-visuelle-et-prochaine-observation). Il préfère 20 % de couverture, 100 % de dérive et 2 % d’épaisseur de près, 5 % de loin. La planche locale `/captures.local/relief-ocean.html` conserve les essais initiaux.
- [x] Animer le [cyclone de Nérée](../../RENDU_ASTRAL.md#nuages-haute-atmosphère-et-magnétosphère) indépendamment de la dérive et garder les ombres synchronisées. En WebGPU et WebGL 2 forcé sous Chromium 160 avec SwiftShader, après 105 secondes sans dérive ni scintillement, le globe retrouve ses pixels de départ à 1 440 × 810. Réinitialisation, arrêt indépendant, réduction des mouvements et repli automatique vérifiés. Les 40 tests, le lint et le build passent.
- [x] Matthieu valide les noms Nérée, Auréon et Iska. Il juge la rotation rigide en 105 s trop rapide et propose 200 % de dérive pour un tour des bras en 300 s.
- [x] Comparer les modes **Rigide** et **Différentielle** dans le [laboratoire](../../../ocean.html). Le facteur ×2,5 ramène la période du mur de l’œil à 120 s. Régler la dérive de 100 à 400 %, les bras de 120 à 600 s et le facteur de ×1 à ×4. Pouvoir arrêter séparément la dérive et la rotation.
- [x] Vérifier sous Chromium 160 et SwiftShader le raccord du fondu, le facteur ×1 identique au mode rigide, les allers-retours en pause et la réinitialisation. Après 600 s à dérive et scintillement coupés, aucun pixel différent en WebGL 2 forcé (1 240 × 712) et un pixel à un niveau de rouge près en WebGPU (1 120 × 680). Repli automatique et extrêmes des curseurs vérifiés à 390 × 810. Les 43 tests, le lint et le build passent.
- [x] Le 14 décembre 2026, Matthieu valide la rotation différentielle de `ca255fd` sur son poste. Il retient [240 % de dérive, 360 s pour les bras et ×4 près de l’œil](../../RENDU_ASTRAL.md#nérée-en-mouvement), soit 90 s pour le mur. Le relais lui paraît fluide et le mouvement naturel. Cette observation qualitative laisse les mesures de la phase 3 ouvertes.

#### Comparateur de relief de Nérée — 15 décembre 2026

- [x] Reprendre le profil de mouvement validé au démarrage et à la réinitialisation. Retrouver la sortie de nuit du cyclone en [vue rasante à 480 s](http://localhost:5173/ocean.html?still&dawn).
- [x] Comparer à phase fixe deux intensités de relief sur la même carte de nuages et [l’amplification progressive de 2 à 5 %](../../RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) selon le diamètre apparent. La planche locale `/captures.local/relief-adaptatif.html` compare 2 % fixe, 5 % fixe et le mode adaptatif sous trois angles à 700, 500 et 280 px CSS. Les six vues supplémentaires isolent les ombres sur l’eau en **Rasant** et **Croissant**.
- [x] Sous Chromium 160 et SwiftShader, les vues à 700 et 280 px en adaptatif retrouvent les pixels des réglages fixes à 2 et 5 % respectivement, sous les trois angles en WebGL 2 forcé et en vue rasante en WebGPU. En pause à 500 px, les deux moteurs retrouvent l’image initiale après passage à 400 px par redimensionnement, puis après réinitialisation et retour en adaptatif. Reprise du mouvement vérifiée. Repli automatique à 390 × 810 en DPR 2 et mouvement réduit. Les 47 tests, le lint, le formatage, le contrôle Svelte et le build passent. Avertissement de taille à 892 ko pour First Light.
- [x] Le 15 décembre, Matthieu valide le [relief adaptatif de Nérée](../../RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) de 2 à 5 % et la fluidité de la transition au zoom continu dans les deux sens. Il apprécie la différence avec le témoin à 2 % fixe. Sur son PC équipé d’une RTX 5090, il ne constate pas de problème de fluidité. Les mesures de la phase 3 restent ouvertes.
- [ ] Terminer la revue des ombres sur l’eau à l’aube. À 500 px, Matthieu souhaite les conserver. Il propose une disparition progressive vers 350 px. Le premier essai envisagé de 450 à 350 px est consigné dans le rendu astral.

**Coût indicatif sur CPU, 15 décembre 2026.** Sur `593679b`, Chromium 160.0.8195.19 sans affichage, WebGL 2 forcé sous SwiftShader, i5-9500T dans le LXC de développement (5 processeurs logiques accessibles). Fenêtre de 1 440 × 810, tampon de 1 066 × 810, DPR 1. Vue **Rasant** à 480 s, profil de référence et relief adaptatif. Chaque changement de mode déclenche un dessin en pause suivi de la lecture synchrone d’un pixel. Après deux dessins de chauffe par mode et par diamètre, les six ordres possibles sont joués deux fois. Les durées médianes de ces douze dessins incluent la synchronisation.

| Diamètre CSS | Eau seule | Nuages | Ombres | Baisse de durée en coupant les ombres sur l’eau |
|---|---:|---:|---:|---:|
| 280 px | 197 ms | 1 455 ms | 1 520 ms | 4,3 % |
| 350 px | 211 ms | 1 572 ms | 1 662 ms | 5,4 % |
| 500 px | 245 ms | 1 969 ms | 2 095 ms | 6,0 % |
| 700 px | 287 ms | 2 550 ms | 2 730 ms | 6,6 % |

En animation avec ombres à 350 px, après 11,6 s de chauffe, 19 intervalles entre rappels de `requestAnimationFrame` couvrent 31,5 s, soit 0,60 image/s en moyenne et un intervalle médian de 1 658 ms. Aucune lecture de pixel pendant cette fenêtre. Ces résultats caractérisent le rendu logiciel à cet angle. Le passage de **Eau seule** à **Nuages** domine le coût. La recette de phase 3 sur GPU physique reste à faire.

#### Relief d’Auréon — 15 décembre 2026

Essai de l’[enveloppe à deux étages](../../ARCHITECTURE.md#essai-first-light), conduit [en relais entre Codex et Claude Code](../../ETUDES_3D.md#relais-entre-codex-et-claude-code). Sur [`/first-light.html?clouds&still`](http://localhost:5173/first-light.html?clouds&still), **Relief** place les bancs et le voile dans une enveloppe transparente parcourue comme celle de Nérée. **Limbe** laisse les crêtes dépasser du disque. Sans **Relief**, le rendu actuel sert de témoin. **Profil 2** reprend le réglage préféré du [14 décembre](../../RENDU_ASTRAL.md#trois-profils-pour-fl-01-d).

- [x] Conserver le témoin. En pause à 1 440 × 810, l’ouverture reste identique au pixel près à `52b0af5` en WebGL 2 forcé et en WebGPU.
- [x] Éclairer chaque couche au centre optique de sa propre partie visible. Un centre commun pourrait tomber dans l’intervalle entre les bancs et le voile. Les crêtes voient l’étoile au-delà du terminateur du fond et prennent une teinte orangée au crépuscule. En mode **Ombres**, trois sondages vers l’étoile séparent les faces éclairées des flancs.
- [x] Tirer la hauteur des colonnes de la densité et de son dépassement conservé dans les canaux B et A. Les cœurs gardent un dôme. Un champ de relief indépendant reste possible si cette forme ne suffit pas.
- [x] Prolonger le fond jusqu’à la base des bancs au-delà de la silhouette. Garder les dômes nets des bancs, adoucir le sommet et la base du voile et traiter les fines nappes comme des pellicules. Sans ces trois traitements, un liseré sombre et un anneau détaché apparaissaient au-dessus du limbe.
- [x] Dessiner les anneaux en deux moitiés, avant et après l’enveloppe. Les occultations restent cohérentes de part et d’autre de leur plan, à 4° au nord et au sud.
- [x] Mesurer la respiration des crêtes à 0, 2, 4 et 6 s. Le mélange des vents se répète toutes les 8 s. À 4 s, l’aire des crêtes hors du disque baissait de 22 % avec le profil par défaut et de 26 % avec le profil 2. Rétablir le contraste du mélange pour les hauteurs ramène ces baisses à 16 et 18 %.
- [x] Revoir le trio et comparer le limbe masqué aux crêtes visibles avec des altitudes réduites. Matthieu apprécie le relief cotonneux d’Auréon et le raccord des vents du vortex aux bandes. Garder les mouvements actuels pour cette comparaison.
- [x] Proposer le [profil Coton en pause](http://localhost:5173/first-light.html?clouds&still&profil=coton&relief=adaptatif&vue=recul), les trois raccourcis de diamètre et la bascule entre relief fixe et adaptatif. Les [quatre altitudes](../../RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) suivent le même facteur. Comparer les modes à phase et caméra fixes.
- [x] Corriger la perte des bancs lorsque le voile très fin épuise les 160 pas. Cas de régression à 280 px en relief fixe, mode **Couches**, bancs à 0,3–1 %, voile à 3,5–3,6 % et opacité du voile à zéro. Passer les bancs de 0 à 95 % doit changer l’image au centre. Répéter avec le sommet du voile à 4 %. Vérifié en WebGL 2 forcé.
- [x] Matthieu retient Coton avec la loupe adaptative. Les opacités et couvertures du profil 2 sont conservées. Les altitudes plus basses permettent de garder le limbe visible en gros plan. Le profil 2 accentué sert de repère pour les extrêmes, par exemple sur un petit monde de très faible gravité.
- [ ] À la recette en mouvement sur le poste de Matthieu, surveiller la discrétion de la transition dans les deux sens du zoom et le cycle du vortex.

Les liens de comparaison acceptent `relief=enveloppe` ou `relief=adaptatif`, `limbe=0`, `profil=2` ou `profil=coton`, `mode=0`, `1` ou `2`, `t=` en secondes et `vue=ouverture`, `pres`, `recul`, `aube`, `anneaux-nord` ou `anneaux-sud`. Par exemple, le [terminateur rasant au profil 2](http://localhost:5173/first-light.html?clouds&still&vue=aube&profil=2&relief=enveloppe). La planche compare chaque vue en **Actuel**, **Enveloppe sans limbe** et **Enveloppe**, ainsi que les quatre phases et le mode **Couches**.

**Constats pour la revue.** Avec les altitudes par défaut, les crêtes dépassent de 8 à 14 px à l’ouverture. Au terminateur, la hauteur sépare l’éclairement des crêtes et des creux d’environ 0,06, contre 0,24 sur Nérée. L’effet reste discret. Le profil 2 relève les sommets à 3 et 6 % et montre des sommets orangés qui avancent dans la nuit. Sur ce cadrage, la correction à distance du profil Coton agit en recul. Auréon mesure environ 1 130 px à l’ouverture et 630 px en vue reculée, contre 280 à 700 px pour Nérée.

**Contrôles du premier essai.** Les 50 tests, le lint, le formatage, le contrôle Svelte et le build passent. Avertissement de taille à 899 ko pour First Light. Sous Chromium 160 et SwiftShader, les bascules, le profil 2 par bouton et par lien, un sommet du voile à 8 %, le mouvement, la pause et l’aller-retour sur la lune sont vérifiés en WebGL 2 forcé, WebGPU et repli automatique. En relief, l’écart absolu moyen entre WebGPU et WebGL 2 forcé vaut 0,20 sur 255 par composante, comme le témoin (0,21). En rendu logiciel, une capture de l’ouverture passe d’environ 9 à 14 s, génération des textures et compilation comprises. Ce repère ne remplace pas la mesure sur GPU de la phase 3.

**Contrôles du comparateur.** Les 53 tests, le lint, le formatage, le contrôle Svelte et le build passent. Avertissement de taille à 902 ko pour First Light. Sous Chromium 160 et SwiftShader, retour du relief fixe à l’adaptatif à 500 px identique au pixel près à phase figée en WebGPU et en WebGL 2 forcé. À 500 px en mode adaptatif, l’écart absolu moyen entre les deux moteurs est de 0,27 sur 255 par composante RVB sur l’image entière à 1 440 × 810. Égalité des deux modes à 700 px en WebGL 2. Contrôle du zoom au bouton du milieu, du retour d’Iska, du redimensionnement, de l’animation et de la pause. Retour à Nérée et raccourci 280 px vérifiés.

**Cycle des vents du profil Coton.** Avec le repli automatique WebGL 2, en vue reculée à 500 px de diamètre sur 1 440 × 810, comparer les captures avec et sans limbe à phase identique. Un pixel compte si au moins une composante RVB diffère de plus de 4 sur 255. À 0, 2, 4, 6 et 8 s, le limbe modifie respectivement 8 634, 8 567, 8 527, 8 562 et 8 634 pixels. La baisse à 4 s atteint 1,24 % sur cette mesure qui inclut le plancher. Elle ne se compare pas directement à l’aire des seules crêtes des premiers essais. Les images avec limbe à 0 et 8 s sont identiques.

#### Captures sur Intel UHD 630 — 15 décembre 2026

Sur le code de `f190fb2`, [Chromium hors écran](../../ETUDES_3D.md#capturer-hors-écran-sur-intel-uhd-630) 160.0.8195.19, i915, Mesa 25.0.7, fenêtre de 1 440 × 810 en DPR 1. ANGLE identifie l’UHD 630 via Vulkan. Le périphérique WebGPU de la scène est fourni par Intel Gen 9 sans repli. Le contexte WebGL 2 forcé rapporte la même carte.

- [x] **Auréon et Iska.** Coton adaptatif en pause, vue reculée. Sur chaque moteur, la série 500 → 280 → 700 → 500 px restitue exactement la première image à 500 px. Aller-retour sur Iska effectué. À 500 px, écart absolu moyen sur l’image entière de 0,011 sur 255 par composante RVB entre WebGPU et WebGL 2 sur Intel, de 0,047 entre WebGPU sur Intel et WebGPU sous SwiftShader.
- [x] **Nérée.** Capturer le laboratoire en WebGPU et reprendre en WebGL 2 forcé le [protocole de dessin synchronisé sur CPU](#comparateur-de-relief-de-nérée--15-décembre-2026). Vue rasante à 480 s, relief adaptatif, tampon de 1 066 × 810 sans anticrénelage. Durées médianes de douze dessins par mode et diamètre, lecture d’un pixel comprise.

| Diamètre CSS | Eau seule | Nuages | Ombres | Baisse de durée en coupant les ombres sur l’eau |
|---|---:|---:|---:|---:|
| 280 px | 5,10 ms | 30,35 ms | 31,85 ms | 4,7 % |
| 350 px | 5,20 ms | 32,10 ms | 33,60 ms | 4,5 % |
| 500 px | 5,70 ms | 36,50 ms | 38,20 ms | 4,5 % |
| 700 px | 6,20 ms | 44,60 ms | 47,05 ms | 5,2 % |

**Animation à 350 px.** Ombres sur l’eau actives, épaisseur de 4 %. Après 10 s de chauffe, relever les intervalles entre rappels de `requestAnimationFrame` pendant au moins 30 s, sans lecture de pixel dans cette fenêtre. Les quatre pauses de plus de 500 ms de chaque passage sont incluses dans la moyenne.

| Passage | Intervalles | Durée | Cadence moyenne | Médiane | 95ᵉ percentile | Maximum |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 881 | 30,80 s | 28,6/s | 33,4 ms | 35,3 ms | 1 523,5 ms |
| 2 | 891 | 30,03 s | 29,7/s | 33,4 ms | 34,9 ms | 1 458,6 ms |

Sur cette scène, Chromium appelle la boucle d’animation environ 48 fois plus souvent que sous SwiftShader (0,60/s). La lecture synchrone d’un pixel après la pause prend encore 641 puis 1 801 ms, sans erreur WebGL. La cause des interruptions reste à établir. Ces intervalles hors écran ne mesurent pas la présentation effective sur un moniteur.

Le passage de l’eau seule aux nuages domine le coût. À 350 px, retirer les ombres économise 1,50 ms sur le dessin synchronisé. Le [fondu envisagé](../../RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) reste une étude de lisibilité. La recette complète de phase 3 sur GPU cible reste ouverte.

#### Laboratoire solaire — 16 décembre 2026

- [x] Proposer une [étude indépendante de FL-01](../../ARCHITECTURE.md#laboratoire-solaire) à partir du concept B choisi par Matthieu. Réduire la taille et la blancheur des granules, distinguer la [fontaine de gauche](http://localhost:5173/soleil.html?vue=jet) de [l’arche](http://localhost:5173/soleil.html?vue=arc) et séparer la rotation du corps de l’activité du plasma.
- [x] Sur Chromium 160 et l’Intel UHD 630 hors écran, vérifier le [globe en pause](http://localhost:5173/soleil.html?still), les deux cadrages, les extrêmes des réglages, la pause après animation, le masquage de l’interface et le retour au canevas initial identique après rotation de caméra et zoom en WebGPU et WebGL 2 forcé (fenêtre 1 440 × 810). Repli automatique sans API WebGPU, mouvement réduit et réinitialisation vérifiés à 390 × 810. Les 56 tests, le lint, le formatage, le contrôle Svelte et le build passent. Avertissement de taille à 902 ko pour First Light.
- [x] Première revue en mouvement avec Matthieu sur `25ef46d`. Les [réglages préférés](../../MATRICE_ASTRES.md#étoiles--intentions-du-16-décembre-2026) préservent la convection avec une forte blancheur. Le limbe dense et la couronne diffuse lui plaisent. Certaines pointes semblent parfois redescendre vers le disque, effet à comparer avant toute modification.
- [x] Après la [revue de l’étude parallèle](../../MATRICE_ASTRES.md#étoiles--intentions-du-16-décembre-2026), Matthieu retient **Héméra** comme nom de l’étoile de FL-01. La convection et la couronne du laboratoire principal restent la base de travail.

#### Comparateur d’Héméra — 17 décembre 2026

- [x] Dans `e00fe2f`, préserver le témoin de `25ef46d` à l’ouverture et à la réinitialisation. Proposer le [profil Héméra](http://localhost:5173/soleil.html?profil=hemera), les tourbillons liés à la finesse, le nombre et la taille des taches, trois raccourcis de scintillement et le plafond des fontaines. Les [paramètres d’essai](../../MATRICE_ASTRES.md#étoiles--intentions-du-16-décembre-2026) restent distincts des normales de génération.
- [x] Essayer une torsion souple sur les arches du laboratoire. À phase fixe, comparer les [fils au limbe](http://localhost:5173/soleil.html?profil=hemera&still&vue=arc) aux [arches d’origine](http://localhost:5173/soleil.html?profil=hemera&still&vue=arc&fils=0). [Devant le disque](http://localhost:5173/soleil.html?profil=hemera&still&vue=disque), les brins rouges disparaissent en grande partie en [émission seule](http://localhost:5173/soleil.html?profil=hemera&still&vue=disque&absorption=0). L’absorption proposée les rend plus lisibles.
- [x] Sur Chromium 160 hors écran avec Intel UHD 630, vérifier les quatre vues, les profils et les variantes réversibles, les extrêmes, la pause après animation, le zoom, le retour au témoin et le masquage de l’interface en WebGPU et WebGL 2 forcé à 1 440 × 810. En WebGPU, la vue Arche du témoin à zéro seconde restitue à l’identique les pixels de la scène avant modification (1 066 × 810). Repli automatique sans API WebGPU, mouvement réduit et commandes vérifiés à 390 × 810. Les 59 tests, le lint, le formatage ciblé, le contrôle Svelte et le build passent. Avertissement de taille à 902 ko pour First Light.
- [x] Revue du 17 décembre avec Matthieu. La surface lui plaît, notamment dix taches à 100 % d’intensité et 80 % de taille. Les fils améliorent les croisements mais restent trop nets et persistants. Héméra peut se suffire à elle-même sans grandes protubérances.

#### Nappes de plasma — 18 décembre 2026

- [x] Dans `20f59d2`, conserver les deux témoins et comparer [Calme](http://localhost:5173/soleil.html?plasma=calme&still), [Rasant](http://localhost:5173/soleil.html?plasma=rasant&still) et [Nappes](http://localhost:5173/soleil.html?plasma=nappes&still) à surface et phase identiques. Les [nappes et les fontaines](../../ARCHITECTURE.md#laboratoire-solaire) se renouvellent selon des cycles locaux. L’éjection coronale reste réservée aux événements aléatoires.
- [x] Sur Chromium 160 et l’Intel UHD 630 hors écran, vérifier le sélecteur, les vues, le déphasage des gerbes, l’absorption, les extrêmes, le retour au temps initial et le lien direct sur l’arche. Contrôles en WebGPU et WebGL 2 forcé à 1 440 × 810 avec animation, pause, rotation de caméra, zoom et réinitialisation. La vue Arche du témoin WebGPU reste identique au pixel près. Repli automatique sans API WebGPU, mouvement réduit et curseur testés à 390 × 810. Les 63 tests, le lint, le formatage ciblé, le contrôle Svelte et le build passent. Avertissement de taille à 902 ko pour First Light.
- [x] Revue du 18 décembre. Matthieu apprécie les nappes, surtout leur apparition et leur disparition, et le nouveau rendu des fontaines. Il souhaite une convection à 100–120 % et des projections à 10–20 %, avec trois phases de durée comparable.

#### Rythme des nappes — 18 décembre 2026

- [x] Dans `b21c135`, séparer les vitesses de la convection et des projections. [Essayer la naissance de la grande arche](http://localhost:5173/soleil.html?plasma=nappes&vue=arc&t=6.3). Les [paramètres d’essai](../../MATRICE_ASTRES.md#étoiles--intentions-du-16-décembre-2026) donnent environ 20,2 s par phase et 6,7 s de repos à 15 %. Le témoin à l’ouverture garde ses deux vitesses à 100 %.
- [x] Les 64 tests, le lint, le formatage ciblé, le contrôle Svelte et le build passent avec l’avertissement de taille à 902 ko. Sur Chromium 160 et l’Intel UHD 630, isoler successivement chaque horloge en WebGPU et WebGL 2 forcé, vérifier le changement de vitesse sans saut, le curseur à convection fixe, les extrêmes, la pause et la réinitialisation. Témoin WebGPU identique au pixel près sur la vue Arche. Repli automatique et mouvement réduit contrôlés à 390 × 810.
- [x] **Validation artistique d’Héméra, 18 décembre 2026.** Après observation en mouvement, Matthieu retient les nappes et les fontaines avec **132 % de convection et 8 % pour les arcs et jets**. Le contraste entre la surface animée et la lente évolution des grandes formes donne à l’astre sa majesté. La [matrice](../../MATRICE_ASTRES.md#étoiles--intentions-du-16-décembre-2026) distingue ce choix des réglages de départ du laboratoire. Le scintillement reste réglable.
- [ ] Intégrer Héméra à First Light et vérifier le rendu aux deux échelles lors de la recette de phase 3.

**Bilan de complétion** — À renseigner après réalisation.

### Phase 3 — Épreuve visuelle et technique

Les captures de la seule surface du jeu et les mesures sont jointes au ticket chapeau. La décision dans `docs/adr/` les référence. Sans retour de Matthieu, le bilan visuel reste en attente et la spec ouverte.

**Objectif** — Décider si cette direction mérite de servir de base à la suite.

**Livrables**

- [ ] Conserver des captures de la vue d’ensemble et des cinq gros plans à phase identique. Faire évaluer à Matthieu la lisibilité et la diversité des mondes.
- [ ] Capturer la géante et la lune avec et sans interface. Comparer les variantes A/B/C de la rocheuse à temps et exposition figés, sous le même éclairage rasant, puis vérifier que le reflet évolue avec l’angle et que le motif reste fixé au sol.
- [ ] Tester Firefox et Chromium sous Linux en sélection automatique, puis avec `forceWebGL: true`. Vérifier le backend obtenu, comparer les repères, la transparence et les mesures. Consigner chaque combinaison indisponible. Un repli ne valide aucune exécution WebGPU.
- [ ] Mesurer sur un poste documenté (GPU, navigateur, backend actif, résolution réelle du tampon, qualité) à 1920 × 1080 après 10 s de chauffe, pendant 30 s pour la vue système et pour chaque gros plan. Consigner FPS médians et 95e percentile du temps de trame. Cible indicative de 60 FPS médians par vue.
- [ ] Comparer un mode allégé réduisant le coût des effets si la cible est manquée. Distinguer les résultats de chaque backend effectivement mesuré. Consigner les limites et la décision motivée de conserver, adapter ou écarter le moteur dans un ADR.

**TU et intégration prévus**

- [ ] Rejouer dix cycles de sélection et retour, vérifier que les nombres de géométries et textures allouées au retour en vue orbitale ne dépassent plus ceux du premier cycle complet de chauffe sur les cinq corps. Vérifier l’absence d’erreur console inattendue et le silence après coupure, y compris au retour en vue orbitale.

**Bilan de complétion** — À renseigner après réalisation.

## 5. Critères d’acceptation

- [x] Depuis le build local, les deux adresses répondent et la démonstration fonctionne sans téléchargement externe. La démonstration indique un repli éventuel. Si les deux backends échouent, un message explique la limite.
- [ ] À l’arrivée, le journal laisse ouverte la localisation du vaisseau. Les cinq corps sont accessibles à la souris et au clavier.
- [ ] Chaque gros plan montre les caractères de surface prévus en phase 2 et les corps non lumineux présentent un côté éclairé cohérent avec la position de l’étoile.
- [x] En WebGPU et en WebGL2 forcé, la géante, son anneau et sa lune gardent les mêmes traits distinctifs, les mêmes mesures et une occultation cohérente. *(Observé sur Chromium 160 avec SwiftShader le 13 décembre 2026, à confirmer sur le GPU cible.)*
- [ ] À cadrage fixe, la différence entre A et B se limite aux affleurements. A et C sont indiscernables. L’indice reste lisible en niveaux de gris grâce au contraste de matière et aucune fiche ne révèle de gisement.
- [ ] La lune indique la géante comme parent. Zoomer ou recharger conserve les mesures et les repères de surface. Le retour rétablit le cadrage précédent.
- [ ] Le son reste muet avant activation et peut être coupé. En mouvement réduit, le passage au détail est immédiat.
- [ ] Les performances par vue et la décision sur le moteur sont consultables avec les captures de référence, y compris si l’essai est négatif.
- [ ] Matthieu a confirmé sur les captures que les cinq astres se distinguent sans les légendes et que les mesures restent lisibles.

## 6. Points de vigilance

| # | Risque | Mitigation |
|---|---|---|
| 1 | Un joli rendu masque des distances trompeuses | Étiquette de schéma et unités physiques indépendantes |
| 2 | Les effets occultent les corps ou le texte | Contraste, liste de sélection et revue des captures |
| 3 | Les résultats dépendent du GPU | Protocole reproductible et qualité documentée |
| 4 | La stylisation rend toutes les planètes semblables | Signatures par couche, revue sans légende et comparaison en niveaux de gris |
| 5 | Le rendu divulgue des données réservées aux instruments | Paramètres visibles uniquement et contrôle A/C |

## 7. Évolutions futures

**Génération des mondes.** Le 14 décembre 2026, Matthieu a retenu la [propagation des graines et la bibliothèque de matières](../../RENDU_ASTRAL.md#de-la-graine-aux-régions). La génération complète reste hors du périmètre de la fixture First Light. Pour le futur cadrage du simulateur, les comportements recherchés sont les suivants.

| Principe pour le futur simulateur | Comportement recherché |
|---|---|
| Reproductibilité | À graine, identifiants et versions identiques, les corps et régions restent les mêmes quel que soit l’ordre des visites. Un nouveau détail de givre conserve les positions des impacts et des fractures. |
| Compatibilité | Le milieu physique et son histoire bornent les variations possibles. Une même matière peut habiller plusieurs corps et plusieurs variantes peuvent cohabiter par région. |
| Diversité | La graine, les propriétés physiques et la composition peuvent varier séparément à l’essai. À plusieurs distances, le relief, les dépôts et les instruments gardent des repères communs. |
| Observation | Les réglages graphiques et la loupe procédurale préservent les mesures et l’état de l’expédition. Les informations réservées au scan restent absentes des entrées du rendu visible. |

Les [instruments](https://github.com/legion-the-geth/space-explorer-3x/issues/5) pourront révéler des informations absentes du visible. Une anomalie thermique peut apparaître en infrarouge, un composé donner une signature spectrale et une sonde affiner le diagnostic. Chaque mode interroge le même monde, avec sa résolution, son incertitude et sa légende. Une représentation en fausses couleurs est identifiée comme telle.

Génération par secteurs, carte et premiers sauts. La question du retour vers la Terre reste ouverte.

## 8. Références

- [Ticket chapeau #1 et preuves de recette](https://github.com/legion-the-geth/space-explorer-3x/issues/1)
- [ADR-001 — Séparation de la simulation](../../adr/001-simulation-independante.md)
- [Skill Three.js du projet](../../../.claude/skills/threejs/SKILL.md)
- [Vision du jeu](../../PROJECT.md)
- [Trajectoire](../../ROADMAP.md)
- [Architecture du prototype](../../ARCHITECTURE.md)
- [Conventions](../../CONVENTIONS.md)
