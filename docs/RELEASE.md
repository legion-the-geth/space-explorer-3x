# Runbook de release — Space Explorer 3X

> Projet en pré-alpha. Aucune production n’est présupposée. Les démonstrations locales sont hors release. La publication suit SemVer et nécessite l’accord de Matthieu.

Ce document décrit la procédure canonique pour publier une nouvelle version sur une production existante. Le bootstrap d'un nouvel environnement, les opérations exceptionnelles et les procédures de restauration détaillées vivent dans des runbooks séparés lorsqu'ils sont nécessaires.

## Responsabilités et frontière Dev/Sys

| Rôle | Responsabilité |
| --- | --- |
| Matthieu | Autorise la release et réalise la recette fonctionnelle. |
| Théo Dev | Qualifie les impacts, valide le candidat, publie le code et le tag, prépare les livrables puis transmet un handoff exploitable. |
| Théo Sys | Depuis Iris, prépare l'infrastructure, installe ou bascule la version, supervise les services et exécute le rollback système si nécessaire. |

La release applicative ne déploie jamais implicitement la production. Elle se termine toujours par un ticket dédié à Théo Sys, puis par une recette et une clôture explicites.

## Principes

- `main` représente la dernière release stable ; aucun commit direct n'y est créé.
- `dev` est la branche d'intégration et la source de la prochaine release.
- Une release part d'un worktree propre et de références distantes à jour.
- `main` avance depuis `dev` avec `--ff-only` ; tout écart inattendu bloque la release.
- Le tag de release est annoté et immuable. Toute correction ultérieure passe par une nouvelle version.
- Aucun secret ni credential n'est publié dans GitHub, les logs ou les artefacts.
- Les prérequis bloquants pour Théo Sys sont signalés avant la publication quand leur absence empêcherait ou rendrait dangereuse la bascule.
- La création du ticket de déploiement sur `ithaque-iris` est obligatoire : sans lui, la release n'est pas transmise et la séquence reste incomplète.

## R0. Qualifier les impacts

Comparer `dev` avec le dernier tag et consigner :

- les fonctionnalités et correctifs livrés ;
- les changements de configuration ou de templates `.env*.example` ;
- les migrations ou évolutions de données ;
- les dépendances, runtimes, services ou tâches planifiées modifiés ;
- les impacts réseau, reverse proxy, DNS, TLS, CSP ou permissions ;
- les nouveaux artefacts et leur format ;
- l'ordre d'activation, les incompatibilités temporaires et la stratégie de rollback ;
- les tickets ou changements coordonnés requis dans d'autres dépôts.

```bash
git fetch --prune origin --tags
latest_tag=$(git tag --sort=-version:refname | head -n 1)

if [[ -n "${latest_tag}" ]]; then
  git diff --stat "${latest_tag}"..dev
else
  git log --stat --oneline --reverse dev
fi
```

Toute rupture coordonnée ou prérequis indispensable doit apparaître en tête du handoff sous un titre explicite `À LIRE AVANT RELEASE`.

Si Théo Sys doit préparer un changement bloquant avant la publication, ouvrir un ticket de coordination distinct sur `ithaque-iris` dès R0. Ce ticket préparatoire ne remplace jamais le ticket terminal de déploiement créé en R6 pour la version effectivement publiée.

## R1. Partir d'un état net

```bash
git switch dev
git pull --ff-only origin dev
git status --short --branch
git worktree list
git branch --no-merged dev
```

Attendu :

- `dev` synchronisée avec `origin/dev` ;
- aucun fichier modifié ;
- toutes les branches du périmètre mergées ;
- aucun worktree oublié susceptible de contenir un changement à publier.

## R2. Valider le candidat

Exécuter toutes les commandes canoniques documentées dans [CONVENTIONS.md](./CONVENTIONS.md) :

- synchronisation verrouillée des dépendances ;
- lint et contrôle du formatage ;
- tests ;
- typecheck, build ou validation des artefacts si applicables ;
- contrôles de migrations, schémas et configuration si applicables.

Tout échec arrête la release. Corriger sur une branche temporaire, revalider, merger dans `dev`, puis reprendre depuis R0.

## R3. Figer la version

Aligner la version de `package.json` et du lockfile. Utiliser un tag annoté de forme `vX.Y.Z`.

```bash
release_tag=vX.Y.Z
release_branch=tech-release-vX.Y.Z
```

Mettre à jour sur cette branche temporaire dédiée :

- les manifests ou fichiers portant la version ;
- `CHANGELOG.md` (`Unreleased` devient une section versionnée et datée, puis est recréée vide) ;
- les specs, ADR et documents concernés ;
- les notes de release et la description des éventuels artefacts.

Après validation, intégrer la branche dans `dev` selon le workflow du projet, rejouer les contrôles puis pousser `dev`.

## R4. Publier `main` et le tag

```bash
git switch main
git pull --ff-only origin main
git merge --ff-only dev
git status --porcelain
git tag -a "${release_tag}" -m "Space Explorer 3X ${release_tag}"
git push --atomic origin main "refs/tags/${release_tag}"
```

Vérifier l'invariant de publication :

```bash
git fetch --prune origin
git rev-parse HEAD "${release_tag}^{commit}" origin/main origin/dev
git describe --exact-match --tags HEAD
git ls-remote --exit-code --tags origin "refs/tags/${release_tag}"
```

Les quatre SHA doivent être identiques, le tag exact doit être affiché et le worktree doit être propre. Ne jamais utiliser `--force` pendant une release.

## R5. Publier les livrables

Si le projet produit une GitHub Release ou des artefacts :

1. construire depuis le commit tagué, jamais depuis `dev` ou une branche temporaire ;
2. générer et vérifier les checksums ;
3. préparer une release GitHub en brouillon ;
4. vérifier le tag cible, les notes et chaque asset ;
5. publier uniquement lorsque les prérequis d'activation sont prêts.

Depuis le tag, avec Node et npm aux versions consignées dans les notes, préparer le site statique :

```bash
npm ci
npm run build
test -s dist/index.html
tar -czf "space-explorer-3x-${release_tag}.tar.gz" -C dist .
sha256sum "space-explorer-3x-${release_tag}.tar.gz" > "space-explorer-3x-${release_tag}.tar.gz.sha256"
```

Joindre l’archive et sa somme à la release GitHub. Vérifier avec `npm run preview` que le chargement, le zoom, le déplacement, la sélection d’un astre et le retour fonctionnent sans erreur console. Vérifier chaque entrée publiée. Dès que la sauvegarde existe, tester la reprise de la version précédente et préserver une copie avant migration.

## R6. Créer le ticket de déploiement et passer le relais à Théo Sys

> **Étape obligatoire et terminale de la publication applicative.** Chaque version publiée reçoit un nouveau ticket dédié sur [`legion-the-geth/ithaque-iris`](https://github.com/legion-the-geth/ithaque-iris/issues). Ne jamais réutiliser le ticket d'une version précédente. Tant que ce ticket n'existe pas, la release n'a pas été transmise à Théo Sys.

Avant la première écriture GitHub de la session :

```bash
gh api user -q .login
```

Le résultat doit être `theo-dev-ithaque`. Le ticket est créé avec :

- labels `infra`, `coop:theo-dev` et une priorité adaptée (`priority:high` par défaut pour une release) ;
- titre `Déployer Space Explorer 3X <tag> — <résumé>` ;
- lien de release ou tag, commit exact et alignement de `main`/`dev` ;
- version actuellement en production et version cible ;
- prérequis bloquants placés en premier, ou mention explicite de leur absence ;
- impacts système : configuration, variables, dépendances, services, données, réseau et artefacts — écrire explicitement « aucun » pour les catégories inchangées ;
- ordre d'activation et critères de succès ;
- vérifications post-bascule avec résultats attendus ;
- procédure de rollback ou limite connue du rollback.

```bash
gh issue create --repo "legion-the-geth/ithaque-iris" \
  --title "Déployer Space Explorer 3X ${release_tag} — <résumé>" \
  --label infra --label coop:theo-dev --label priority:high \
  --body-file handoff.md
```

Le ticket s'adresse à un opérateur qui n'a pas suivi le développement. Ne jamais y inclure de valeur secrète ; transmettre les credentials éventuels par le canal privé prévu avec Théo Sys.

Terminer le ticket par la case suivante.

- [ ] ⚠️ À la fin de la recette, rappeler à Matthieu de revenir voir Théo Dev pour consigner les preuves, cocher la spec et fermer le ticket chapeau.

## R7. Recette et clôture

Après confirmation de la bascule par Théo Sys :

1. vérifier l'état des services et l'absence d'erreur nouvelle dans les journaux ;
2. exécuter les contrôles techniques propres au projet ;
3. faire réaliser à Matthieu la recette fonctionnelle des parcours critiques et des nouveautés ;
4. tester le rollback si la procédure ou le niveau de risque l'exige ;
5. consigner le résultat dans le ticket de handoff ;
6. fermer les tickets applicatifs livrés ;
7. revenir sur `dev`, mettre la documentation à jour et nettoyer les branches mergées.

Une release n'est terminée que lorsque le ticket de handoff contient le résultat de la recette ou la décision explicite de rollback.

## En cas d'interruption

- **Avant tout push** : corriger sur la branche temporaire et reprendre depuis R0.
- **Après le push de `dev`, avant `main`** : `dev` reste la source de vérité ; revérifier R1 et R2 avant de publier.
- **Après publication du tag** : ne jamais déplacer ni supprimer le tag ; publier une version corrective.
- **Après bascule partielle** : geler les mutations non indispensables, conserver les logs et coordonner la suite dans le ticket `ithaque-iris`.
