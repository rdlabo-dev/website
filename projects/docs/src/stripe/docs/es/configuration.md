---
title: "Configuración por plataforma"
code: []
scrollActiveLine: []
sourceRevision: "0a58f43121be9deef0c055188da8782ae1c1a4b66b0624e3493bf20ae4bcc19d"
---
Instale `@capacitor-community/stripe` y sincronice los proyectos nativos. Capacitor 9 registra el plugin de forma automática; por lo tanto, no es necesario editar el archivo `MainActivity` ni realizar una llamada manual a `registerPlugin`.

```bash
npm install --save-exact @capacitor-community/stripe@9.0.0
npx cap sync
```

Para utilizar la aplicación Capacitor 8, instale el complemento v8 con el comando `npm install @capacitor-community/stripe@8`. Luego, ejecute el mismo comando de sincronización. En cuanto a los pagos en línea, Payment 8.4.0 utiliza `stripe-pwa-elements@^4.1.0` y `@stripe/stripe-js@^9.17.0`.

Esta guía corresponde al complemento para Capacitor 9. En la web es necesaria la dependencia de pares `stripe-pwa-elements`. Conserva la clave secreta de Stripe exclusivamente en tu servidor. Consulta [Integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration).

| Requisito             | Mínimo |
| ----------------------- | ------- |
| Capacitor               | 9       |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

Para personalizar la pantalla de pago en iOS o Android, consulta la [guía de Embedded Payment Element](/docs/embedded-payment-element). Explica cómo configurar CocoaPods, montar el selector y limitarlo al área disponible en pantalla.

## Configuración de Android

El complemento no requiere ninguna configuración adicional de Gradle ni registro en `MainActivity`.

Antes de cargar el complemento, configura Google Pay para Android en los metadatos de la aplicación. Consulta [Google Pay](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/google-pay).

Stripe Connect es opcional. Si Google Pay debe usar una cuenta conectada en Android, añade el metadato `com.getcapacitor.community.stripe.stripe_account`. En las plataformas nativas y en la web, PaymentSheet, PaymentFlow, Apple Pay y Google Pay también aceptan `stripeAccount` al llamar a `initialize`.

## Configuración de iOS

Añade estas entradas en el `dict` raíz de `Info.plist` para que PaymentSheet pueda escanear tarjetas:

```xml plist:ios/App/App/Info.plist
<key>NSCameraUsageDescription</key>
<string>Camera access lets you scan your payment card.</string>
```

El complemento se carga automáticamente en iOS. Para Apple Pay también necesitas un Apple Merchant ID y un certificado. Consulta [Apple Pay](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/apple-pay).

Para PayPal, 3D Secure y otros métodos que autentican al usuario mediante redirección, registra un esquema de URL personalizado, configura `returnURL` al crear PaymentSheet, PaymentFlow o un Embedded Payment Element y llama a `handleURLCallback` desde el manejador de URL de la aplicación. Sin URL de retorno, Stripe no ofrece en iOS esos métodos aunque cumplan los demás requisitos. Consulta [Inicialización](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/initialize#redirect-based-payment-methods-on-ios).

## Configuración web

En la versión 9, instala `stripe-pwa-elements@^5.3.0` y llama a `defineCustomElements()` una vez al arrancar. Sirve la aplicación mediante HTTPS tanto en desarrollo como en producción.

- [Inicio rápido con JavaScript sin framework](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/vanilla-js)
- [Inicio rápido con Angular](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/angular)
- [Inicio rápido con React](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/react)
