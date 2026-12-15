# Conventions — Space Explorer 3X

> Ce fichier documente les conventions propres à ce projet.
> Les règles de style générales (indentation, quotes, etc.) sont gérées par ESLint + Prettier — voir `eslint.config.js` et `.prettierrc.json`.

---

## Développement

Les [études 3D](ETUDES_3D.md) décrivent la comparaison des matières à conditions constantes, le relais avec Claude Code et la vérification du GPU utilisé pour les captures.

La base de travail est `dev`. Une branche dédiée par chantier, `main` réservé aux releases. Les [issues](https://github.com/legion-the-geth/space-explorer-3x/issues) portent les priorités. Le numéro des specs est global aux quatre dossiers, avec 001 et 002 réservés aux essais de janvier.

Le projet conserve npm et `package-lock.json`. Depuis la racine :

| Commande | Usage |
|---|---|
| `npm ci` | Installation locale verrouillée |
| `npm run dev` | Serveur Vite |
| `npm run lint` | ESLint 9, configuration plate et règles TypeScript strictes |
| `npm exec --offline -- prettier --check src` | Vérification du formatage après installation |
| `npm run format` | Réécriture volontaire des sources |
| `npm test -- --run` | Vitest en un passage sous Node, génération du prototype et simulation de First Light |
| `npm run check` | Diagnostic TypeScript et Svelte avec `svelte-check` |
| `npm run build` | Contrôle des types puis build Vite des deux entrées vers `dist/` |
| `npm run preview` | Recette du build local |

Les contrôles du prototype passent depuis la correction de [#14](https://github.com/legion-the-geth/space-explorer-3x/issues/14). Pour la refonte, tester le domaine sous Node et les parcours du rendu dans le navigateur. Les paramètres du monde, des incidents et des effets visuels ont des flux aléatoires séparés, voir [ADR-001](adr/001-simulation-independante.md).

## Nommage des fichiers

| Type | Convention | Exemple |
|---|---|---|
| Classe / Composant | PascalCase | `ViewManager.ts`, `StarGenerator.ts` |
| Fichier de constantes | camelCase | `constants.ts` |
| Types / Interfaces pures | PascalCase | `StarSystem.ts` |

## TypeScript

- **Strict mode** activé — pas de `any` implicite
- Préférer `interface` pour les formes de données publiques, `type` pour les unions et aliases
- Les `enum` sont acceptés pour les modes/états finis (ex: `ViewMode`, états de découverte)

## Conventions de jeu

### Identifiants de systèmes stellaires

- **ID interne** : `sys_x_y` (ex: `sys_1200_-340`) — clé unique, jamais affiché au joueur
- **Nom affiché** : `SEC-[SectorId]-[StarType][LocalId]` (ex: `SEC-A7-M142`)
  - `SectorId` : base-26 en X + numéro en Y (ex: `A7`, `AA12`)
  - `StarType` : lettre de la classe spectrale (`O`, `B`, `A`, `F`, `G`, `K`, `M`)
  - `LocalId` : entier 000–999 dérivé de la position locale dans le secteur

### Seeds

- Pour [First Light](../src/simulation/firstLight.ts), chaque graine de surface prend la forme `first-light-v1:<id>`. Le masque des affleurements possède le suffixe `:outcrops`. Dériver ces clés ne consomme aucun tirage.
- La seed de l'univers est une string arbitraire passée à `UniverseGenerator`
- La seed d'un système est dérivée : `${universeSeed}_${x}_${y}`
- Toujours utiliser `SeededRandom` (jamais `Math.random()`) pour la génération procédurale, afin de garantir le déterminisme

### États de découverte (prototype historique — FEAT-001)

```
UNKNOWN → VISIBLE → REACHABLE → VISITED → SCANNED
```

---

*Dernière mise à jour : 2026-12-13*
