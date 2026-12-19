---
title: "Migration"
sourceRevision: "d5f4d0a3196803f3057c862350ae8d0b5acf77b990b5d6066956955c413633c0"
headingAliases:
  "versions-du-sdk-google-mobile-ads-dans-la-v8": "versions-du-google-mobile-ads-sdk-dans-la-v8"
---
# Guide de migration

## Nouveautés de la version 9.1.0

Android utilise désormais Google Mobile Ads Next-Gen 1.7.0. Avant la compilation, supprimez toute valeur de `mobileAdsNextGenVersion` antérieure à 1.7.0. Les anciens SDK ne disposent pas de l’API de configuration de la localisation.

Par défaut, le plugin désactive la collecte automatique de la position approximative pour les demandes d’annonces, même si l’application a déjà accès à la localisation. Pour l’activer, passez `coarseLocationCollectionEnabled: true` à `AdMob.initialize()`. Cette option ne demande aucune autorisation Android et n’a aucun effet sur iOS. Consultez le [guide de ciblage de Google](https://developers.google.com/admob/android/next-gen/targeting#collect_coarse_location).

## Capacitor 9

Pour une application Capacitor 9, installez AdMob 9.1.0 et synchronisez les projets natifs.

```sh
npm install --save-exact @capacitor-community/admob@9.1.0
npx cap sync
```

Si votre application reste sur Capacitor 8, installez le plugin v8 avec `npm install @capacitor-community/admob@8`, puis exécutez `npx cap sync`.

Android utilise désormais Google Mobile Ads Next-Gen 1.7.0 et exige le niveau d’API 26 ou ultérieur. Supprimez l’ancienne dépendance `com.google.android.gms:play-services-ads` de votre application et vérifiez la compatibilité des adaptateurs de médiation avec Next-Gen. Ce SDK ne propose aucun réglage global du volume ou de la coupure du son. Sur Android, les promesses des méthodes correspondantes du plugin se résolvent sans modifier la lecture. iOS utilise Google Mobile Ads 13.13.0.

AdMob 9.1.0 utilise WebView Native UI Engine 1.x à partir de la version 1.2.1. Engine 1.2.0 déclare sa compatibilité avec Capacitor 9. Si vous avez ajouté une entrée npm `overrides` pour la dépendance pair `@capacitor/core` d’Engine afin de tester `9.0.0-0`, supprimez-la lors de la mise à niveau. Avec CocoaPods, suivez les instructions de [configuration du pod Engine local](/docs/configuration#cocoapods).

## Changements dans la version 8.2.0

### Capacitor 8.5 ou ultérieur est requis

Mettez à jour `@capacitor/core`, `@capacitor/cli` et les packages des plateformes natives utilisés (`@capacitor/android` / `@capacitor/ios`) vers la version 8.5 ou ultérieure dans la version majeure v8, puis exécutez `npx cap sync`.

Les anciennes versions de Capacitor peuvent consommer les marges de fenêtre Android avant qu’elles n’atteignent une bannière. Mettez à jour Capacitor pour bénéficier de sa gestion actuelle des zones de sécurité. Suivez le [guide de mise à jour vers Capacitor 8.5](https://capacitorjs.com/docs/updating/8-5) pour migrer les projets natifs.

### L’initialisation Android peut être rejetée

`AdMob.initialize()` attend désormais la vue parente de la bannière native. Si elle n’apparaît pas dans les 5 secondes, l’initialisation est rejetée ; une activité ou une vue de contenu indisponible peut provoquer un échec immédiat. Cela concerne aussi les applications utilisant uniquement des annonces plein écran. Auparavant, l’absence d’une vue enfant pouvait laisser l’initialisation aboutir et provoquer un plantage lors de demandes de bannières ultérieures.

Gérez les erreurs d’initialisation sans bloquer le démarrage de l’application. Réessayez lorsque la vue native est disponible. Consultez [Configuration](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) pour un exemple.

### Les revenus iOS sont désormais exprimés en micros

Le champ `valueMicros` indique désormais correctement des millionièmes d’unité monétaire pour les bannières, annonces interstitielles, récompensées, interstitielles récompensées et à l’ouverture. Par exemple, une valeur de `0.0012` unité monétaire produisait auparavant `0` ; elle produit désormais `1200`. Les valeurs Android et les noms des événements restent inchangés.

Divisez `valueMicros` par `1_000_000` pour obtenir des unités monétaires sur les deux plateformes. Réexaminez les éventuels correctifs propres à iOS dans votre pipeline d’analyse. Les anciennes valeurs iOS étaient tronquées avant la conversion : multiplier ces valeurs enregistrées ne permet donc pas de récupérer les fractions de revenus perdues.

### Consentement avant l’initialisation du SDK

Sur iOS, `showConsentForm()` et `showPrivacyOptionsForm()` peuvent désormais être appelés avant `AdMob.initialize()`, comme sur Android. Demandez les informations de consentement, présentez un formulaire si nécessaire, puis initialisez le SDK Mobile Ads et chargez les annonces uniquement lorsque `canRequestAds` vaut true. Consultez [Consentement](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent) pour la séquence complète. Les intégrations existantes qui initialisent d’abord le SDK restent utilisables, mais devraient adopter cet ordre.

### Les erreurs de chargement conservent les codes natifs

`prepareInterstitial()`, `prepareRewardVideoAd()` et `prepareRewardInterstitialAd()` rejettent désormais les échecs de chargement du SDK avec un `code` sous forme de chaîne et le message d’erreur natif. Les codes sont propres à chaque plateforme et ne sont pas normalisés entre Android et iOS. Les codes des événements `FailedToLoad` restent numériques ; sur iOS, ils contiennent désormais le véritable code du SDK au lieu de la valeur fixe `0`.

Mettez à jour les gestionnaires d’erreurs qui recherchent le message iOS `Loading failed` ou supposent un code d’événement égal à `0`. Utilisez les définitions d’erreurs du SDK de la plateforme pour gérer l’absence d’annonce disponible et les autres échecs.

### Événement de clic sur les annonces récompensées

`RewardAdPluginEvents.adClicked` est un nouvel écouteur facultatif pour les annonces récompensées sur Android et iOS. Sa chaîne d’événement est `onRewardedVideoAdClicked`. Les clics sont distincts des récompenses obtenues : continuez à attribuer les récompenses uniquement à partir de l’événement `Rewarded` ou du résultat de l’affichage, une seule fois. Consultez [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded).

### Compatibilité de compilation avec AGP 9

La bibliothèque Android référence désormais `proguard-android-optimize.txt`, ce qui évite le rejet de l’ancien fichier par défaut par AGP 9. Ce changement n’active pas la minification de la bibliothèque et ne met pas à jour l’AGP de votre projet. Les autres étapes de migration vers AGP 9 restent nécessaires pour l’application hôte.

Les étapes par version de la section « Changements incompatibles des versions précédentes » s’appliquent aux versions antérieures à v8.

### Versions du Google Mobile Ads SDK dans la v8

La v8 fixait le SDK Android à 25.4.x et le SDK iOS à 13.11.0. Ce choix permettait de prendre en charge les applications Android ciblant des appareils sous le [niveau d’API minimal du SDK 25.5](https://developers.google.com/admob/android/rel-notes).

## Changements incompatibles des versions précédentes

### 1.1.0

- Préparer iOS 14+
- Dans le fichier `ios/App/App/AppDelegate.swift`, supprimez ceci :

```diff
- import GoogleMobileAds

  @UIApplicationMain
  class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
-     // Point de personnalisation après le lancement de l’application.
-     GADMobileAds.sharedInstance().start(completionHandler: nil)
```

### 0.2.13

- isTest: 'LIVE' | 'TESTING' => boolean

### 0.2.12

**app.component.ts**

```ts
import { Plugins } from '@capacitor/core';

const { AdMob } = Plugins;

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent {
  constructor() {
    // Initialiser AdMob pour votre application
    +AdMob.initialize('[APP_ID]');
    -AdMob.initialize();
  }
}
```

**admob.component.ts**

```ts
    import { Plugins } from '@capacitor/core';
    import { AdOptions, AdSize, AdPosition } from '@rdlabo/capacitor-admob';

    const { AdMob } = Plugins;

    @Component({
      selector: 'admob',
      templateUrl: 'admob.component.html',
      styleUrls: ['admob.component.scss']
    })
    export class AdMobComponent {

        const options: AdOptions = {
            adId: 'YOUR ADID',
            adSize: AdSize.BANNER,
            position: AdPosition.BOTTOM_CENTER,
-           margin: '0',
+           margin: 0,
        }

        constructor(){
            // Afficher la bannière publicitaire
            AdMob.showBanner(this.options)
            .then(
                (value) => {
                    console.log(value);  // true
                },
                (error) => {
                    console.error(error); // afficher l’erreur
                }
            );

            // S’abonner aux événements de la bannière
            AdMob.addListener('onAdLoaded', (info: boolean) => {
                 console.log("Banner Ad Loaded");
            });

+           // Obtenir les dimensions de la bannière
+           AdMob.addListener('onAdSize', (info: boolean) => {
+                console.log(info);
+           });
        }
    }
```
