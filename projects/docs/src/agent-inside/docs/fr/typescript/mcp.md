---
title: "Partager les opérations de lecture entre le chat et MCP"
sourceRevision: d17ac86ca279df19277c6a9fbe8b11b769548d1f6ef84a1adb90bded8630d802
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
  return mcp.handle(c.req.raw, { context: c.get('principal') });
});
```

La première recherche utilise `enabled: true` pour un seul établissement public. Pour les tables privées, définissez `enabled: (user: VenueUser) => user.canViewTables` sur l’outil partagé et transmettez l’utilisateur authentifié au chat et à MCP. Liez la recherche à l’[établissement de l’appelant](../../sdk/typescript/mcp/README.md#supply-a-service-per-request).

Utilisez le même prédicat `enabled` dans le chat et MCP. Passez le contexte fiable du middleware et maintenez les vérifications de propriété de l’établissement dans le service. Pour les jetons au porteur, veillez à [appliquer les portées OAuth effectives](../../sdk/typescript/auth/README.md#define-your-policy) en construisant le contexte de l’appelant.

## Vérifier ce que l’appelant peut voir

Un outil désactivé est masqué à la découverte et ne peut pas être appelé directement. Renvoyez uniquement les champs publics. Pour un devis, accordez l’[accès à l’aperçu](tools.md#ask-what-would-change) indépendamment du droit d’exécution. Pour une écriture protégée via MCP, [l’hôte doit recueillir et consommer sa propre approbation](../../sdk/typescript/mcp/README.md#host-approval).
