---
title: "Configuración"
code: []
scrollActiveLine: []
sourceRevision: "8621737db317654b2d0c1d7fff1d2e188899c5771c9170a25a23fa0aa195c5b9"
---
Instala Stripe Terminal y sincroniza los proyectos nativos de Capacitor.

```bash
npm install --save-exact @capacitor-community/stripe-terminal@9.0.0-0
npx cap sync
```

Para una aplicación de Capacitor 8, instala la versión 8 del plugin con `npm install @capacitor-community/stripe-terminal@8` y ejecuta el mismo comando de sincronización.

Esta guía explica la versión 9 del plugin con Capacitor 9. Demostraciones oficiales:

- [Tap to Pay / Internet / Bluetooth](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular)
- [Apps on Devices](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/app-on-devices)

| Requisito             | Mínimo |
| ----------------------- | ------- |
| Capacitor               | 9.0.0   |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

## Plataformas y tipos de conexión

`discoverReaders` toma un valor de tipo `TerminalConnectTypes`. El soporte no es el mismo en todas las plataformas.

| `TerminalConnectTypes` | Web                               | iOS                              | Android                        |
| ---------------------- | --------------------------------- | -------------------------------- | ------------------------------ |
| `Internet`             | Sí. **Es el único tipo compatible.** | Sí                              | Sí                            |
| `Bluetooth`            | No                                | Sí                              | Sí                            |
| `TapToPay`             | No                                | Sí                              | Sí                            |
| `Usb`                  | No                                | Sin implementar                    | Sí                            |
| `HandOff`              | No                                | Sin implementar                    | Sí (Apps on Devices)          |
| `Simulated`            | No                                | No implementado como tipo de detección | Se trata como una búsqueda por Bluetooth |

En todas las plataformas, pasa `isTest: true` a `initialize` para usar lectores simulados de un tipo de conexión **compatible**. En iOS y la web no utilices `TerminalConnectTypes.Simulated` como mecanismo de simulación. En su lugar, usa `Internet`, `Bluetooth` o `TapToPay` junto con `isTest: true`.

Con Terminal SDK 6, `setSimulatorConfiguration({ update })` aplica el escenario a la próxima conexión Bluetooth o USB simulada, y en iOS también a Tap to Pay. Configúralo antes de conectar. Los lectores físicos no usan los ajustes de actualización simulada. Tap to Pay en Android utiliza el tema del sistema salvo que configures `darkMode`.

En la web, `discoverReaders` se rechaza con un error de indisponibilidad si el tipo no es `Internet`.

### API exclusivas de cada plataforma

| API                          | Web                  | iOS                                 | Android                                               |
| ---------------------------- | -------------------- | ----------------------------------- | ----------------------------------------------------- |
| `setTapToPayUxConfiguration` | Sin efecto (solo escribe en el registro)    | Sin implementar                       | Sí. Llama después de `initialize` y antes de `connectReader` |
| `isTapToPayAccountLinked`    | No disponible (lanza una excepción) | Sí. En iOS 16.4 o posterior, después de `initialize` | Sin implementar                                         |

Consulte [Tap to Pay](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/tap-to-pay) para conocer la secuencia de instalación y las limitaciones relacionadas con el mismo.

### Métodos sin efecto en la web y métodos de ciclo de vida no compatibles

Estos métodos existen en la interfaz del plugin, pero no activan el SDK Stripe Terminal JS en la web.

- `cancelDiscoverReaders` — no-op
- `setSimulatorConfiguration` — no-op
- `installAvailableUpdate` — no-op
- `cancelInstallUpdate` — no-op
- `rebootReader` — no-op
- `cancelReaderReconnection` — no-op
- `setTapToPayUxConfiguration` — no-op

En la web, `isTapToPayAccountLinked` lanza `unavailable`.

En la web, los lectores por Internet siguen admitiendo `initialize`, `discoverReaders`, `connectReader`, `getConnectedReader`, `disconnectReader`, `collectPaymentMethod`, `cancelCollectPaymentMethod`, `confirmPaymentIntent`, `setReaderDisplay`, `clearReaderDisplay`, `setConnectionToken` y los listeners de estado de conexión y pago.

## Configuración web

No se necesitan pasos adicionales. Solo se admiten lectores conectados por Internet.

## Configuración de iOS

Configure la aplicación host según lo requiere el [Stripe Terminal iOS SDK](https://github.com/stripe/stripe-terminal-ios/tree/6.0.0#configure-your-app):

- Añade `NSLocationWhenInUseUsageDescription` a `Info.plist` y permite el acceso a la ubicación para poder procesar pagos.
- Se debe agregar el campo `NSBluetoothAlwaysUsageDescription`, junto con una explicación sobre la conectividad del dispositivo para el lector.
- Si necesitas mantener conectado en segundo plano un lector Bluetooth, incluye `bluetooth-central` en la lista `UIBackgroundModes`.

Tap to Pay requiere además el permiso de Apple y un dispositivo físico, sistema operativo, país y cuenta de Stripe compatibles. La versión mínima de iOS 16 del paquete no garantiza la disponibilidad de Tap to Pay. Antes de usar un dispositivo real, consulta la [guía de Tap to Pay](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/tap-to-pay).

En iOS no se han implementado USB, HandOff ni `setTapToPayUxConfiguration`.

## Configuración de Android

Añade los permisos al archivo `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
```

Si no se ha concedido `ACCESS_FINE_LOCATION` en tiempo de ejecución, la llamada a `discoverReaders` se rechaza.

Actualiza además `minSdkVersion` a `26` en el archivo `android/variables.gradle`:

```groovy
ext {
    minSdkVersion = 26
}
```

Si está desarrollando aplicaciones para dispositivos Android de Stripe (por ejemplo, el Stripe Reader S700), y utiliza `TerminalConnectTypes.HandOff`, consulte la [guía de configuración del lado del cliente de Stripe](https://docs.stripe.com/terminal/features/apps-on-devices/build?terminal-sdk-platform=android&lang-android=java#setup-app).
