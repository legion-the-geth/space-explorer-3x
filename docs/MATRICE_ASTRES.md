# Matrice de génération des astres

Cette matrice recueille les résultats des [études 3D](ETUDES_3D.md) pour le futur simulateur. Le [rendu par couches](RENDU_ASTRAL.md) explique les matières. La [spec First Light](specs/2_IN_PROGRESS/feat-003-first-light.md) conserve les essais et les preuves. Les cinq corps de FL-01 restent définis à la main.

## Lire et enrichir la matrice

Après chaque résultat concluant, mettre à jour les lignes concernées et dater la revue. Une ligne peut regrouper des paramètres indissociables si leur ordre est explicite.

| Famille et milieu | Paramètre et unité | Plage du laboratoire | Référence retenue | Génération min / normale / max | Phénomène rare, conditions et fréquence | Source et date |
|---|---|---|---|---|---|---|
| Modèle à copier | Nom et unité | Bornes ou choix accessibles | Valeur, graine ou profil validé | Trois valeurs ou choix usuels | Effet observable, paramètres liés, population concernée | Lien vers l’essai |

- **Plage du laboratoire.** Un curseur peut atteindre des extrêmes volontairement peu plausibles. Préciser les limites effectivement éprouvées dans le compte rendu.
- **Référence.** Valeur retenue pour un exemple, même exceptionnel. Indiquer séparément le témoin si l’ouverture du laboratoire le conserve.
- **Génération.** La normale est la valeur la plus probable dans ce milieu. Les écarts deviennent moins fréquents vers les bornes. Pour des catégories, indiquer le choix usuel et les alternatives compatibles. Marquer toute hypothèse « proposée ». Un tiret signifie « à déterminer ». Aucune valeur manquante ne vaut zéro.
- **Caractère exceptionnel.** Décrire ce qui change ensemble et ce qui doit rester stable. Donner l’unité de fréquence (par système, par astre éligible ou par région). Vérifier sur une population que la fréquence du phénomène complet correspond à la cible.

Le milieu et la composition déterminent les phénomènes possibles. Tirer ensuite un caractère commun aux paramètres liés, puis varier chacun dans ses limites. Par exemple, un régime de petits cyclones rapides peut lier leur nombre, leur taille et leur vitesse. Une même intensité d’activité prend d’autres formes dans la glace. La distribution exacte reste à éprouver.

Les corrections de zoom, les niveaux de détail et la qualité graphique relèvent de l’affichage. Conserver les valeurs du monde avant ces corrections. Les durées ci-dessous décrivent l’animation à l’écran, indépendamment de la période physique du corps.

## Géantes gazeuses · Auréon

Revue du 15 décembre 2026. [Profil Coton et témoin historique](RENDU_ASTRAL.md#géantes-gazeuses-et-anneaux) · [Profils et limites](../src/firstLight/cloudSettings.ts) · [Panneau](../src/firstLight/CloudPanel.svelte).

| Paramètre | Plage du laboratoire | Coton retenu | Génération min / normale / max | Extrêmes et dépendances |
|---|---|---|---|---|
| Opacité maximale des bancs / du voile | 0 à 100 % chacun | 95 % / 50 % | — / — / — | Un voile opaque masque les bancs là où ils se recouvrent. |
| Couverture dense des bancs / du voile | 0 à 100 % chacun | 30 % / 20 % | — / — / — | La couverture varie indépendamment de l’opacité. |
| Base / sommet des bancs, en % du rayon visuel | 0 à 8 % sous contraintes | 0,3 / 1 % | — / — / — | Profil 2 poussé à 0,5 / 3 %. |
| Base / sommet du voile, même unité | 0 à 8 % sous contraintes | 1,5 / 2 % | — / — / — | Profil 2 poussé à 3,5 / 6 %. |
| Palette des bancs chauds / froids et du voile | Trois sélecteurs sRGB | `#F8D3AC` / `#4DACC4` / `#FFF2DE` | — | [Voile sombre](RENDU_ASTRAL.md#un-voile-sombre-sur-des-bancs-colorés) essayé avec des bancs colorés. |

Ordonner base et sommet des bancs, puis base et sommet du voile, avec au moins 0,1 point de rayon entre chaque niveau. Les codes sRGB sont arrondis. Le profil 2 sert à explorer les grands reliefs. Le lien avec une faible gravité et les fréquences restent ouverts.

## Mondes océaniques · Nérée

Revues des 14 et 15 décembre 2026. [Eau et mouvement du cyclone](RENDU_ASTRAL.md#nérée-en-mouvement) · [Commandes du laboratoire](../ocean.html).

| Paramètre | Plage du laboratoire | Référence retenue | Génération min / normale / max | Extrêmes et dépendances |
|---|---|---|---|---|
| Contraste des courants | 0 à 200 % | 15 % | — / — / — | Préserver le reflet sur les volutes. |
| Intensité du reflet | 0 à 200 % | 50 % | — / — / — | Dépend aussi de l’angle de vue. |
| Scintillement et finesse | 0 à 200 %, ×1, ×2 ou ×4 | 150 %, ×4 | — / — / — | La finesse doit préserver la forme globale du reflet. |
| Couverture dense | 15 à 40 % | 20 % | — / — / — | Laisser des trouées pour lire les courants. |
| Épaisseur maximale des nuages, en % du rayon visuel | 0,5 à 5 % | 2 % de près | 1 / — / 5 % proposés | La [correction à distance](RENDU_ASTRAL.md#dépenser-le-budget-graphique-là-où-le-détail-se-voit) de 2 à 5 % reste indépendante du tirage. |
| Dérive du ciel | 100 à 400 % | 240 % | — / — / — | Comparer la vitesse des nuages à celle du bord des bras. |
| Période des bras | 120 à 600 s | 360 s | — / — / — | Plusieurs petits cyclones rapides seraient un régime rare à étudier. |
| Accélération près de l’œil | ×1 à ×4 | ×4 | — / — / — | La période du mur de l’œil se déduit des bras, soit 360 ÷ 4 = 90 s. |

## Lunes glacées · Iska

Revue du 14 décembre 2026. [Comparaison des glaces](specs/2_IN_PROGRESS/feat-003-first-light.md#laboratoire-des-glaces--14-décembre-2026) · [Choix du laboratoire](../src/firstLight/lab/main.ts).

| Paramètre | Choix du laboratoire | Référence retenue | Génération usuelle | Extrêmes et dépendances |
|---|---|---|---|---|
| Structure de la croûte | A initiale, B polie, C fissurée, D mixte, E soulevée | E pour Iska | C proposée comme repère sobre, D pour les mélanges régionaux | Les grands soulèvements de E sont réservés aux lunes rares. Fréquence à déterminer parmi les lunes compatibles. |
| Surface moyenne des plaques de E par rapport à B | ×2, ×6, ×8, ×12 | ×2 | — | ×6 validé visuellement. ×12 envisagé sur de très petits corps. Conserver les longues fractures. |

Sur `first-light-v1:ice`, les 388 plaques de B donnent 194 plaques à ×2 et 65 à ×6 après arrondi. Le facteur agit sur la surface moyenne des plaques. Il ne mesure pas leur hauteur.

## Étoiles · intentions du 16 décembre 2026

**Direction artistique.** Le niveau B, stylisé et organique, est validé pour Héméra, l’étoile de FL-01. Le niveau C reste une hypothèse de découverte exceptionnelle. Aucune borne issue d’un rendu stellaire n’est encore validée dans cette matrice.

| Paramètre à éprouver | Normale envisagée | Manifestation exceptionnelle possible |
|---|---|---|
| Activité du limbe et de la couronne | Respiration locale lente et désynchronisée | Projections imposantes ou couronne très asymétrique |
| Granulation et tourbillons | Bouillonnement lisible, petites rotations discrètes, scintillement fin plus rapide | Activité concentrée dans certaines régions |
| Arches magnétiques | Quelques structures liées aux régions actives | Réseau de grandes arches au-dessus du limbe |
| Palette | Trois ou quatre teintes liées au type spectral | Accent local compatible avec le spectre. Garder l’éclairage physique des planètes indépendant. |

**[Première revue solaire](specs/2_IN_PROGRESS/feat-003-first-light.md#laboratoire-solaire--16-décembre-2026), 16 décembre 2026.** Sur le [laboratoire](../soleil.html) de `25ef46d`, Matthieu apprécie la convection, les spirales locales et les couches de la couronne. Les pourcentages décrivent des réglages visuels. Les valeurs d’ouverture et les préférences sur FL-01 laissent ouvertes les bornes et les normales de génération.

| Paramètre | Plage d’essai | Ouverture de `25ef46d` | Préférence sur FL-01 et dépendances |
|---|---|---|---|
| Finesse des granules | 55 à 185 % | 100 % | 120 %. Réduire le rayon maximal des tourbillons quand la finesse augmente. |
| Blancheur des cœurs | 0 à 100 % | 48 % | 90 %, jusqu’à 100 % apprécié. La forme des granules permet cette clarté. |
| Scintillement | 0 à 200 % | 100 % | 20 % à comparer à 0 %, qui donne des granules plus nets. |
| Intensité des taches | 0 à 100 % | 100 % | 100 % ou absence. Faire varier le nombre et la taille des taches. |
| Couronne | 0 à 200 % | 100 % | 100 %. Plage appréciée de 70 à 150 %. |
| Arches | 0 à 200 % | 100 % | 100 %. Brins courts plus épais, jaunes et lumineux, grandes boucles plus fines et rouges. |
| Fontaines | 0 à 200 % | 100 % | 50 %. Garder une hauteur maximale inférieure à celle des arches. |
| Vitesse du plasma | 10 à 300 % | 100 % | 50 %. |
| Rotation visuelle du corps | Arrêt ou un tour en 20 min | Active | À déterminer indépendamment du plasma. |

**Étude parallèle d’Opus sur Héméra, revue du 16 décembre 2026.** Le laboratoire de la branche locale `feat-003-star` à `c06651e` reste indépendant de FL-01 dans le dépôt principal. Les valeurs suivantes servent à reproduire l’essai. Aucune normale de génération n’en découle.

| Paramètre | Plage d’essai | Ouverture | Retour et piste à éprouver |
|---|---|---|---|
| Rotation équatoriale et durée de référence des granules | 5 à 60 min et 4 à 30 s | 20 min et 11 s | Des cellules changent brusquement. Préserver la continuité de la convection de FL-01. |
| Relief des granules | 0 à 150 % | 75 % | Comparer la lisibilité de la matière de loin et de près. |
| Exposition et halo | 40 à 200 % et 0 à 200 % | 100 % chacun | La couronne polaire en sablier prend trop de place. Isoler l’effet du front d’éjection. |
| Torsion de la grande protubérance | 1,6 à 2 tours à la génération | Selon la graine | Matthieu apprécie les fils entrelacés. Essayer une torsion plus souple sur les arches chaudes de FL-01. |
| Éjection et sursaut local | Départs à 45 et 150 s puis toutes les 600 s | Événements au repos | Le front qui se détache et se dissipe est apprécié. Les boucles du sursaut se perdent devant le disque. La cadence sert à la démonstration. |

**[Comparateur du 17 décembre 2026](specs/2_IN_PROGRESS/feat-003-first-light.md#comparateur-dhéméra--17-décembre-2026).** Le profil Héméra de `e00fe2f` reprend les préférences du tableau avec une blancheur de 90 %, un scintillement de 20 % et les taches à 100 %. Le témoin reste à l’ouverture. Le 17 décembre, Matthieu apprécie les réglages de surface et trouve les fils encore trop nets et persistants.

| Paramètre | Essai sur Héméra | Piste pour la génération |
|---|---|---|
| Scintillement | Raccourcis 0, 20 et 40 %, plage du laboratoire inchangée | Inclure 0 % parmi les valeurs normales. Matthieu propose des surfaces visuellement calmes à 0 % (par exemple O, B ou A), puis jusqu’à 20 à 40 % pour les plus actives. Hypothèse artistique à éprouver, lien avec la classe spectrale à instruire. |
| Taches | 0 à 10 sur le globe, 6 à l’ouverture. Rayon de 25 à 200 %, 100 % à l’ouverture | Faire varier nombre, taille et intensité séparément. Distribution à déterminer. |
| Tourbillons | À 120 % de finesse, rayon maximal ramené à 83 % du témoin | Taille liée à celle des granules, plafonnée au rayon du témoin pour les gros granules. |
| Filaments | Jusqu’à 4 brins par faisceau, torsion de base de 0,58 à 1,04 tour avec variation locale. Absorption activée sur le profil | Boucles basses plus épaisses et jaunes, hautes plus fines et rouges. Aucun seuil de rareté retenu. |
| Fontaines | 50 %. Hauteur limitée par la grande arche lorsqu’elle est visible et plafonnée au réglage de 100 % | Distinguer hauteur et luminosité. Normale à établir. |

**[Nappes du 18 décembre 2026](specs/2_IN_PROGRESS/feat-003-first-light.md#nappes-de-plasma--18-décembre-2026).** Surface de comparaison appréciée par Matthieu avec dix taches, intensité de 100 % et taille de 80 %. Autre piste, deux ou trois grandes taches. L’ouverture conserve le témoin. Matthieu apprécie les nappes, surtout lors des transitions, ainsi que les fontaines. Les périodes ci-dessous décrivent le premier essai de `20f59d2`.

| Paramètre | Essai | Dépendance ou limite |
|---|---|---|
| Arches et fontaines | Calme 0 et 0 %, Rasant 20 et 20 %, Nappes 100 et 50 % | L’écartement des pieds varie avec la racine carrée de l’échelle de hauteur. Au-delà de 100 % les fontaines gagnent seulement en luminosité. |
| Protubérances | 2 à 3 nappes par région, cycles de 32 à 54 s de plasma | Largeur croissante vers le sommet, déclin local et résorption. À 50 % de vitesse, doubler les durées à l’écran. |
| Gerbes | Cycles de 5 à 11 s de plasma | Front et traîne décalés, périodes propres à chaque région. |
| Activité exceptionnelle | Éjection de matière à étudier avec les événements aléatoires | Les cycles visuels du laboratoire ne fixent aucune fréquence physique ou ludique. |

**[Rythme des nappes du 18 décembre](specs/2_IN_PROGRESS/feat-003-first-light.md#rythme-des-nappes--18-décembre-2026).** Les périodes de `b21c135` remplacent celles de la première étude. Matthieu valide la référence artistique en mouvement avec les nappes et les fontaines. Les vitesses retenues pour FL-01 laissent ouvertes les distributions de génération.

| Paramètre | Laboratoire et référence artistique | Dépendances |
|---|---|---|
| Convection | 110 % au chargement du profil, **132 % validé** | Entraîne la couronne et la surface. Curseur de 0 à 300 %. |
| Arcs et jets | 15 % au chargement du profil, **8 % validé** | Indépendant de la rotation et de la convection. Curseur de 0 à 300 %. |
| Périodes locales | 6,4 à 10,8 s pour les nappes, 1,5 à 3,3 s pour les gerbes, en temps des projections | À 8 %, environ 80 à 135 s et 19 à 41 s à l’écran. Chaque région consacre 30 % à la montée, 30 % au maintien, 30 % à la disparition et 10 % au repos. |

**Hypothèse de fréquence.** Environ un système exploré sur 200 présenterait au moins une étoile de niveau C. Mesurer cette proportion sur les systèmes, y compris les systèmes multiples. Éviter d’appliquer 0,5 % séparément à chaque curseur. La graine doit permettre de retrouver la découverte quel que soit l’ordre des visites.
