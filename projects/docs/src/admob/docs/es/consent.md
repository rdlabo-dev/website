---
title: "Consentimiento"
sourceRevision: "91819009cf29ac96d7cc27cc186fc9046aa7fa91ea2a9a8a4a4c58e574f572b2"
---
# Consentimiento

El SDK de User Messaging Platform (UMP) de Google gestiona los mensajes de privacidad y permite obtener el consentimiento antes de solicitar anuncios. Las guías de UMP para [Android](https://developers.google.com/admob/android/privacy) e [iOS](https://developers.google.com/admob/ios/privacy) explican el flujo.

El complemento expone UMP y App Tracking Transparency de iOS mediante una sola API. Antes de usar UMP, [crea tus mensajes del Reglamento General de Protección de Datos (RGPD)](https://support.google.com/admob/answer/10113207) en AdMob. También puedes [configurar mensajes de Identifier for Advertisers (IDFA)](https://support.google.com/admob/answer/10115027). Si los publicas, UMP muestra tanto esos mensajes como la solicitud de App Tracking Transparency. No llames además a `requestTrackingAuthorization()`.

## Orden recomendado

1. Llama a `AdMob.requestConsentInfo()` en cada inicio de la aplicación.
2. Si es necesario, llama a `AdMob.showConsentForm()`.
3. Cuando `consentInfo.canRequestAds` sea `true`, llama una vez a `AdMob.initialize()` y, a continuación, carga los anuncios. Consulta [Configuración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration).

Desde la versión 8.2.0, iOS permite presentar los formularios de consentimiento antes de inicializar el SDK, igual que Android.

```ts
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';

let consentInfo = await AdMob.requestConsentInfo();
if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
  consentInfo = await AdMob.showConsentForm();
}

if (consentInfo.canRequestAds) {
  await AdMob.initialize();
  // Ya se pueden solicitar anuncios.
}
```

<!-- !::requestConsentInfo:: -->

<!-- !::AdmobConsentRequestOptions:: -->

<!-- !::AdmobConsentInfo:: -->

<!-- !::AdmobConsentStatus:: -->

<!-- !::showConsentForm:: -->

Utiliza `canRequestAds` para decidir si se pueden solicitar anuncios. Según el usuario y los mensajes configurados, el formulario de consentimiento puede no estar disponible o no ser necesario.

## Autorización de seguimiento en iOS

Si **no** utilizas mensajes IDFA de UMP, solicita tú mismo la autorización de App Tracking Transparency cuando el estado sea `notDetermined`. Omite este paso si has configurado mensajes de Identifier for Advertisers en AdMob: UMP ya muestra la solicitud.

```ts
const tracking = await AdMob.trackingAuthorizationStatus();
if (tracking.status === 'notDetermined') {
  /**
   * Si quieres explicar el seguimiento antes de mostrar el diálogo de iOS,
   * presenta aquí tu propia interfaz y continúa después.
   */
  await AdMob.requestTrackingAuthorization();
}
```

`requestTrackingAuthorization()` no tiene efecto en Android, en la web ni en versiones de iOS anteriores a la 14.

<!-- !::trackingAuthorizationStatus:: -->

<!-- !::TrackingAuthorizationStatusInterface:: -->

<!-- !::requestTrackingAuthorization:: -->

## Opciones de privacidad

Si tu mensaje de privacidad requiere un punto de acceso en la aplicación, añade una acción en los ajustes que llame a:

```ts
await AdMob.showPrivacyOptionsForm();
```

<!-- !::showPrivacyOptionsForm:: -->

## Restablecer el consentimiento

`resetConsentInfo()` está pensado para pruebas. No lo uses para borrar la elección de consentimiento de usuarios en producción.

<!-- !::resetConsentInfo:: -->

Para obtener información sobre la geografía y las identificaciones de dispositivos utilizados en las pruebas, consulte [Testing](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing).
