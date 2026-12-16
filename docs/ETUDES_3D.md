# Études 3D de First Light

Pour une nouvelle matière, commencer par la [direction artistique](PROJECT.md#direction-artistique), le [rendu des astres](RENDU_ASTRAL.md), la [séparation entre simulation et rendu](adr/001-simulation-independante.md) et le [skill Three.js du projet](../.claude/skills/threejs/SKILL.md). La [spec First Light](specs/2_IN_PROGRESS/feat-003-first-light.md#phase-2--observer-et-revenir) porte les résultats, y compris les limites des essais.

## Relais entre Codex et Claude Code

Le 15 décembre 2026, Matthieu a essayé ce relais avec Opus 5.5 en effort de raisonnement `xhigh`. Le sujet se prêtait à une seconde lecture indépendante. Comment obtenir sur Auréon les crêtes de Nérée en préservant les bandes, les deux vents et la silhouette d’Iska à travers les anneaux ?

1. **Cadrer ensemble.** Matthieu exprime l’effet recherché. Codex prépare avec `$followup-session` un point de départ reproductible avec le commit témoin, les sources à lire, les vues à retrouver et les contraintes de comparaison. Laisser ouverte la technique de rendu.
2. **Demander une analyse seule.** Matthieu lance `followup claude`. Claude Code confronte les images au code, propose plusieurs techniques et précise ce que chaque essai permettrait de départager. Matthieu rapporte cette analyse dans la session Codex d’origine avec `codex resume`.
3. **Revoir les risques avant de coder.** Choisir ensemble les critères observables et les cas qui pourraient invalider la proposition. Matthieu donne le feu vert à Claude Code. Les deux sessions interviennent à tour de rôle dans le même dépôt.
4. **Livrer une comparaison réversible.** Claude Code conserve un témoin accessible, vérifie les moteurs de rendu et remet ses commits locaux, ses observations et les limites connues. Les planches et les échanges de travail restent locaux.
5. **Faire une revue indépendante.** Dans la session source, relire le diff depuis le témoin, reproduire les comparaisons et chercher un contre-exemple. Matthieu juge l’image en mouvement sur son poste et affine les réglages. Consigner séparément la référence artistique, les valeurs à l’ouverture et les contrôles restant à faire.

**Ce que le relais a apporté sur Auréon.** Depuis `52b0af5`, trois voies ont été examinées. La parallaxe seule laissait le bord du disque vide. Une couronne ajoutée au limbe risquait un raccord visible. L’enveloppe à deux étages permettait de traiter à la fois la silhouette et le crépuscule. La revue a porté sur le centre d’éclairage de chaque couche, la hauteur des cœurs saturés, l’ordre des anneaux et le cycle des vents.

Après le premier essai (`8c6401e`), réduire le voile à une pellicule transparente a révélé que le parcours pouvait épuiser ses 160 pas avant d’atteindre les bancs. La [spec](specs/2_IN_PROGRESS/feat-003-first-light.md#relief-dauréon--15-décembre-2026) donne le cas reproductible corrigé dans `97faca5`. Les altitudes choisies par Matthieu ont ensuite donné le comparateur Coton (`f190fb2`).

## Consigner un résultat concluant

À la fin de chaque revue concluante, reporter les paramètres utiles dans la [matrice de génération des astres](MATRICE_ASTRES.md). Dater et lier l’essai, préciser les unités et séparer les bornes du laboratoire, le profil retenu et les valeurs min / normale / max envisagées pour la génération. Décrire ce qui rend le phénomène exceptionnel, les paramètres liés et la population sur laquelle évaluer sa fréquence. Laisser les inconnues explicites. Une étude en relais rejoint la matrice lors de la revue commune.

## Comparer à conditions constantes

- Conserver la graine, le temps, l’exposition, le point de vue, le diamètre du globe en pixels CSS, la taille du tampon et le DPR. Changer une seule variable. Pour une silhouette, examiner aussi le terminateur et une occultation.
- Comparer la référence et le témoin en pause à plusieurs diamètres, puis revenir au premier. Rejouer le mouvement sur un cycle complet quand il existe. Sur Auréon, regarder notamment le milieu du cycle de 8 s, où les deux phases de vent se mélangent.
- Au bouton du milieu, zoomer et dézoomer sans interruption. Une bonne correction reste imperceptible pendant le trajet et se remarque quand on revient au témoin fixe. Juger aussi l’astre à côté de ses voisins.
- Pendant la recherche artistique, préserver une version de référence ambitieuse. Une capture à froid inclut l’initialisation et la compilation. Mesurer séparément le coût d’un dessin synchronisé et les intervalles en animation. Garder les pauses longues dans le compte rendu.

## Ranger les images locales

Dans l’atelier de développement, regrouper les concepts et leurs prompts sous `concepts.local/<sujet>/`, les captures sous `captures.local/<astre>/<essai>/` et les diagnostics du navigateur sous `browser.local/diagnostics/`. Pour une comparaison entre ateliers, garder les témoins séparés et identifier le commit de référence. Laisser les comparateurs HTML à leurs adresses historiques et vérifier leurs liens après un déplacement. Donner des liens relatifs au dépôt avec l’extension du fichier pour la consultation dans Zed.

## Capturer hors écran sur Intel UHD 630

Sur le poste de développement équipé du lanceur local, vérifier que Vite répond sur `127.0.0.1:5173`. Au besoin, lancer `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Les laboratoires sont servis en développement. Vérifier la présence de `/dev/dri/renderD128` et les droits en lecture et écriture depuis la session qui exécutera Chromium.

```bash
id
ls -l /dev/dri/renderD128
bash browser.local/uhd630
bash browser.local/uhd630 '/first-light.html?clouds&still&webgl&profil=coton&relief=adaptatif&vue=recul' aureon-webgl
bash browser.local/uhd630 '/ocean.html?still&dawn' neree
bash browser.local/uhd630 '/glaces.html' glaces
```

Sans argument, le lanceur ouvre Auréon en pause, profil Coton adaptatif en vue reculée. Les PNG vont dans `captures.local/uhd630/uhd630-<nom>.png`. Les répertoires `browser.local/` et `captures.local/` sont hors Git. Ces commandes supposent le matériel et l’outillage local, absents d’un clone neuf. Si le compte appartient déjà à `render` mais que la session précède l’ajout au groupe, ouvrir une nouvelle session ou utiliser `sg render -c 'bash browser.local/uhd630'`.

**Configuration vérifiée le 15 décembre 2026.** Playwright et Chromium 160.0.8195.19 en mode headless, i915 et Mesa 25.0.7. Le lanceur sélectionne le pilote avec `VK_DRIVER_FILES=/usr/share/vulkan/icd.d/intel_icd.json`. Il écarte l’argument par défaut `--enable-unsafe-swiftshader` et transmet à Chromium les options suivantes.

```text
--enable-gpu --use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface --use-vulkan=native
```

Vérifier les deux niveaux avant d’attribuer une capture au GPU.

1. Via CDP, `SystemInfo.getInfo` doit identifier ANGLE, Vulkan et Intel UHD Graphics 630. Rejeter SwiftShader, llvmpipe ou lavapipe.
2. Sur le canevas de la scène, lire le moteur actif. En WebGPU, l’adaptateur qui fournit le périphérique à Three.js indique `intel`, `gen-9` et `isFallbackAdapter=false`. En WebGL 2, lire `UNMASKED_RENDERER_WEBGL` via `WEBGL_debug_renderer_info`. Le paramètre `webgl` force ce second chemin.

Exécuter les essais successivement et relever toute erreur de console ou du périphérique. Les [mesures sur Intel](specs/2_IN_PROGRESS/feat-003-first-light.md#captures-sur-intel-uhd-630--15-décembre-2026) servent à préparer les comparaisons. La recette de phase 3 se fait sur le matériel cible.
