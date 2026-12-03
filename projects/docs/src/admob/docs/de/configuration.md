---
title: "Initialisierung"
sourceRevision: "56cbc904da57ae784c704393d96b18ed5fcbac31779ccb97ef73c20b0d4872f6"
---
# Konfiguration

Holen Sie zuerst die Einwilligung ein und prüfen Sie `canRequestAds`. Rufen Sie dann vor dem Anfordern von Anzeigen einmal `initialize` des Plugins auf. Sie starten das native SDK nicht selbst.

Native Anwendungs-IDs gehören in AndroidManifest / Info.plist. Siehe [Installation](https://docs.rdlabo.dev/projects/capacitor-admob/docs/readme#installation).

## CocoaPods

Swift Package Manager bindet die WebView Native UI Engine automatisch ein. Verwenden Sie mit CocoaPods die kompatible Version der Engine aus der Reihe 1.x (ab 1.2.0), die mit dem AdMob-npm-Paket installiert wird.

Fügen Sie den Pod in `ios/App/Podfile` im App-Target außerhalb des generierten Blocks `def capacitor_pods` hinzu.

```ruby
target 'App' do
  capacitor_pods
  pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
end
```

Führen Sie anschließend `npx cap sync ios` aus. Passen Sie den Pfad an, wenn Ihr natives Projekt oder node_modules an einer anderen Stelle liegt.

## Initialisierung

```ts
import { AdMob } from '@capacitor-community/admob';

try {
  await AdMob.initialize();
} catch (error) {
  console.error('AdMob initialization failed', error);
  // Fordern Sie vorerst keine Anzeigen an. Versuchen Sie es erneut, sobald die native Ansicht der App verfügbar ist.
}
```

Unter Android wartet die Initialisierung auch auf die übergeordnete Ansicht des nativen Banners, selbst wenn Ihre App nur Vollbildanzeigen verwendet. Sie wird abgelehnt, wenn die Activity oder Inhaltsansicht nicht verfügbar ist oder die übergeordnete Ansicht nicht innerhalb von 5 Sekunden erscheint. Behandeln Sie diese Ablehnung, damit eine fehlgeschlagene Anzeigeninitialisierung den Start der übrigen App nicht verhindert. Sobald die native Ansicht verfügbar ist, können Sie es erneut versuchen.

Ein erfolgreich abgeschlossenes `initialize()` bedeutet nicht, dass eine Anzeige geladen wurde. Prüfen Sie die Bereitschaft über die Lademethode und Ereignisse des jeweiligen Formats.

<!-- !::initialize:: -->

<!-- !::AdMobInitializationOptions:: -->

Bevorzugen Sie in der Entwicklung Googles [Demo-Anzeigenblöcke](https://developers.google.com/admob/android/test-ads#demo_ad_units). Registrieren Sie zum Testen produktionsnaher Anzeigen auf einem physischen Gerät dieses Gerät wie unter [Tests](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing) beschrieben. Verwenden Sie `initializeForTesting: true` nicht in Produktion.

Anzeigenspezifische Optionen wie `isTesting`, `npa` für nicht personalisierte Anzeigen und `immersiveMode` zum Ausblenden der Android-Systemleisten bei einer Vollbildanzeige werden für jede Anzeigenanfrage gesetzt, nicht an `initialize`. Siehe die Anleitungen der jeweiligen Formate.

Holen Sie die Datenschutzeinwilligung vor der Initialisierung und dem Laden von Anzeigen ein. Siehe [Einwilligung](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent).
