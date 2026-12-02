---
title: "Configuración"
code: []
scrollActiveLine: []
sourceRevision: "85eb32a4b9bae70859021c1395fe16d74a29165de6cbab4c133027855716e9ef"
---
Instala Stripe Identity y sincroniza los proyectos nativos de Capacitor.

```bash
npm install --save-exact @capacitor-community/stripe-identity@9.0.0-0
npx cap sync
```

Para una aplicación de Capacitor 8, instala la versión 8 del plugin con `npm install @capacitor-community/stripe-identity@8` y ejecuta el mismo comando de sincronización.

La versión 9 de `@capacitor-community/stripe-identity` muestra Stripe Identity Verification Sheet en iOS, Android y la web.

| Requisito             | Mínimo |
| ----------------------- | ------- |
| Capacitor               | 9.0.0   |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

## Configuración web

No se requieren pasos adicionales en el proyecto nativo. En la web, llama a `initialize` con una clave publicable antes de `create` y `present`. En las plataformas nativas, `initialize` se resuelve sin utilizar esa clave.

## Configuración de iOS

Añada el campo `NSCameraUsageDescription` a `Info.plist`. En ese campo, indique un mensaje que explique por qué su aplicación necesita acceso a la cámara. Consulte la [guía de autorización de cámaras de Stripe para iOS](https://stripe.com/docs/identity/verify-identity-documents?platform=ios&type=new-integration#set-up-camera-authorization).

En iOS, el complemento lee el icono principal de la aplicación de `Info.plist` (`CFBundleIcons` → `CFBundlePrimaryIcon` → `CFBundleIconFiles`) y pasa el primer nombre de archivo a Stripe Identity como `brandLogo`. Si faltan esas claves, `create` se rechaza y emite `FailedToLoad` con el mensaje `CFBundleIcons or CFBundlePrimaryIcon or CFBundleIconFiles is not found. You should check ios image assets`.

Conserva un icono principal de la aplicación en el catálogo de recursos de iOS para que Xcode genere `CFBundleIconFiles`. Sin ese catálogo de iconos no se puede crear la hoja.

## Configuración de Android

Utilice el tema “Material Components” en `android/app/src/main/res/values/styles.xml`.

```xml:android/app/src/main/res/values/styles.xml
<style name="AppTheme" parent="Theme.MaterialComponents.DayNight">
  <!-- Elementos del tema existente -->
</style>
```

Se puede utilizar cualquier tema padre que contenga componentes Material Components. Consulte [Temas de Material Components](https://m2.material.io/develop/android/theming/dark/) y [Guía de temas de Material Components de Stripe para Android](https://stripe.com/docs/identity/verify-identity-documents?platform=android&type=new-integration#set-up-material-theme).

En Android, el icono de Identity Verification Sheet se toma del recurso mipmap `ic_launcher` de la aplicación. Basta con configurar el icono habitual del lanzador.
