---
title: First Light — observer le système d’arrivée
status: BACKLOG
priority: must-have
complexity: high
branch: feat-003-first-light
depends-on: []
created: 2026-12-13
updated: 2026-12-13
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
| Observation | Vue orbitale inclinée, gros plan des cinq corps, panneau scientifique, ambiance sonore fournie, activation facultative |
| Support | Firefox et Chromium de bureau (versions consignées à la recette), souris et clavier, exécution locale sans service distant |

### Out of Scope

Carte galactique, génération statistique, navigation interstellaire, scan progressif, extraction, avaries, sauvegarde de partie et résolution de l’anomalie. La ceinture sert de repère visuel. Ses fragments ne sont pas sélectionnables.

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
| ice | giant | 0,025 | 0,32 | 600 000 km | 40° |

La ceinture occupe l’intervalle de 2,1 à 3,2 UA. Sa densité visuelle est ajustable selon le budget GPU. Elle ne possède aucune fiche.

### D2 — Deux échelles lisibles

En vue orbitale, rayons et distances sont compressés avec la mention « Vue schématique ». Les mesures du panneau restent physiques. En gros plan, la lumière vient de la direction de l’étoile. La phase orbitale est fixe pour faciliter la comparaison de captures. La rotation et les effets atmosphériques sont visuels.

### D3 — Essai réversible du rendu

La démonstration utilise Three.js avec WebGL2 pour la scène et Svelte 5 pour l’interface. Leur adoption à long terme dépend de l’essai. Un point d’entrée dédié `/first-light.html` préserve le prototype sur `/`. Une décision d’architecture documentera le résultat de l’essai. L’animation ne modifie aucune donnée scientifique.

## 4. Phases d’implémentation

### Phase 1 — Référence physique

**Objectif** — Obtenir une description vérifiable sans navigateur.

**Livrables**

- [ ] Définir les cinq corps, leurs identifiants, leurs parents, les paramètres de la ceinture et les unités. Utiliser masses et rayons solaires pour l’étoile, terrestres pour les autres corps, distances en UA autour de l’étoile et en km autour de la géante.
- [ ] Dériver la gravité de surface et la période orbitale circulaire des corps en orbite à partir de leur masse, de leur rayon, de leur distance et de la masse du parent. Documenter les constantes et les approximations.
- [ ] Exposer en TypeScript pur les données et les graines de surface, sans import de moteur graphique, d’interface ou d’API navigateur.

**TU prévus**

- [ ] Vérifier sous Node les références Terre/Soleil (9,81 m/s² et 365,25 jours à 1 % près), la conversion km/UA, le parent de la lune et la stabilité des graines après permutation des corps.

**Bilan de complétion** — À renseigner après réalisation.

### Phase 2 — Observer et revenir

En vue orbitale, glisser avec le bouton du milieu ou Espace + bouton gauche déplace la caméra. La molette zoome vers le curseur. En gros plan, le glisser gauche fait tourner la caméra autour du corps et la molette règle sa distance. Dans les deux vues, la liste reste accessible en cas de superposition. Tab parcourt ses boutons avec focus visible, Entrée ou Espace choisit un corps. Les raccourcis de caméra ne capturent pas ces touches sur les contrôles. Le retour restitue le focus au contrôle d’origine.

**Objectif** — Passer de la première observation au détail d’un monde sans perdre ses repères.

**Livrables**

- [ ] Ajouter le point d’entrée au serveur Vite et au build multipage, avec écran de diagnostic si WebGL2 manque.
- [ ] Afficher le journal d’arrivée en français. Aucune correspondance fiable avec les cartes de la Voie lactée. Localisation indéterminée.
- [ ] Dessiner les orbites, les corps et la ceinture. Proposer pan, zoom à la molette, sélection au clic ou au clavier via la liste, retour par Échap ou bouton avec restauration du cadrage.
- [ ] Afficher nom provisoire, nature, rayon, masse et, pour les satellites et planètes, parent, distance, période et gravité avec unités. Identifier les valeurs calculées.
- [ ] Donner à chaque corps une signature visible en gros plan. Granulation et couronne pour l’étoile, relief minéral pour la rocheuse, reflets et nuages pour l’océan, bandes et anneaux inclinés pour la géante, fractures pour la lune.
- [ ] Ajouter une ambiance locale désactivée au départ, avec activation et coupure accessibles. Signaler un échec audio dans l’interface en laissant la visite accessible. Respecter la préférence de mouvement réduit en supprimant les travellings et animations non essentielles.

**TU et intégration prévus**

- [ ] Tester la sélection, la restauration du cadrage et le format des mesures. Vérifier les deux points d’entrée sur le build servi localement.

**Bilan de complétion** — À renseigner après réalisation.

### Phase 3 — Épreuve visuelle et technique

Les captures de la seule surface du jeu et les mesures sont jointes au ticket chapeau. La décision dans `docs/adr/` les référence. Sans retour de Matthieu, le bilan visuel reste en attente et la spec ouverte.

**Objectif** — Décider si cette direction mérite de servir de base à la suite.

**Livrables**

- [ ] Conserver des captures de la vue d’ensemble et des cinq gros plans à phase identique. Faire évaluer à Matthieu la lisibilité et la diversité des mondes.
- [ ] Mesurer sur un poste documenté (GPU, navigateur, résolution réelle du tampon, qualité) à 1920 × 1080 après 10 s de chauffe, pendant 30 s pour la vue système et pour chaque gros plan. Consigner FPS médians et 95e percentile du temps de trame. Cible indicative de 60 FPS médians par vue.
- [ ] Comparer un mode allégé réduisant le coût des effets si la cible est manquée. Consigner les limites et la décision motivée de conserver, adapter ou écarter le moteur dans un ADR.

**TU et intégration prévus**

- [ ] Rejouer dix cycles de sélection et retour, vérifier que les nombres de géométries et textures allouées au retour en vue orbitale ne dépassent plus ceux du premier cycle complet de chauffe sur les cinq corps, les erreurs console et la coupure du son.

**Bilan de complétion** — À renseigner après réalisation.

## 5. Critères d’acceptation

- [ ] Depuis le build local, les deux adresses répondent et la démonstration fonctionne sans téléchargement externe. En l’absence de WebGL2, un message explique la limite.
- [ ] À l’arrivée, le journal laisse ouverte la localisation du vaisseau. Les cinq corps sont accessibles à la souris et au clavier.
- [ ] Chaque gros plan montre les caractères de surface prévus en phase 2 et les corps non lumineux présentent un côté éclairé cohérent avec la position de l’étoile.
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

## 7. Évolutions futures

Génération par secteurs, instruments, carte et premiers sauts. La question du retour vers la Terre reste ouverte.

## 8. Références

- [Ticket chapeau #1 et preuves de recette](https://github.com/legion-the-geth/space-explorer-3x/issues/1)
- [ADR-001 — Séparation de la simulation](../../adr/001-simulation-independante.md)
- [Vision du jeu](../../PROJECT.md)
- [Trajectoire](../../ROADMAP.md)
- [Architecture du prototype](../../ARCHITECTURE.md)
- [Conventions](../../CONVENTIONS.md)
