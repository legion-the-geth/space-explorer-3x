---
title: Séparer la simulation de ses représentations
status: accepted
date: 2026-12-13
linked-to: [feat-003]
---

# ADR-001 — Séparer la simulation de ses représentations

## Contexte

Le prototype organise ses vues autour de PixiJS. Sur la branche expérimentale, les routes dépendent du moment du scan et du contenu du store. La refonte doit préserver la même expédition entre deux chargements et permettre un changement de moteur graphique.

## Décision

Le domaine et la simulation utilisent TypeScript pur. Une commande reçoit l’état, l’action et les entrées explicites nécessaires à son calcul. Elle renvoie une décision, un état et les événements observables. L’application coordonne la sauvegarde et les vues.

| Couche | Exemple de responsabilité |
|---|---|
| Simulation | Valider le saut, déduire le carburant, résoudre un incident et calculer les dégâts |
| Connaissances | Distinguer une planète existante d’une planète déjà détectée |
| Rendu candidat Three.js | Dessiner la planète et animer la traversée |
| Interface candidate Svelte | Présenter coût, risque connu, choix et journal |

Le monde dépend de la graine, de la version des générateurs et d’identifiants stables. La suite des événements a son propre état pseudo-aléatoire sauvegardé. Une animation, un changement de caméra ou une lecture du journal ne font avancer aucune de ces séquences.

## Options considérées

### Règles dans le store d’interface

Le prototype se développe vite, mais l’ordre de montage des vues et les actions métier deviennent difficiles à tester séparément.

### Domaine sans dépendance de rendu

Les calculs sont rejouables sous Node. Les vues exigent des adaptateurs explicites entre données physiques et représentation.

## Conséquences

### Positives

Une même séquence de commandes peut être rejouée sous test et en navigateur. La fréquence d’affichage ne change pas le résultat.

### Négatives

Les unités, conversions, projections visibles et limites de sérialisation doivent être définies à chaque frontière.

### Impacts

Cette décision concerne la refonte. Le code PixiJS existant reste inchangé. Le choix définitif du rendu dépend de [First Light](../specs/2_IN_PROGRESS/feat-003-first-light.md). Le format futur de sauvegarde associera graine, versions, état des événements et changements de la partie.

## Notes

Voir la [vision du jeu](../PROJECT.md) et le [prototype actuel](../ARCHITECTURE.md).
