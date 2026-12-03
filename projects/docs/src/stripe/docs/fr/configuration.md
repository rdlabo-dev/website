---
title: "Configuration des plateformes"
code: []
scrollActiveLine: []
sourceRevision: "0a58f43121be9deef0c055188da8782ae1c1a4b66b0624e3493bf20ae4bcc19d"
---
Installez `@capacitor-community/stripe` et synchronisez les projets natifs. Capacitor 9 enregistre automatiquement le plugin : vous n’avez pas à modifier `MainActivity` ni à ajouter un appel manuel à `registerPlugin`.

```bash
npm install --save-exact @capacitor-community/stripe@9.0.0
npx cap sync
```

Pour une application Capacitor 8, installez la version 8 du plugin avec `npm install @capacitor-community/stripe@8`, puis exécutez la même commande de synchronisation. Pour les paiements Web, Payment 8.4.0 utilise `stripe-pwa-elements@^4.1.0` et `@stripe/stripe-js@^9.17.0`.

Ce guide concerne la version du plugin pour Capacitor 9. Sur le Web, installez la dépendance paire `stripe-pwa-elements`. Conservez la clé secrète Stripe uniquement sur le serveur. Consultez le guide [Intégration serveur](/docs/server-integration).

| Prérequis | Minimum |
| --- | --- |
| Capacitor | 9 |
| iOS | 16.0 |
| `minSdkVersion` Android | 26 |

Pour créer un écran de paiement personnalisé sous iOS ou Android, consultez le [guide de l’Embedded Payment Element](/docs/embedded-payment-element). Il décrit la configuration de CocoaPods, le montage du sélecteur et la manière de le limiter à la zone disponible à l’écran.

## Configuration Android

Le plugin lui-même ne nécessite aucun enregistrement supplémentaire dans Gradle ou `MainActivity`.

Sur Android, Google Pay doit être configuré dans les métadonnées de l’application avant le chargement du plugin. Suivez le guide [Google Pay](/docs/google-pay).

Stripe Connect facultatif : si Google Pay sur Android doit utiliser un compte connecté, ajoutez la métadonnée `com.getcapacitor.community.stripe.stripe_account`. Sur le Web et en natif, PaymentSheet, PaymentFlow, Apple Pay et Google Pay acceptent également `stripeAccount` dans `initialize`.

## Configuration iOS

Pour permettre à PaymentSheet de scanner les cartes, ajoutez les entrées suivantes au `dict` racine de `Info.plist`.

```xml plist:ios/App/App/Info.plist
<key>NSCameraUsageDescription</key>
<string>Camera access lets you scan your payment card.</string>
```

Le plugin se charge automatiquement sur iOS. Apple Pay nécessite également un Apple Merchant ID et un certificat. Suivez le guide [Apple Pay](/docs/apple-pay).

Pour PayPal, 3D Secure et les autres moyens de paiement avec redirection, enregistrez un schéma d’URL personnalisé, définissez `returnURL` lors de la création de PaymentSheet, de PaymentFlow ou d’un Embedded Payment Element et appelez `handleURLCallback` depuis le gestionnaire d’URL de votre application. Sans URL de retour, Stripe ne propose pas les moyens avec redirection autrement admissibles sur iOS. Consultez [Initialisation](/docs/initialize#redirect-based-payment-methods-on-ios).

## Configuration Web

Installez `stripe-pwa-elements@^5.3.0`, puis appelez `defineCustomElements()` une seule fois au démarrage. Servez l’application en HTTPS en développement et en production.

- [Démarrage rapide en JavaScript natif](/docs/vanilla-js)
- [Démarrage rapide avec Angular](/docs/angular)
- [Démarrage rapide avec React](/docs/react)
