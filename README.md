# 🌌 Space Explorer 3X

Un jeu d'exploration spatiale contemplative et sans combat, axé sur la découverte scientifique et la construction d'un réseau de connexions interstellaires.

> **Inspiré par** : No Man's Sky (exploration) + Stellaris (gestion) − Combat = Space Explorer 3X

## ✨ Concept

Une anomalie gravitationnelle vous a transporté dans un système inconnu. Vos observations ne correspondent à aucune région connue de la Voie lactée. Avez-vous changé de galaxie ?

À bord d’un vaisseau scientifique, vous cartographiez les étoiles, cherchez de quoi vous ravitailler et choisissez les risques à prendre pour mieux comprendre ces mondes.

## État du projet

Le prototype de `dev` permet de parcourir la carte et d’observer une étoile. Les [essais de janvier](https://github.com/legion-the-geth/space-explorer-3x/tree/9b1a4409109489e71742c8c0f1eb731b739f7c12) contiennent aussi le scan, les sauts et les orbites. Le [système de référence](src/simulation/firstLight.ts) de [First Light](docs/specs/2_IN_PROGRESS/feat-003-first-light.md) se teste sous Node avec `npm test -- --run`. Le premier essai visuel portera sur la géante annelée et sa lune glacée, à partir des [références retenues](docs/PROJECT.md#direction-artistique).

## 🚀 Démarrage rapide

Avec Node.js et npm, depuis la racine du dépôt sur `dev` :

```bash
npm ci
npm run dev
```

Ouvrir http://localhost:5173. Utiliser la molette pour zoomer, le bouton milieu ou Espace + glisser pour se déplacer, le clic gauche pour examiner une étoile et Échap pour revenir.

Les [conventions](docs/CONVENTIONS.md) détaillent le build, le formatage et les limites des contrôles actuels.

## 🛠️ Prototype actuel

| Domaine | Outil |
|---|---|
| Langage | TypeScript (strict mode) |
| Bundler | Vite 6 |
| Rendering | PixiJS 8 |
| État | Zustand 5 disponible, sans store actif sur `dev` |
| Persistance | `idb` installé, sauvegarde et transfert JSON prévus |
| Génération | `seedrandom` (RNG déterministe) |
| Tests | Vitest sous Node pour la simulation de First Light |
| Lint/Format | ESLint + Prettier |

## 📚 S’orienter

- [Vision du jeu](docs/PROJECT.md) et [jalons de la refonte](docs/ROADMAP.md)
- [Index documentaire](DOC_INDEX.md) et [historique](CHANGELOG.md)
- [GitHub Issues](https://github.com/legion-the-geth/space-explorer-3x/issues) pour le suivi des travaux
- [Instructions de contribution](AGENTS.md)

Projet solo en pré-alpha (0.0.0). Licence à définir.
