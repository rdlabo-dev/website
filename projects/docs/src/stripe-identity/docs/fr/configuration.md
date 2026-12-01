---
title: "Configuration"
code: []
scrollActiveLine: []
sourceRevision: "85eb32a4b9bae70859021c1395fe16d74a29165de6cbab4c133027855716e9ef"
---
Installez Stripe Identity et synchronisez les projets Capacitor natifs.

```bash
npm install --save-exact @capacitor-community/stripe-identity@9.0.0-0
npx cap sync
```

Pour une application Capacitor 8, installez la version 8 du plugin avec `npm install @capacitor-community/stripe-identity@8`, puis exécutez la même commande de synchronisation.

`@capacitor-community/stripe-identity` v9 présente Stripe Identity Verification Sheet sur iOS, Android et le Web.

| Prérequis | Minimum |
| --- | --- |
| Capacitor | 9.0.0 |
| iOS | 16.0 |
| `minSdkVersion` Android | 26 |

## Configuration Web

Aucune étape supplémentaire n’est nécessaire dans les projets natifs. Sur le Web, appelez `initialize` avec une clé publique avant `create` et `present`. Les plateformes natives résolvent `initialize` sans utiliser cette clé.

## Configuration iOS

Ajoutez `NSCameraUsageDescription` à `Info.plist` avec un message expliquant pourquoi votre application a besoin d’accéder à l’appareil photo. Consultez le [guide Stripe d’autorisation de l’appareil photo sur iOS](https://stripe.com/docs/identity/verify-identity-documents?platform=ios&type=new-integration#set-up-camera-authorization).

L’implémentation iOS lit l’icône principale de l’application dans `Info.plist` (`CFBundleIcons` → `CFBundlePrimaryIcon` → `CFBundleIconFiles`) et transmet le premier nom de fichier à Stripe Identity comme `brandLogo`. `create` rejette l’appel et émet `FailedToLoad` si ces clés sont absentes, avec le message `CFBundleIcons or CFBundlePrimaryIcon or CFBundleIconFiles is not found. You should check ios image assets`.

Conservez une App Icon principale dans le catalogue de ressources iOS afin que Xcode écrive `CFBundleIconFiles`. Une application sans ce catalogue d’icônes ne peut pas créer la feuille.

## Configuration Android

Utilisez un thème Material Components dans `android/app/src/main/res/values/styles.xml` :

```xml:android/app/src/main/res/values/styles.xml
<style name="AppTheme" parent="Theme.MaterialComponents.DayNight">
  <!-- Éléments existants de votre thème -->
</style>
```

Tout thème parent Material Components peut être utilisé. Consultez la [gestion des thèmes Material Components](https://m2.material.io/develop/android/theming/dark/) et le [guide Stripe du thème Material sur Android](https://stripe.com/docs/identity/verify-identity-documents?platform=android&type=new-integration#set-up-material-theme).

L’implémentation Android utilise le mipmap `ic_launcher` de l’application comme icône d’Identity Verification Sheet. Une icône de lancement standard suffit ; aucune configuration d’icône supplémentaire n’est requise.
