# 🌌 Space Explorer 3X

Un jeu d'exploration spatiale contemplative et sans combat, axé sur la découverte scientifique et la construction d'un réseau de connexions interstellaires.

> **Inspiré par** : No Man's Sky (exploration) + Stellaris (gestion) − Combat = Space Explorer 3X

## ✨ Concept

Explorez l'univers, cataloguez ses merveilles, et construisez un réseau de lignes de saut entre les systèmes stellaires. Pas de combat, pas de stress, juste la contemplation et la découverte.

## 🚀 Démarrage rapide

### Prérequis

- **Node.js** 18+
- **npm** (ou pnpm)

### Installation

```bash
git clone <repo>
cd space-explorer-3x
npm install
```

### Lancer le jeu en développement

```bash
npm run dev
```

Ouvre [http://localhost:5173](http://localhost:5173) dans ton navigateur.

## 🛠️ Commandes disponibles

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de développement (HMR) sur port 5173 |
| `npm run build` | Build de production (`tsc` + `vite build`) |
| `npm run preview` | Prévisualise le build de production |
| `npm test` | Lance la suite de tests (Vitest) |
| `npm run lint` | ESLint sur tous les fichiers TypeScript |
| `npm run format` | Prettier sur `src/**/*.{ts,tsx,json,css}` |

## 🛠️ Stack technique

| Domaine | Outil |
|---|---|
| Langage | TypeScript (strict mode) |
| Bundler | Vite 6 |
| Rendering | PixiJS 8 (WebGL/Canvas 2D) |
| State | Zustand 5 |
| Storage | IndexedDB via `idb` + Export/Import JSON |
| Génération | `seedrandom` (RNG déterministe) |
| Tests | Vitest |
| Lint/Format | ESLint + Prettier |

## 📁 Structure du projet

```
space-explorer-3x/
├── src/
│   ├── core/                  # Moteur : caméra, input, gestion des vues
│   ├── game/
│   │   ├── generation/        # Génération procédurale (seed-based)
│   │   └── StarSystem.ts      # Modèle de système stellaire
│   ├── ui/                    # Composants de rendu (grille, HUD, panels)
│   └── main.ts                # Point d'entrée
├── docs/
│   ├── specs/
│   │   ├── SPEC.md            # Spécifications du jeu (vision, mécaniques)
│   │   └── FEAT_001.md        # Spec de la feature système de découverte
│   ├── ARCHITECTURE.md        # Architecture technique détaillée
│   └── CONVENTIONS.md         # Conventions de code du projet
├── AGENTS.md                  # Inventaire de la documentation (pour les IA)
├── CLAUDE.md                  # Instructions & décisions pour Claude Code
├── TODO.md                    # Backlog de tâches priorisé
├── CHANGELOG.md               # Historique des versions
└── README.md                  # Ce fichier
```

## 📚 Documentation

| Fichier | Contenu |
|---|---|
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | Architecture technique, modules, patterns |
| [docs/CONVENTIONS.md](./docs/CONVENTIONS.md) | Conventions de code du projet |
| [docs/specs/SPEC.md](./docs/specs/SPEC.md) | Vision, mécaniques, features prévues |
| [docs/specs/FEAT_001.md](./docs/specs/FEAT_001.md) | Spec détaillée : système de découverte |
| [TODO.md](./TODO.md) | Backlog FDD priorisé |
| [CHANGELOG.md](./CHANGELOG.md) | Historique des changements |
| [CLAUDE.md](./CLAUDE.md) | Décisions d'architecture, méthodologie |

## 🤝 Contribution

Projet solo développé en pair programming avec IA (Claude).

## 📝 License

TBD

---

**Status** : 🟡 En développement (pre-alpha)
**Version** : 0.0.0
**Dernière mise à jour** : 2026-04-18
