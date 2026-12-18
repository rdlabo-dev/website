---
title: "Partager les opérations de lecture entre le chat et MCP"
sourceRevision: 2b10b85ef7bc72baa4615cc9054f2adec9e655196ee9325ca6db0ec8c2735722
---

Un assistant externe peut vérifier la disponibilité avec le même outil que le chat intégré. L’assistant fournit le modèle. Utilisez le [paquet MCP](../../sdk/typescript/mcp/README.md) pour proposer le transport Streamable HTTP.

## Partager une règle d’autorisation

Gardez le [premiers outils de conversation](README.md) dans sa portée. Ajoutez le paquet MCP dans la même version que Core.

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  const user = c.get('principal');
  return mcp.handle(c.req.raw, {
    context: {},
    allowedTools: user.canViewTables ? ['tables'] : [],
  });
});
```

Votre intergiciel fournit l'utilisateur authentifié. Associez la recherche à [l’établissement de l’appelant](../../sdk/typescript/mcp/README.md#supply-a-service-per-request).

Pour un [catalogue partagé](tools.md#share-a-catalog-across-requests), déclarer `tables.read` avec `definePermissions`. Utilisez votre session existante et la recherche d'autorisation dans Core-S `AgentAuth` pour le chat. Dans le middleware MCP, passez le même résultat de recherche à `mcp.handle(request, { context, permissions })` au lieu de lister les noms d'outils. Gardez les contrôles de propriété dans le service. Le [Paquet santé](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp) en option peut gérer des tokens personnels ou OAuth.

## Vérifier ce que l’appelant peut voir

Une autorisation vide cache les outils de la découverte et bloque les appels directs. Retourne uniquement les champs publics. Pour une soumission, accorde [prévisualiser l'accès](tools.md#ask-what-would-change) séparément de l'exécution. Pour une écriture protégée sur MCP, la [l'hôte doit recueillir et consommer l'approbation](../../sdk/typescript/mcp/README.md#host-approval).
