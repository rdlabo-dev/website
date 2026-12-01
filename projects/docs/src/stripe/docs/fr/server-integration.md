---
title: "Intégration serveur"
code: []
scrollActiveLine: []
sourceRevision: "79c27e0252cc6f0589f6711196ce3f772b75ef998763acfd35cd67689ba38728"
---
`@capacitor-community/stripe` accepte uniquement des valeurs pouvant être utilisées côté client. Votre backend crée les PaymentIntents, SetupIntents, Customers et clés éphémères avec la clé secrète Stripe. Le plugin n’appelle jamais l’API secrète.

## Garder la clé secrète côté serveur

Conservez `sk_live_...` et `sk_test_...` sur le serveur. Ne transmettez à l’application que la clé publique, via `Stripe.initialize` ou les métadonnées Google Pay d’Android. N’intégrez pas la clé secrète dans la configuration Capacitor, le contrôle de version ou les journaux client.

## Authentifier les requêtes et vérifier les commandes

Authentifiez l’utilisateur et sélectionnez le Customer correspondant sur le serveur. Déterminez le montant et la devise à partir du catalogue ou des commandes gérés par le serveur. Ne vous fiez pas aux montants ni aux identifiants Customer fournis par le client. Assurez l’idempotence des nouvelles tentatives de création de paiement et vérifiez la signature du webhook avant de modifier l’état d’une commande.

Les endpoints de démonstration renvoient les réponses décrites ci-dessous. Leurs routes de test publiques ne vérifient ni l’identité de l’utilisateur ni ses droits sur la commande. Reprenez le format des réponses et ajoutez ces contrôles dans votre backend de production.

## Secrets clients

Créez un [PaymentIntent](https://stripe.com/docs/payments/payment-intents) pour débiter immédiatement, ou un [SetupIntent](https://stripe.com/docs/payments/save-and-reuse) pour enregistrer un moyen de paiement pour plus tard. Renvoyez à l’application le **secret client** de l’Intent, pas la clé secrète ni une opération de débit brute.

Les clés éphémères de Customer sont facultatives. Utilisez-les avec un identifiant Customer lorsque PaymentSheet ou PaymentFlow doit afficher les moyens de paiement enregistrés. Si vous passez `customerId` au plugin, vous devez également passer `customerEphemeralKeySecret`. Un PaymentIntent sans Customer est valide.

Correspondance entre les champs serveur et les options du plugin :

| Champ serveur | Option du plugin |
| --- | --- |
| `paymentIntent` | `paymentIntentClientSecret` |
| `setupIntent` | `setupIntentClientSecret` |
| `ephemeralKey` | `customerEphemeralKeySecret` |
| `customer` | `customerId` |

## Structures de réponse

PaymentIntent avec un Customer :

```json
{
  "paymentIntent": "pi_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

SetupIntent avec un Customer :

```json
{
  "setupIntent": "seti_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

PaymentIntent sans Customer :

```json
{
  "paymentIntent": "pi_..._secret_..."
}
```

Apple Pay utilise un secret client de PaymentIntent. Sur le Web, Google Pay utilise un secret client de PaymentIntent ; Android accepte également un secret client de SetupIntent via l’option historiquement nommée `paymentIntentClientSecret`. En natif, PaymentSheet et PaymentFlow acceptent le secret de l’un ou l’autre Intent, avec ou sans champs Customer. L’implémentation Web actuelle de PaymentSheet n’accepte que les PaymentIntents ; celle de PaymentFlow accepte les deux types d’Intent.

## Les webhooks font autorité

`Completed` sur l’appareil est un signal destiné à l’interface. Il ne prouve pas que Stripe a encaissé des fonds. N’exécutez les commandes qu’après avoir vérifié la réussite du paiement sur votre serveur, par exemple à l’aide d’un [webhook Stripe](https://docs.stripe.com/webhooks) `payment_intent.succeeded` vérifié. `setup_intent.succeeded` signifie qu’un moyen de paiement a été enregistré pour une utilisation future ; il ne signifie pas qu’un paiement a eu lieu.

Traitez `Canceled` comme la fermeture de la feuille par le client. Traitez `Failed` et `FailedToLoad` comme des erreurs. Lorsque l’Intent précédent ne peut plus être confirmé, ne réessayez qu’après avoir créé un nouvel Intent.

Le serveur de démonstration officiel qui renvoie les structures ci-dessus se trouve dans [capacitor-community/stripe/demo/server](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/server).
