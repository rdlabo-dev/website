---
title: "Funciones opcionales"
sourceRevision: "2523f6f570b57cfdeb738b3da67afb5b275eb11e9efb4e408385bd4547106083"
---
Las funciones opcionales usan puntos de entrada secundarios. Así, las aplicaciones que no las utilizan tampoco incluyen sus plugins nativos ni sus SDK.

## Actualizaciones de la aplicación web

La función `provideKitAppUpdate()` en la ruta `/app-update` verifica si existe una versión completa del servicio Angular antes de iniciar el proceso de bootstrap. Esta estrategia de bloqueo sigue siendo la opción predeterminada para las aplicaciones en las que es más importante mantener todos los datos que se están procesando, en lugar de realizar una verificación lenta de los datos.

Las aplicaciones que prefechan cada fragmento de código ejecutable pueden optar por realizar una verificación de inicio no bloqueante.

```ts
provideKitAppUpdate({ strategy: 'background' });
```

La estrategia de fondo existente se vuelve a cargar solo después de que Angular termina con la primera renderización. Una actualización posterior se realiza durante la próxima carga de la página, de modo que los datos introducidos por el usuario no se pierdan.

Las aplicaciones pueden elegir la estrategia `confirm` para ofrecer una actualización inmediata, controlada por el usuario. El prompt se ejecuta después del primer renderizado, en un contexto de inyección Angular. Se resuelven las dependencias de forma sincrónica antes de cruzar una línea asincrónica. Si se resuelve `true`, se vuelve a cargar la versión completamente descargada; si se resuelve `false`, se deja la página para el siguiente cargamento natural; si se resuelve `undefined`, se intenta nuevamente más tarde, ya que el prompt no pudo presentarse (por ejemplo, mientras otro alerta esté activo).

```ts
provideKitAppUpdate({
  strategy: 'confirm',
  promptForUpdate: () =>
    inject(KitOverlayController).tryAlertConfirm({
      header: 'The latest version is ready',
      message: 'Reload now to update?',
      okText: 'Reload and update',
    }),
});
```

Ninguna de las estrategias no bloqueantes llama a `activateUpdate()`. Esto podría causar que el shell en ejecución se mezcle con los bloques “lazy” de otra versión. Una generación de inicio que no puede ser recuperada se intenta nuevamente con `ngsw-bypass`. El estado del historial actual y una protección de bucle fuera de línea se conservan.

## Tema y reseñas

`provideKitTheme()` y `KitThemeController` mantienen las preferencias del usuario. Se sigue la configuración de `prefers-color-scheme` hasta que se sobrepase. Se activan o desactivan las clases de paleta proporcionadas por la aplicación, y se sincroniza la barra de estado de Android.

```ts
provideKitTheme({
  storageKey: 'theme',
  darkClasses: ['ion-palette-dark'],
  lightClasses: ['ion-palette-light'],
});
```

Se importa la función `kitRequestReview()` desde la ruta `/review`. Esta función se utiliza para solicitar el diálogo de revisión nativa, pero solo una vez por ventana definida por la aplicación. En el entorno web, esta función no realiza ningún efecto específico.

## Impresora

El punto de entrada `/printer` ofrece funciones puras para renderizar el DOM como PNG, rotar imágenes, configurar la impresión con Brother, distribuir etiquetas en varias páginas y generar PDF. La aplicación que consume el paquete se encarga de la interfaz de selección de papel, los indicadores de carga superpuestos, el almacenamiento, el transporte y el número de copias que se imprimen.

## Autenticación con Firebase

El punto de entrada `/auth-firebase` inicializa `firebase/auth` mediante `provideKitFirebase()`. Además, proporciona los servicios necesarios para la autenticación, como `KIT_FIREBASE_AUTH`, así como otros servicios relacionados con la autenticación, como `kitSignIn`, `kitSignUp`, `kitSignOut`, `kitResolveAuthStatus` y `kitReauthWithRetry`.

El kit no proporciona ninguna interfaz de usuario. Los “hooks” se encargan de gestionar el cargamento de datos, la navegación y la presentación de errores, todo esto en la aplicación principal. Los proveedores de servicios sociales tienen puntos de entrada separados, como `/auth-firebase/apple`, `/auth-firebase/facebook` y `/auth-firebase/google`. Por lo tanto, cada proveedor solo necesita su propio plugin opcional. El punto de entrada combinado `/auth-firebase/social` está **desaconsejado y se ha mantenido para garantizar la compatibilidad con versiones anteriores**. Es necesario migrar las importaciones relacionadas con Apple a `/apple`, y las relacionadas con Facebook a `/facebook`.

El punto de entrada para la compatibilidad sigue cargando tanto los plugins de Apple como los de Facebook. Sus funciones mantienen la misma identidad de ejecución, y los objetos de respuesta de Apple siguen siendo compatibles con los objetos de respuesta existentes.

Las utilidades de autenticación con proveedores externos capturan al usuario actual de Firebase antes de ejecutar `before` y comprueban su identidad antes y después de las operaciones asíncronas. Los hooks de éxito reciben el `user` autenticado exacto: úsalo para asociar las solicitudes al backend con esa misma sesión. Si se solapan flujos de Apple, Facebook o Google para el mismo `Auth`, se rechaza el nuevo flujo mediante `error('other', error)` con `status: false`, antes de iniciar su hook `before` o la llamada al SDK. La protección se mantiene hasta que termina la limpieza. Las distintas instancias de `Auth` son independientes.

Las aplicaciones también deben coordinar la autenticación por correo electrónico/password, el cierre de sesión y las llamadas directas a Firebase. En este contexto de JavaScript, el guarda se encarga de manejar las solicitudes de los proveedores sociales. No puede cancelar una solicitud de Firebase que ya haya comenzado, ni revertir los cambios realizados en el proveedor, ni serializar los cambios realizados en otra pestaña del navegador.

Si fallan `before`, el intercambio o `success`, se ejecuta el hook de error y se devuelve `status: false`. `finally` se ejecuta siempre, incluso en llamadas simultáneas. Los errores de `error` o `finally` rechazan la promesa. Cada hook se encarga de limpiar su interfaz.

Los consumidores de Apple deben instalar `@capawesome/capacitor-apple-sign-in` (`>=0.1.4 <1`) y ejecutar `npx cap sync` después de reemplazar `@capacitor-community/apple-sign-in`. Esta migración de dependencias nativas también se aplica cuando se utiliza el punto de entrada `/social`; sus tipos de importación y respuesta siguen siendo compatibles. Los cambios en los plugins nativos requieren un nuevo binario nativo.

El helper de Apple utiliza el inicio de sesión nativo en iOS, y el pop-up de Firebase en la web. La identificación del servicio para Android y la configuración de redirección no son proporcionadas por este helper. El error `SIGN_IN_CANCELED` reportado por Capawesome se considera como un error de cancelación; otros errores nativos continúan siendo considerados como fallos operativos. El `idToken` nativo se asocia con el campo de respuesta `identityToken`. En la web, `authorizationCode` es `null`; el token de acceso del pop-up se devuelve por separado, como `accessToken`.

## Live Update

`provideLiveUpdateReadiness()`, de `/live-update`, espera a que Angular se estabilice, a que se complete la primera ruta y a que transcurra un fotograma de animación antes de llamar a `LiveUpdate.ready()` de Capawesome. No tiene efecto en la web.

Live Update solo reemplaza la capa web de un binario nativo existente. Los cambios en el código nativo, en la configuración de Capacitor o en la versión de los plugins requieren una nueva compilación del software, además de un canal específico para esa nueva versión.
