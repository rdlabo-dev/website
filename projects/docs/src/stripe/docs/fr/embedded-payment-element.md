---
title: "Embedded Payment Element"
sourceRevision: "48b70497c1db160b8be1d1fe17c9de48550fb098b3d212ec863eeedc2cf3a02f"
---

# Intégrer les moyens de paiement à l’écran de commande

Utilisez l’Embedded Payment Element natif de Stripe dans une application iOS ou Android lorsque le récapitulatif de la commande et le bouton de paiement font partie de votre interface Web. La sélection d’un moyen de paiement peut ouvrir une feuille native Stripe dans laquelle le client saisit les informations requises.

## Installation

Payment 9.0.0 utilise WebView Native UI Engine 1.2.0, compatible avec Capacitor 9. Android et Swift Package Manager résolvent automatiquement la dépendance native correspondante. Avec CocoaPods, installez aussi le pod local correspondant pour intégrer le paiement à votre interface.

```sh
npm install --save-exact @webview-native-ui/engine@1.2.0
```

Dans le Podfile, ajoutez les lignes suivantes dans la cible existante de l’application, après l’appel à `capacitor_pods`, puis exécutez `npx cap sync ios`. Adaptez les deux chemins si votre projet utilise une arborescence différente.

```ruby
pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
pod 'CapacitorCommunityStripe/Embedded', :path => '../../node_modules/@capacitor-community/stripe'
```

## Superpositions Ionic

Si votre application Ionic affiche des fenêtres modales, des alertes ou d’autres superpositions au-dessus du sélecteur de moyen de paiement, ajoutez `@webview-native-ui/engine@1.2.0` aux dépendances de l’application. Activez le suivi des superpositions une seule fois au démarrage, avant d’en afficher une.

```ts
import { enableSupportIonicOverlays } from '@webview-native-ui/engine/ionic';

enableSupportIonicOverlays();
```

## Monter le sélecteur et confirmer le paiement

[Initialisez Stripe](initialize.md) une seule fois. Faites calculer le total de la commande par votre serveur. Il crée un PaymentIntent et renvoie son secret client, le montant en unités mineures et la devise. Réutilisez ces valeurs lors du montage du sélecteur.

```html
<div id="payment-methods" style="min-height: 1px"></div>
<button id="pay" disabled>Pay</button>
```

```ts
import { EmbeddedPaymentElement, EmbeddedPaymentElementEventsEnum, Stripe } from '@capacitor-community/stripe';

const host = document.querySelector<HTMLElement>('#payment-methods')!;
const pay = document.querySelector<HTMLButtonElement>('#pay')!;
const listener = await Stripe.addListener(EmbeddedPaymentElementEventsEnum.Change, ({ ready, height }) => {
  pay.disabled = !ready;
  if (height) host.style.height = `${height}px`;
});
const payment = await EmbeddedPaymentElement.create(host, {
  merchantDisplayName: 'My store',
  amount: order.amount,
  currency: order.currency,
  paymentIntentClientSecret: order.clientSecret,
});

pay.onclick = async () => {
  pay.disabled = true;
  const { paymentResult } = await payment.confirm();
  showPaymentStatus(paymentResult);
};
```

Attendez la résolution de `create()` pour obtenir l’élément monté et interceptez les erreurs d’initialisation. Le champ `ready` de l’événement Change indique quand vous pouvez appeler `confirm()`.

Pour les paiements avec redirection sous iOS, passez `returnURL` à `create()` et transmettez l’URL reçue à `Stripe.handleURLCallback()`. Consultez la [configuration de l’URL de retour sous iOS](initialize.md#redirect-based-payment-methods-on-ios).

Sur le Web, `create()` rejette la promesse avec l’erreur `UNIMPLEMENTED` de Capacitor. Sous iOS et Android, montez un seul élément à la fois et attendez la fin de `destroy()` avant de le remplacer. Enregistrez l’écouteur de Change avant d’appeler `create()` pour recevoir l’état initial.

Montez le sélecteur une fois l’hôte visible. Fournissez un bloc rectangulaire du document principal dont la largeur et la hauteur sont positives. Pour un bloc vide, vous pouvez utiliser la hauteur minimale de l’exemple. Gardez les côtés parallèles aux axes de la fenêtre d’affichage et laissez le bloc s’agrandir lorsque Stripe indique la hauteur du contenu. Le sélecteur reste monté jusqu’à la fermeture de l’écran de commande. En quittant cet écran, libérez les deux ressources, y compris si Ionic conserve la page en cache.

```ts
await listener.remove();
await payment.destroy();
```

Une navigation vers un autre document libère le sélecteur natif. Si l’application restaure la page de paiement depuis le cache de navigation arrière/avant, remontez le sélecteur lors de `pageshow` si `event.persisted` vaut true.

La confirmation renvoie dans `paymentResult` l’une des valeurs Completed, Canceled ou Failed de `EmbeddedPaymentElementEventsEnum`. L’événement correspondant est également émis. Abonnez-vous à `EmbeddedPaymentElementEventsEnum.Failed` pour recevoir le message d’erreur du SDK dans `{ error }`.

Si l’élément est démonté pendant la confirmation, la promesse de confirmation est rejetée et le plugin cesse d’émettre les événements de résultat associés. Le paiement peut encore aboutir chez Stripe.

Sous Android, l’Activity peut être recréée pendant l’authentification du client. L’écran de paiement restauré risque de ne pas recevoir le résultat de la confirmation. Conservez l’identifiant de commande au-delà de cette recréation et demandez au serveur l’état du PaymentIntent d’origine avant de réactiver le bouton de paiement. Selon le cas, indiquez que la commande est payée ou en cours de traitement. Proposez une nouvelle tentative uniquement si le serveur confirme qu’un paiement est encore nécessaire.

Le résultat de la confirmation décrit le déroulement du paiement côté client. Déclenchez le traitement de la commande à partir d’un webhook Stripe vérifié. Consultez le guide d’[intégration serveur](server-integration.md).

## Éviter que les barres de l’application recouvrent le sélecteur

Si le contenu défile sous un en-tête translucide ou une barre d’onglets flottante, passez une fonction `visibleArea` à `create()`. Elle doit renvoyer le rectangle disponible, en pixels CSS de la fenêtre d’affichage. Le placement suit les barres même lorsque l’hôte reste immobile. Le sélecteur natif est visible et reçoit les interactions tactiles uniquement dans l’intersection avec la zone disponible. Renvoyez `undefined` pour utiliser le découpage habituel selon la fenêtre d’affichage et les conteneurs de défilement.

```ts
const payment = await EmbeddedPaymentElement.create(host, {
  ...paymentOptions,
  visibleArea: () => {
    const top = header.getBoundingClientRect().bottom;
    const bottom = tabBar.getBoundingClientRect().top;
    return { x: 0, y: top, width: window.innerWidth, height: Math.max(0, bottom - top) };
  },
});
```
