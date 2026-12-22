---
title: "Migración"
sourceRevision: "114394e9680bdc2d72fbf09215088d01f292dcb7b26debd1ed304b7802d028e9"
headingAliases:
  "versiones-del-sdk-de-google-mobile-ads-en-la-serie-v8": "versiones-del-google-mobile-ads-sdk-en-la-serie-v8"
---
# Guía de migración

## Cambios en 9.1.0

Android ahora usa Google Mobile Ads Next-Gen 1.7.0. Antes de compilar, elimina cualquier ajuste de `mobileAdsNextGenVersion` que fije una versión anterior a 1.7.0. Los SDK anteriores carecen de la API de configuración de ubicación.

El plugin desactiva por defecto la recopilación automática de la ubicación aproximada para las solicitudes de anuncios, incluso si la aplicación ya tiene permiso de ubicación. Para activarla, pasa `coarseLocationCollectionEnabled: true` a `AdMob.initialize()`. Esta opción no solicita permisos de Android y no tiene efecto en iOS. Consulta la [guía de segmentación de Google](https://developers.google.com/admob/android/next-gen/targeting#collect_coarse_location).

## Capacitor 9

Si tu aplicación usa Capacitor 9, instala AdMob 9.1.2 y sincroniza los proyectos nativos.

```sh
npm install --save-exact @capacitor-community/admob@9.1.2
npx cap sync
```

Para las aplicaciones que permanecen en Capacitor 8, instale el complemento v8 con `npm install @capacitor-community/admob@8`. Luego, ejecute `npx cap sync`.

Android utiliza ahora Google Mobile Ads Next-Gen 1.7.0 y requiere API 26 o posterior. Elimina de tu aplicación la dependencia anterior `com.google.android.gms:play-services-ads` y comprueba que tus adaptadores de mediación sean compatibles con Next-Gen. Este SDK no admite ajustes globales de silencio ni volumen. En Android, los métodos de silencio y volumen del plugin se resuelven sin modificar la reproducción. iOS utiliza Google Mobile Ads 13.13.0.

AdMob 9.1.2 usa WebView Native UI Engine de la serie 1.x a partir de la versión 1.2.3. Engine 1.2.0 declara compatibilidad con Capacitor 9. Si al probar `9.0.0-0` añadiste una entrada en `overrides` de npm para la dependencia entre pares `@capacitor/core` de Engine, elimínala al actualizar. Si usas CocoaPods, sigue las instrucciones para [configurar el pod local de Engine](/docs/configuration#cocoapods).

## Cambios en la versión 8.2.0

### Se requiere Capacitor 8.5 o posterior

Actualice `@capacitor/core`, `@capacitor/cli`, y los paquetes de la plataforma nativa que utiliza (`@capacitor/android` / `@capacitor/ios`) a la versión 8.5 o superior en v8. Luego, ejecute `npx cap sync`.

Las versiones antiguas de Capacitor pueden consumir los márgenes de ventana de Android antes de que lleguen al banner. Actualiza Capacitor para utilizar su gestión actual del área segura. Consulta la [guía de actualización a Capacitor 8.5](https://capacitorjs.com/docs/updating/8-5) para migrar el proyecto nativo.

### La inicialización puede fallar en Android

Ahora `AdMob.initialize()` espera a que aparezca la vista nativa que contendrá el banner. Si transcurren 5 segundos sin que aparezca, la inicialización se rechaza. Si la Activity o la vista de contenido no están disponibles, puede fallar de inmediato. Esto también afecta a las aplicaciones que solo usan anuncios a pantalla completa. Antes, si faltaba una vista hija, la inicialización podía resolverse y una solicitud posterior de banner podía provocar un cierre inesperado.

Gestiona los errores de inicialización sin bloquear el arranque de la aplicación. Puedes volver a intentarlo cuando la vista nativa esté disponible. Consulta el ejemplo en [Configuración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration).

### Los ingresos en iOS ahora se expresan en millonésimas

El campo `valueMicros` ahora indica correctamente las millonésimas de unidad monetaria en banners, anuncios intersticiales, recompensados, intersticiales recompensados y de apertura de aplicación. Por ejemplo, `0.0012` unidades monetarias antes daban `0` y ahora dan `1200`. Los valores de Android y los nombres de los eventos se mantienen.

Se debe dividir `valueMicros` por `1_000_000` para obtener las unidades monetarias en cada plataforma. Consulte cualquier solución específica para iOS que pueda utilizarse en su pipeline de análisis. Los valores históricos de iOS se truncaron antes de la conversión; por lo tanto, al multiplicar esos valores, no se puede recuperar la parte fraccionaria de los ingresos perdidos.

### Consentimiento antes de inicializar el SDK

En iOS ya puedes llamar a `showConsentForm()` y `showPrivacyOptionsForm()` antes de `AdMob.initialize()`, igual que en Android. Solicita la información de consentimiento, muestra el formulario si es necesario y solo cuando `canRequestAds` sea true inicializa el SDK de Mobile Ads y carga los anuncios. Consulta el proceso completo en [Consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent). Las integraciones que inicializan primero siguen funcionando, pero deberían adoptar este orden.

### Los errores de carga de anuncios conservan los códigos nativos

Si el SDK no puede cargar el anuncio, `prepareInterstitial()`, `prepareRewardVideoAd()` y `prepareRewardInterstitialAd()` ahora rechazan la promesa con el campo `code` de tipo cadena y el mensaje de error nativo. Los códigos son propios de cada plataforma y no se unifican entre Android e iOS. Los códigos del evento `FailedToLoad` siguen siendo numéricos. En iOS ahora contienen el código real del SDK en lugar del valor fijo `0`.

Actualiza los controladores de errores que busquen el mensaje `Loading failed` en iOS o que supongan que el código del evento es `0`. Para gestionar la falta de inventario publicitario y otros errores, consulta las definiciones de errores del SDK de la plataforma.

### Evento de clic en anuncios bonificados

`RewardAdPluginEvents.adClicked` es un nuevo listener opcional para anuncios recompensados en Android e iOS. La cadena de eventos correspondiente es `onRewardedVideoAdClicked`. Un clic no implica que el usuario haya obtenido la recompensa. Concede la recompensa una sola vez, a partir del evento `Rewarded` o del resultado de mostrar el anuncio. Consulta [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded).

### Compatibilidad de compilación con AGP 9

La biblioteca de Android ahora hace referencia a `proguard-android-optimize.txt` para evitar que AGP 9 rechace el archivo predeterminado anterior. Este cambio no activa la minificación de la biblioteca ni actualiza la versión de AGP de tu proyecto. Los demás pasos para migrar a AGP 9 siguen siendo necesarios en la aplicación anfitriona.

Los pasos detallados relacionados con cada versión, que se encuentran en la sección “Cambios significativos con respecto a las versiones anteriores”, se aplican a las versiones anteriores a la v8.

### Versiones del Google Mobile Ads SDK en la serie v8

La versión 8 del plugin fijaba Google Mobile Ads SDK en la versión 25.4.x para Android y en la 13.11.0 para iOS. La versión fijada para Android permitía admitir dispositivos por debajo del [nivel de API mínimo exigido por el SDK 25.5](https://developers.google.com/admob/android/rel-notes).

## Cambios incompatibles con versiones anteriores

### 1.1.0

- Preparación para iOS 14 o posterior
- En `ios/App/App/AppDelegate.swift`, elimina lo siguiente:

```diff
- import GoogleMobileAds

  @UIApplicationMain
  class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
-     // Punto de personalización que se ejecuta tras iniciar la aplicación.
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
    // Inicializa AdMob para tu aplicación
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
            // Muestra el anuncio de banner
            AdMob.showBanner(this.options)
            .then(
                (value) => {
                    console.log(value);  // true
                },
                (error) => {
                    console.error(error); // muestra el error
                }
            );

            // Suscríbete a los eventos del banner
            AdMob.addListener('onAdLoaded', (info: boolean) => {
                 console.log("Banner Ad Loaded");
            });

+           // Obtén el tamaño del banner
+           AdMob.addListener('onAdSize', (info: boolean) => {
+                console.log(info);
+           });
        }
    }
```
