---
title: "Pruebas"
sourceRevision: "4495cc97707240f27621532df1f0125a4ac0c7320eaa3ca625be5ba1f2141892"
---
# Pruebas

Use anuncios de prueba durante el desarrollo, de modo que pueda hacer clic en los anuncios sin que eso implique el pago a los anunciantes o la marcación del cuenta como “tráfico no válido”. Las guías de anuncios de prueba de Google para [Android](https://developers.google.com/admob/android/test-ads) y [iOS](https://developers.google.com/admob/ios/test-ads) explican cómo utilizar las unidades de anuncios de demostración y qué dispositivos se deben utilizar para las pruebas.

Este plugin puede solicitar esos bloques de demostración o registrar un dispositivo mediante `initialize`.

## Bloques de anuncios de demostración

Google ofrece [unidades publicitarias de demostración](https://developers.google.com/admob/android/test-ads#demo_ad_units), que siempre muestran anuncios de prueba. Es recomendable utilizar estas unidades durante el desarrollo del proyecto. Este plugin solo funciona en plataformas iOS y Android nativas. Por lo tanto, es necesario utilizar el ID de la plataforma correspondiente.

Bloques de banner de demostración utilizados en este plugin y en su aplicación de ejemplo:

| Plataforma | `adId` del banner |
| --- | --- |
| Android | `ca-app-pub-3940256099942544/6300978111` |
| iOS | `ca-app-pub-3940256099942544/2934735716` |

Las guías de Google sobre anuncios de prueba enlazadas más arriba enumeran los ID de demostración para otros formatos. También puedes establecer `isTesting: true` en solicitudes de banners, anuncios intersticiales, recompensados e intersticiales recompensados. Los anuncios App Open no admiten `isTesting`. Pasa un bloque de anuncios de demostración en `adId`.

## Dispositivos de prueba

Para solicitar anuncios de tipo de producción en un dispositivo físico, sin generar tráfico inválido, es necesario registrar el dispositivo mediante `AdMob.initialize()`.

```ts
await AdMob.initialize({
  testingDevices: ['YOUR_TEST_DEVICE_ID'],
  initializeForTesting: true,
});
```

<!-- !::initialize:: -->

<!-- !::AdMobInitializationOptions:: -->

Tras la primera solicitud de anuncio, busca el identificador del dispositivo en los registros nativos:

- Android: consulta Logcat. El mensaje suele aparecer con la etiqueta `Ads` (`Use RequestConfiguration.Builder.setTestDeviceIds(...)`).
- iOS: consola de Xcode (`To get test ads on this device, set:`).

Consulte la guía de Google [para habilitar dispositivos de prueba](https://developers.google.com/admob/android/test-ads#enable_test_devices).

## Simula la ubicación geográfica para probar el consentimiento

En un dispositivo físico, establece `debugGeography` e incluye el ID del dispositivo en `testDeviceIdentifiers`. Con `EEA` el formulario se comporta como si el dispositivo estuviera en el Espacio Económico Europeo, lo que permite probar mensajes del RGPD. Úsalo solo en dispositivos de prueba registrados.

```ts
import { AdMob, AdmobConsentDebugGeography } from '@capacitor-community/admob';

const consentInfo = await AdMob.requestConsentInfo({
  debugGeography: AdmobConsentDebugGeography.EEA,
  testDeviceIdentifiers: ['YOUR_TEST_DEVICE_ID'],
});
```

<!-- !::requestConsentInfo:: -->

<!-- !::AdmobConsentRequestOptions:: -->

<!-- !::AdmobConsentDebugGeography:: -->

Si rechazas el consentimiento en el formulario de prueba (Manage → Confirm Choices), es posible que los anuncios no se carguen. Es normal en el entorno de prueba y no permite predecir el comportamiento en producción después de que el usuario dé su consentimiento.

`resetConsentInfo()` es solo para pruebas. Consulta [Consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent).

## Verificación en el servidor

Los callbacks de verificación en el servidor (SSV) solo se activan con anuncios de producción. Los anuncios de prueba no llaman a tu endpoint SSV. Consulta [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded) para ver una solicitud simulada.
