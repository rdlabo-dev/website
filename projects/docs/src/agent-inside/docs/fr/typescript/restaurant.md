---
title: "Connecter un assistant à l’application du restaurant"
sourceRevision: ea0597876d37943e6f6a28ddd8d4a63777e3cd810557df26db8621c2293012b3
---

Un responsable consulte le stock de vin dans le chat, sur un écran ou via un client MCP. Pour un même restaurant, les trois canaux doivent renvoyer la même quantité. Partagez la fonction de recherche et laissez [l’écran](screen.md) déterminer la présentation.

## Tester l’intégration en local

Exécutez `npm ci` et `npm run example:shared` dans ce dépôt. L’[exemple de chat et MCP](../../examples/typescript/shared.mjs) utilise un [outil de stock](../../examples/typescript/support/staff-tools.mjs) pour les deux points d'entrée. Les deux clients renvoient le nombre correspondant au même SKU.

Pour un écran personnalisé, [inventoryScreen](../../examples/typescript/screen.mjs) utilise la même recherche. L'écran élabore sa réponse à partir des mêmes champs validés que ceux que MCP renvoie. L'exemple utilise [Workers AI](providers/cloudflare.md).

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';

// Called after authentication. Bind inventory to the authorized tenant.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider);
  return screen.handle(request, {
    context: { inventory: session.inventory, canReadInventory: session.canReadStock },
  });
}
```

Envoyer un JSON POST avec `{"message":"How many red bottles?"}`. L'exemple de transcription optionnel permet de maintenir le contexte d'affichage du texte et du modèle séparément. Exécutez `node --test test/shared.test.mjs` pour exercer le gestionnaire HTTP avec un script Workers liant, vérifiez le filtrage d'accès et vérifiez la projection de l'historique hors ligne.

## Déroulement d’une réservation au restaurant

Un gestionnaire de restaurant demande combien de bouteilles ont été commandées, puis corrige la date. Une date valide peut toujours se référer au mauvais jour. Le décompte des commandes dépend également du lieu auquel le gestionnaire peut accéder et des enregistrements qui comptent comme commandes.

1. **Autoriser la demande.** L'application restaurant connecte Workers AI, vérifie les limites de tarifs et fixe le budget de l'organisation. L'application restaurant vérifie l'adhésion au lieu et décide quels enregistrements peuvent être lus.
2. **Choisissez et vérifiez un outil.** Agent Inside demande à Jev de lui donner des informations sur la difficulté et le candidat lit, oriente la demande et passe en revue l'appel proposé contre la conversation.
3. **L'outil de commande applique les règles de l'application restaurant pour les quantités et les résultats de la commande précédente. Une réponse précédente ne peut à elle seule établir le nombre d'aujourd'hui.
4. **Livraison et compte.** Core gère le contexte du modèle, vérifie les réponses rédigées, enregistre l'utilisation et gère JSON ou la livraison en streaming. L'application restaurant possède un stockage crypté des transcriptions, la période de facturation et l'interface utilisateur finale.

Pour une réservation sélectionnée, consultez les [propositions d’écran](screen.md#custom-requests).

Cet exemple décrit les chemins d’exécution du code. La [visite guidée du Playground](examples.md#inspect-a-correction) présente une correction prédéfinie et ne permet pas de prédire la précision de l’évaluation en conditions réelles.
