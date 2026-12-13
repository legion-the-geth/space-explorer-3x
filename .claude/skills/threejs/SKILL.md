---
name: threejs
description: Concevoir, migrer et diagnostiquer une scène Three.js de Space Explorer 3X, ses shaders, ses interactions et ses ressources GPU. Vérifier la révision, le rendu TSL et le repli WebGL2. Hors simulation pure et maintenance PixiJS.
---

# Three.js — Scènes scientifiques interactives

## Identifier la révision avant de coder

- Depuis la racine, comparer le manifeste, la résolution de `package-lock.json` et `npm ls three @types/three --all`. Lorsque Three.js est présent, `node --input-type=module -e "import { REVISION } from 'three'; console.log(REVISION)"` confirme la révision résolue.
- Si le projet ne dépend pas encore de Three.js, distinguer choix de version et installation. Vérifier `npm view three version`, les [releases](https://github.com/mrdoob/three.js/releases) et le [guide de migration](https://github.com/mrdoob/three.js/wiki/Migration-Guide) avant le premier ajout autorisé. Une vérification documentaire ne modifie pas le manifeste.
- Pour chaque révision franchie, relever les ruptures qui touchent effectivement les imports, shaders, couleurs et passes du projet. Vérifier les exemples au tag correspondant, par exemple [r187](https://github.com/mrdoob/three.js/tree/r187/examples). La branche de développement et la documentation courante peuvent anticiper une révision. Garder le cœur et les modules `three/addons/` sur la même installation.

## Filière de First Light

- Pour la [spec 003](../../../docs/specs/2_IN_PROGRESS/feat-003-first-light.md), importer le moteur et les matériaux nodaux depuis `three/webgpu`, les fonctions TSL depuis `three/tsl`. Attendre l’initialisation du moteur avant les opérations GPU. Utiliser une chaîne de post-traitement nodale compatible avec la révision retenue.
- Tester la sélection automatique puis `forceWebGL: true` sur le même `WebGPURenderer`. Relever le backend après initialisation. La disponibilité de `navigator.gpu` ne prouve pas que le moteur l’utilise. Signaler le repli, les erreurs et les combinaisons non testées. Conserver un chemin commun aux deux backends pour tous les effets essentiels.
- Le repli WebGL2 conserve les matériaux nodaux. `ShaderMaterial`, `onBeforeCompile` et les passes d’EffectComposer nécessitent un portage spécifique. Voir le [guide des moteurs](https://threejs.org/manual/pages/webgpurenderer).
- Pour les indices de matière, échantillonner le masque en coordonnées locales du corps. Moduler la réflectance et la rugosité avant éclairage. Comparer les variantes A/B/C de la spec à exposition et temps figés. Les gisements cachés ne sont jamais des entrées du shader.

## Régression ciblée r186 → r187

Le [guide officiel](https://github.com/mrdoob/three.js/wiki/Migration-Guide#186--187) et les [notes r187](https://github.com/mrdoob/three.js/releases/tag/r187) motivent ces essais lorsque les API concernées sont présentes.

| Zone | Contrôle |
|---|---|
| Réflexions et PMREM | Rechercher `CubeUVReflectionMapping`, retiré en r187. Revalider les reflets des océans à caméra, exposition et environnement fixes après le passage aux cibles cubiques. |
| Rendu hors écran | Avec une cible liée, `WebGLRenderer.setViewport` et `setScissor` n’appliquent plus le ratio de pixels. Comparer les contours à DPR 1 et 2, en distinguant pixels CSS, tampon principal et dimensions de la cible. |
| TSL | Revoir la promotion implicite des types et les accès aux buffers de structures. Tester la compilation dans le navigateur, y compris les variantes rarement affichées. |

## Intégration et diagnostic

1. Conserver les unités et identifiants physiques dans le domaine. Convertir vers un repère de rendu local près de l’origine. Distinguer distance physique et distance schématique. Pour le picking, normaliser les coordonnées à partir du rectangle CSS du canvas.
2. Dimensionner le tampon selon le budget GPU, recalculer la projection au redimensionnement et mesurer les dimensions réellement rendues. Comparer une capture par vue avec graine, phase et caméra fixes. Distinguer textures couleur et données linéaires.
3. En Svelte, créer le rendu après montage. Au démontage, arrêter la boucle et les écouteurs, puis libérer les ressources possédées. Retirer un objet de la scène laisse ses géométries, matériaux et textures alloués. Protéger les ressources encore partagées. Voir le [guide de libération](https://threejs.org/manual/pages/how-to-dispose-of-objects.html).
4. Vérifier le build, les diagnostics de compilation WGSL ou GLSL, le retour au cadrage précédent et plusieurs allers-retours après chauffe. Contrôler les compteurs de géométries, textures et appels de dessin exposés par la révision installée du moteur. Consigner les conditions et les limites des mesures. Un navigateur avec rendu logiciel ne suffit pas à valider les performances d’un GPU cible.
