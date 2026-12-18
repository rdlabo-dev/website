---
title: "Connecter un assistant à l’application du restaurant"
sourceRevision: 9f03a647d7a31c26d7e1ce3e551a3c7cd19948ee372f2ae2e717aefc2e2a9579
---

Un responsable consulte le stock de vin dans le chat, sur un écran ou via un client MCP. Pour un même restaurant, les trois canaux doivent renvoyer la même quantité. Partagez la fonction de recherche et laissez [l’écran](screen.md) déterminer la présentation.

## Tester l’intégration en local

Exécutez `npm ci` et `npm run example:shared` dans ce dépôt. Le [exemple de chat et de MCP](../../examples/typescript/shared.mjs) utilise un [outil d'inventaire autorisé](../../examples/typescript/support/staff-tools.mjs) pour les deux points d'entrée. Les deux clients retournent le nombre pour le même UGS.

Pour un écran personnalisé, [inventoryScreen](../../examples/typescript/screen.mjs) utilise la même recherche. `draftReply` fournit des instructions de rédaction sans changer les données renvoyées à MCP. Utilisez un fournisseur structuré comme [Workers AI](providers/cloudflare.md). Le système de chat hors ligne utilise des modèles AI SDK et ne peut pas exécuter ce gestionnaire d'écran.

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';
import { Permission } from './examples/typescript/support/staff-tools.mjs';

// Appelé après l'authentification.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider, () => ({
    context: { inventory: session.inventory },
    permissions: session.canReadStock ? [Permission.Read] : [],
  }));
  return screen.handle(request);
}
```

Envoyer un JSON POST avec `{"message":"How many red bottles?"}`. L'exemple de transcription optionnel permet de maintenir le contexte d'affichage du texte et du modèle séparément. Exécutez `node --test test/shared.test.mjs` pour exercer le gestionnaire HTTP avec un script Workers liant, vérifiez le filtrage d'accès et vérifiez la projection de l'historique hors ligne.

## Déroulement d’une réservation au restaurant

Un gestionnaire de restaurant demande combien de bouteilles ont été commandées, puis corrige la date. Une date valide peut toujours se référer au mauvais jour. Le décompte des commandes dépend également du lieu auquel le gestionnaire peut accéder et des enregistrements qui comptent comme commandes.

1. **Autoriser la demande.** L'application restaurant connecte Workers AI, vérifie les limites de tarifs et fixe le budget de l'organisation. L'application restaurant vérifie l'adhésion au lieu et décide quels enregistrements peuvent être lus.
2. **Choisissez et vérifiez un outil.** Agent Inside demande à Jev de lui donner des informations sur la difficulté et le candidat lit, oriente la demande et passe en revue l'appel proposé contre la conversation.
3. **L'outil de commande applique les règles de l'application restaurant pour les quantités et les résultats de la commande précédente. Une réponse précédente ne peut à elle seule établir le nombre d'aujourd'hui.
4. **Livraison et compte.** Core gère le contexte du modèle, vérifie les réponses rédigées, enregistre l'utilisation et gère JSON ou la livraison en streaming. L'application restaurant possède un stockage crypté des transcriptions, la période de facturation et l'interface utilisateur finale.

L'application restaurant utilise [requêtes personnalisées](screen.md#custom-requests) parce qu'une réservation sélectionnée et une carte d'action ont une signification spécifique à l'application. Pour une conversation qui n'a besoin que de texte et d'historique de conversation, commencez par la [serveur d'inventaire](../../examples/typescript/server.mjs).

Cet exemple décrit les chemins d’exécution du code. La [visite guidée du Playground](examples.md#inspect-a-correction) présente une correction prédéfinie et ne permet pas de prédire la précision de l’évaluation en conditions réelles.
