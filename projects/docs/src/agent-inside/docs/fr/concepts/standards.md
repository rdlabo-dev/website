---
title: "Normes"
sourceRevision: d8df449d9982066a3fb39092e321b271922f60fdc91efdfe17a0df517570ee3a
---

Agent Inside repose sur des normes que votre application prend peut-être déjà en charge. Vous pouvez conserver la validation des entrées, les routes HTTP et le fournisseur d’identité.

## Standard Schema et JSON Schema

Un validateur vérifie les valeurs. Les modèles et les clients MCP ont aussi besoin de savoir quelles valeurs envoyer. En TypeScript, un seul schéma peut remplir ces deux rôles.

Un validateur compatible avec [Standard Schema V1](https://standardschema.dev/) permet de réutiliser dans un outil la validation des entrées de l’application. S’il prend aussi en charge Standard JSON Schema V1, le SDK peut générer une description pour les modèles et clients MCP à partir de la même définition. Voir [Choisir un schéma](../reference/typescript-tools.md#schemas).

## Annotations de type Python

Le SDK déduit les entrées et sorties des [annotations de fonction](../reference/python-tools.md#schemas). Décrivez le rôle de la fonction au modèle avec la docstring et définissez les champs exposés avec un [TypedDict](../../test/tools.py).

## Normes du Web

En TypeScript, `agent.handle(request)` accepte une requête Fetch `Request` et renvoie une `Response`. En Python, vous pouvez monter l’agent sur une route HTTP ASGI. Les deux utilisent le [même protocole de chat](../examples/http.md).

## MCP et autorisation

La [spécification des outils MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) permet aux clients de découvrir et d’appeler les opérations exposées. Le client contrôle l’ordre des appels.

Utilisez votre [émetteur de jetons existant](../README.md#mcp) pour l’[autorisation MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) sur les ressources protégées. L’application détermine les enregistrements accessibles à l’appelant. Un jeton seul ne peut autoriser une modification précise.

Le SDK officiel gère [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) et la négociation du protocole. L’application peut exposer ses outils aux clients MCP sans implémenter le transport.

## Connexion aux modèles

Les points de terminaison compatibles avec la [spécification des fournisseurs AI SDK](https://ai-sdk.dev/providers/community-providers/custom-providers) ou [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) permettent de changer de modèle en conservant les définitions d’outils et la logique du service de réservation.
