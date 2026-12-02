---
title: "Inicialización"
sourceRevision: "a9c87326afacb24e8ea47feb71dc0c55f41d9234448e6bf9ac8a0280685d6957"
---
# Configuración

Una vez obtenido el consentimiento y comprobado `canRequestAds`, llama una sola vez a `initialize` del complemento antes de solicitar anuncios. El propio complemento inicia el SDK nativo.

Los IDs de aplicaciones nativas deben estar en el archivo AndroidManifest.xml y en el archivo Info.plist. Para más información, vea [Installation](https://docs.rdlabo.dev/projects/capacitor-admob/docs/readme#installation).

## CocoaPods

El Swift Package Manager resuelve automáticamente el motor de interfaz de usuario nativo de WebView. En el caso de CocoaPods, se debe utilizar la versión 1.0.11 del motor, que está instalado junto con el paquete AdMob.

En `ios/App/Podfile`, añade lo siguiente dentro del target de la aplicación y fuera del bloque `def capacitor_pods` generado:

```ruby
target 'App' do
  capacitor_pods
  pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
end
```

Luego, ejecute `npx cap sync ios`. Ajuste la ruta si el diseño del proyecto nativo o de node_modules es diferente.

## Inicialización

```ts
import { AdMob } from '@capacitor-community/admob';

try {
  await AdMob.initialize();
} catch (error) {
  console.error('AdMob initialization failed', error);
  // Omite por ahora las solicitudes de anuncios. Reintenta cuando la vista nativa de la aplicación esté disponible.
}
```

En Android, la inicialización también espera a que esté disponible la vista nativa que contiene el banner, incluso si la aplicación solo usa anuncios a pantalla completa. La inicialización se rechaza si la actividad o su vista de contenido no están disponibles, o si la vista contenedora no aparece en 5 segundos. Gestiona este rechazo para que un fallo al inicializar los anuncios permita que el resto de la aplicación arranque. Puedes volver a intentarlo cuando la vista nativa esté disponible.

Que `initialize()` se resuelva no significa que ya se haya cargado un anuncio. Usa el método de carga y los eventos del formato correspondiente para comprobar si el anuncio está listo.

<!-- !::initialize:: -->

<!-- !::AdMobInitializationOptions:: -->

Durante el desarrollo, se recomienda utilizar los unidades publicitarias de Google [demostración](https://developers.google.com/admob/android/test-ads#demo_ad_units). Para probar los anuncios en un dispositivo físico, regístrelo como se describe en [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing). No se debe utilizar la configuración `initializeForTesting: true` en la versión de producción.

Las opciones como `isTesting`, `npa` (anuncios no personalizados) y `immersiveMode` (ocultar las barras del sistema Android en el anuncio de pantalla completa) se configuran en cada solicitud de anuncio, y no en el método `initialize`. Consulte las guías relacionadas con cada formato de anuncio.

Obtén el consentimiento de privacidad antes de inicializar el SDK y cargar anuncios. Consulta [Consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent).
