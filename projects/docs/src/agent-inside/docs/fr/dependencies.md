---
title: "Compatibilité des dépendances"
sourceRevision: b18e1e46aeb5325de38ff858ab7d1e6453f8066f2e63d5c8413ea72a57c59cae
---

Les manifestes des paquets définissent les versions prises en charge. Le SDK TypeScript fixe les versions de l’interface fournisseur d’AI SDK et du serveur MCP. La dépendance facultative OpenAI déclarée dans ses peer dependencies accepte `^4.0.141`. En Python, les versions de Pydantic et du SDK MCP facultatif sont fixes.

Après `npm run setup`, exécutez `npm run test:packages` pour tester les versions utilisées en intégration continue. Lancez `npm run test:packages -- --updates` pour répéter la suite de tests des paquets installés avec les mises à jour candidates de la même version majeure. Cette seconde commande impose des versions à npm et à uv dans un projet temporaire qui utilise les paquets, puis affiche les versions résolues. Les deux exécutions nécessitent un accès aux registres pour l’installation. Les tests utilisent des réponses de modèle simulées hors ligne.

## Environnements d’exécution couverts

Utilisez Node.js 24 pour vérifier le paquet TypeScript installé. L’exemple NestJS fonctionne aussi sous Node.js 26 avec PostgreSQL. Cet exemple teste une intégration sur cet environnement. Il ne définit pas de version minimale de Node.js et ne garantit pas la prise en charge de tous les navigateurs ou environnements d’exécution en périphérie.

Les paquets Python au format wheel publiés avec l’ABI stable nécessitent CPython 3.12 ou une version ultérieure. Le [workflow de création des wheels](../.github/workflows/wheels.yml) les compile sous 3.12, effectue des contrôles sous 3.15 et vérifie l’installation des paquets publiés sous 3.14. Les wheels ciblent Linux avec glibc 2.17 ou version ultérieure (x86-64 et arm64), macOS 11 ou version ultérieure (arm64) et Windows (x64). Ces cibles concernent les paquets. L’intégration continue utilise des images hôtes précises et ne teste pas toutes les versions des systèmes d’exploitation ou de l’interpréteur.

## Vérification locale du 26 décembre 2026

L’ensemble des versions candidates a réussi la suite de tests des paquets installés sous macOS arm64 avec Node 24.17.0 et Python 3.12.16. Les tests comprenaient la vérification des types, 27 scénarios communs et 50 scénarios d’API par langage, ainsi que des contrôles de MCP et de la récupération de fils d’un langage à l’autre.

| Dépendance | Version de référence | Version candidate |
| --- | --- | --- |
| AI SDK | 7.1.15 | 7.1.20 |
| Fournisseur AI SDK | 4.0.43 | 4.0.43 |
| Adaptateur OpenAI | 4.0.141 | 4.0.144 |
| Adaptateur Google | 4.0.146 | 4.0.149 |
| Adaptateur Anthropic | 4.0.125 | 4.0.128 |
| Client et serveur MCP TypeScript | 2.5.0 | 2.6.0 |
| MCP Python | 2.4.0 | 2.4.1 |
| Pydantic | 2.14.4 | 2.14.4 |

Ce contrôle porte sur une seule combinaison de versions résolues. Sa réussite ne change pas les prérequis publiés. Examinez chaque changement de dépendance avant de modifier une version fixe.
