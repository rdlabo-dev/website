---
title: "Tap to Pay"
code: ["tap-to-pay/tap-to-pay.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"tap-to-pay.ts":[1,1]}},{"id":"requisitos-previos-de-la-plataforma","activeLine":{"tap-to-pay.ts":[1,1]}},{"id":"pasos-de-configuración","activeLine":{"tap-to-pay.ts":[8,11]}},{"id":"comprueba-la-vinculación-de-la-cuenta","activeLine":{"tap-to-pay.ts":[11,16]}},{"id":"configuración-de-la-experiencia-de-usuario","activeLine":{"tap-to-pay.ts":[16,23]}},{"id":"busca-y-conecta","activeLine":{"tap-to-pay.ts":[23,36]}},{"id":"limitaciones","activeLine":{"tap-to-pay.ts":[1,1]}}]
sourceRevision: "8556798bf4b6fcb66bd44b1bfb878f2f71b8f7ba87fe0e112750960a96a12c15"
---
Tap to Pay permite realizar pagos sin contacto, utilizando un teléfono o tableta compatible, sin necesidad de utilizar un lector de tarjetas separado. Para utilizar esta función, se debe activar `TerminalConnectTypes.TapToPay` después de configurar la conexión [adecuadamente](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/configuration), y asegurarse de que el [token de conexión](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/collect-a-payment) funcione correctamente.

La demo oficial incluye ejemplos de Tap to Pay, Internet y Bluetooth en [demo/angular](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular).

## Requisitos previos de la plataforma

| Plataforma | Compatible | Notas                                                                                                      |
| -------- | --------- | ---------------------------------------------------------------------------------------------------------- |
| Android  | Sí       | Dispositivo con NFC, permiso de ubicación y cumplimiento de los requisitos de Stripe Tap to Pay en Android. `minSdkVersion` 26.     |
| iOS      | Sí       | Se puede utilizar la función “Tap to Pay” en el iPhone, con iOS 16.4 o superior, para verificar la conexión entre las cuentas. La opción `setTapToPayUxConfiguration` aún no está implementada. |
| Web      | No        | `discoverReaders({ type: TapToPay })` no está disponible.                                                      |

Cumplir los requisitos mínimos de la plataforma no garantiza que el dispositivo admita Tap to Pay. Para la versión del SDK que uses, consulta en Stripe los [requisitos de iPhone y la configuración del entitlement de Apple](https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay?platform=ios) o los [requisitos de los dispositivos Android](https://docs.stripe.com/terminal/payments/setup-reader/tap-to-pay?platform=android). Para probar Tap to Pay de verdad necesitas hardware físico compatible. Un lector simulado no permite validar pagos NFC ni la elegibilidad de la cuenta.

Completa la configuración de Terminal en Stripe Dashboard y crea una [Location](https://docs.stripe.com/terminal/fleet/locations). Pasa ese `locationId` a `discoverReaders`. El plugin lo utiliza para conectar el lector de Tap to Pay.

En Android, `initialize` solicita el permiso de ubicación indicado en [Configuración](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/configuration). Solo se solicitan permisos de Bluetooth al buscar lectores `Bluetooth` o `Simulated`. La propia búsqueda de Tap to Pay no los solicita.

## Pasos de configuración

1. Registra los listeners en el nivel de la aplicación.
2. Se debe registrar un proveedor de token de conexión autenticado, utilizando `RequestedConnectionToken` y `setConnectionToken`. Luego, se debe llamar a `initialize`.
3. En iOS, llama a `isTapToPayAccountLinked` cada vez, sin guardar el resultado en caché.
4. En Android puedes llamar a `setTapToPayUxConfiguration` si lo necesitas.
5. Llama a `discoverReaders` con `type: TerminalConnectTypes.TapToPay` y `locationId`.
6. Llama a `connectReader` con el lector detectado.
7. Obtén el método de pago y confirma un PaymentIntent de tipo `card_present` como se explica en [Cobrar un pago](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/collect-a-payment).

<!-- !::initialize:: -->

## Comprueba la vinculación de la cuenta

`isTapToPayAccountLinked` es **exclusivo de iOS** y requiere iOS 16.4 o posterior. Antes hay que haber llamado a `initialize()` para que el SDK disponga de un proveedor de tokens de conexión. No es necesario conectar un lector y la llamada no activa NFC.

En cada llamada se consulta a Apple. No guardes `isLinked` en caché. Para Stripe Connect, pasa `onBehalfOf` como ID de la cuenta conectada. Omítelo para comprobar la cuenta a la que pertenece la clave de API.

Android y la web rechazan la llamada (`unimplemented` / `unavailable`). Comprueba la plataforma o usa `.catch()`, como en la demostración oficial para la configuración de la experiencia de usuario exclusiva de Android.

<!-- !::isTapToPayAccountLinked:: -->

<!-- !::IsTapToPayAccountLinkedOptions:: -->

## Configuración de la experiencia de usuario

`setTapToPayUxConfiguration` es **exclusivo de Android**. Llámalo después de `initialize()` y antes de `connectReader()`. En iOS indica que no está implementado. En la web solo escribe en el registro y termina.

La implementación instalada para Android aplica `colors` (`primary`, `success` y `error`, con el valor `'default'` o una cadena hexadecimal como `'#FF5733'`) y `darkMode` (`SYSTEM`, `DARK` o `LIGHT`). Aunque TypeScript declara el campo `tapZone`, no se aplica con la versión del SDK de Terminal para Android que utiliza este plugin.

<!-- !::setTapToPayUxConfiguration:: -->

<!-- !::TapToPayUxConfiguration:: -->

<!-- !::TapToPayColorScheme:: -->

<!-- !::TapToPayColor:: -->

<!-- !::TapToPayTapZone:: -->

<!-- !::TapToPayDarkMode:: -->

## Busca y conecta

Busca lectores con `TerminalConnectTypes.TapToPay` y un `locationId`. Para simular Tap to Pay, establece `isTest: true` en `initialize` en lugar de usar `TerminalConnectTypes.Simulated`.

Conecta el lector que devuelve la búsqueda. `autoReconnectOnUnexpectedDisconnect` tiene el valor predeterminado `false` y es compatible con Tap to Pay. En iOS, `merchantDisplayName` y `onBehalfOf` se pasan a la configuración de la conexión de Tap to Pay. En Android, configura esos valores en el PaymentIntent.

<!-- !::discoverReaders:: -->

<!-- !::connectReader:: -->

Tras conectar, usa `collectPaymentMethod` y `confirmPaymentIntent` con un PaymentIntent de tipo `card_present` creado en tu servidor.

## Limitaciones

- En la web no se puede detectar ni conectar un lector Tap to Pay.
- Los colores de la interfaz y el modo oscuro solo se configuran en Android. iOS utiliza la interfaz del sistema de Tap to Pay en el iPhone.
- El estado de vinculación de la cuenta solo está disponible en iOS y debe consultarse en Apple cada vez.
- `tapZone` se declara en la API de TypeScript, pero la versión instalada del SDK de Android todavía no lo aplica.
- Las actualizaciones opcionales del software de los lectores siguen las reglas de [Ciclo de vida del lector](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/reader-lifecycle). No las instales durante un cobro.
- Mantén las claves secretas de Stripe y la creación de tokens de conexión en el backend.
