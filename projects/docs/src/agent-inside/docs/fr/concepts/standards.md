---
title: "Normes"
sourceRevision: e116e2d3be07c31ca5ad2bb8cfce3c62403d284aa94cfd0eee9d7e82aed019c5
---

Agent Inside utilise les contrats que votre application implémente déjà. Vous pouvez conserver vos validations, vos routes HTTP et votre fournisseur d’identité.

## Standard Schema et JSON Schema

Un validateur contrôle une valeur. Un modèle ou un client MCP a aussi besoin d’une description des valeurs qu’il peut envoyer. En TypeScript, un schéma peut assurer les deux fonctions.

Les lectures directes utilisent [Standard Schema V1](https://standardschema.dev/). Les modèles, les réponses structurées et MCP exigent aussi Standard JSON Schema V1. Voir les [options de schéma](../typescript/README.md#schemas). L’[exemple ArkType](../../test/standard.mjs) teste HTTP sans installer Zod.

## Annotations de type Python

Le SDK déduit les entrées et sorties des [annotations de la fonction](../python/README.md#schemas). La docstring décrit au modèle ce que fait la fonction. Pour un enregistrement, utilisez un [TypedDict](../../test/tools.py) pour décrire ses champs publics.

## Standards du Web

En TypeScript, un agent accepte un objet `Request` de Fetch et renvoie un objet `Response` via `agent.handle(request)`. En Python, il s’intègre à une route HTTP ASGI. Les deux utilisent le [même protocole de chat](../guides/http.md).

## MCP et autorisation

Le [protocole des outils MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) permet au client de découvrir et d’appeler les opérations exposées. Le client exécute sa propre boucle.

Pour une ressource protégée, l’[autorisation MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) peut utiliser votre [émetteur existant](../guides/authorization.md). L’application décide à quels enregistrements l’appelant peut accéder. Un jeton seul ne peut pas confirmer une modification précise.
