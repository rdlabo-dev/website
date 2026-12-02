---
title: "Identity Verification Sheet"
code: ["identity-verification-sheet/example.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"example.ts":[1,1]}},{"id":"escucha-el-resultado","activeLine":{"example.ts":[5,18]}},{"id":"obtén-las-credenciales-de-sesión","activeLine":{"example.ts":[31,34]}},{"id":"inicializa-la-plataforma-web","activeLine":{"example.ts":[27,31]}},{"id":"crea-y-presenta-la-hoja","activeLine":{"example.ts":[34,42]}},{"id":"gestiona-failedtoload","activeLine":{"example.ts":[18,27]}},{"id":"gestiona-verificationresult","activeLine":{"example.ts":[5,18]}},{"id":"errores-y-cancelación","activeLine":{"example.ts":[5,18]}}]
sourceRevision: "b9dbc38cece1aeb06ec6edc39a25ef22c92933931471124f8a9b809f6bddc9c8"
---
Stripe Identity verifica los documentos de identidad con una hoja nativa en iOS y Android y con Stripe.js en la web. El código de la aplicación sigue en Capacitor.

El complemento admite iOS, Android y la web. Las plataformas nativas muestran la Identity Verification Sheet de Stripe con `verificationId` y `ephemeralKeySecret`. En la web se llama a `verifyIdentity` con `clientSecret` después de `initialize`.

## Escucha el resultado

Registra el listener del resultado una vez durante el arranque de la aplicación, antes de llamar a `present()`. Android puede recrear la Activity y el entorno de JavaScript mientras la hoja nativa está abierta. Registrar el listener pronto evita perder resultados que ya se hayan enviado.

Mantén el listener mientras exista el objeto de la aplicación que lo gestiona, por ejemplo `main.ts`, un inicializador de la aplicación o un servicio singleton inicializado al arrancar. No lo quites en cuanto regrese `present()`. En Android, `present()` se resuelve en cuanto se muestra la hoja. El resultado llega más tarde a través de `VerificationResult`.

`Completed`, `Canceled` y `Failed` son valores de resultado que se entregan en `IdentityVerificationResult.result`. El complemento no ofrece una sobrecarga de `addListener` distinta para cada valor. Registra `IdentityVerificationSheetEventsEnum.VerificationResult` y comprueba `result`.

<!-- !::IdentityVerificationSheetEventsEnum:: -->

La plataforma nativa conserva el resultado en memoria hasta entregarlo. Si el sistema operativo termina el proceso, su recuperación no está garantizada.

## Obtén las credenciales de sesión

Crea una VerificationSession en el servidor con la clave secreta de Stripe. A continuación, crea una clave efímera para esa sesión y devuelve solo los campos que se puedan enviar al cliente.

El servidor oficial de demostración (`POST /identify`) crea una VerificationSession de tipo `document`, genera una clave efímera con `{ verification_session: session.id }` y la versión `2022-11-15` de la API de Stripe y devuelve los campos siguientes. La demostración conserva el nombre heredado con un error ortográfico, `verficationSessionId`. Asocia ese campo con la opción `verificationId` del plugin:

| Campo de la respuesta         | Fuente                              | Opción de `create` del plugin |
| ---------------------- | ----------------------------------- | ---------------------- |
| `verficationSessionId` | `VerificationSession.id`            | `verificationId`       |
| `ephemeralKeySecret`   | `EphemeralKey.secret`               | `ephemeralKeySecret`   |
| `clientSecret`         | `VerificationSession.client_secret` | `clientSecret`         |

En tu propio backend, utiliza `verificationId` como nombre del campo para que su función quede clara. Por ejemplo:

```ts
const session = await stripe.identity.verificationSessions.create({
  type: 'document',
});
const ephemeralKey = await stripe.ephemeralKeys.create(
  { verification_session: session.id },
  { apiVersion: '2022-11-15' },
);

return {
  verificationId: session.id,
  ephemeralKeySecret: ephemeralKey.secret,
  clientSecret: session.client_secret,
};
```

Conserva la clave secreta de Stripe en el servidor. La aplicación Capacitor solo debe recibir la clave publicable (para `initialize` en la web), `verificationId`, `ephemeralKeySecret` y `clientSecret`. Nunca distribuyas `STRIPE_SECRET_KEY` en el cliente, el binario nativo o el paquete de frontend.

`Completed` en el dispositivo indica que el usuario terminó de subir sus documentos. Después, la VerificationSession pasa a la fase de procesamiento. Comprueba el resultado oficial en el servidor mediante webhooks de Identity, como `identity.verification_session.verified`, `identity.verification_session.requires_input`, `identity.verification_session.processing`, `identity.verification_session.canceled` y `identity.verification_session.redacted`. Consulta [Gestionar los resultados de verificación](https://docs.stripe.com/identity/handle-verification-outcomes).

## Inicializa la plataforma web

`initialize` solo es obligatorio en la web. Carga Stripe.js con la clave publicable. En las plataformas nativas, `initialize` se resuelve sin utilizar esa clave.

<!-- !::initialize:: -->

## Crea y presenta la hoja

Pasa los campos del backend a `create` y llama después a `present()`.

- **iOS y Android** requieren `verificationId` y `ephemeralKeySecret`. Si falta uno de los dos valores, se rechaza `create` y se emite `FailedToLoad`.
- La **web** solo utiliza `clientSecret`. Las plataformas nativas ignoran `clientSecret`. Puedes omitirlo en las compilaciones nativas, pero debes incluirlo si el mismo código se ejecuta en la web.
- No importe los métodos `CreateIdentityVerificationSheetOption` ni `InitializeIdentityVerificationSheetOption` desde el paquete `@capacitor-community/stripe-identity`. Estos tipos de opciones no se reexportan desde el índice de paquetes.

<!-- !::create:: -->

<!-- !::CreateIdentityVerificationSheetOption:: -->

<!-- !::present:: -->

`present()` devuelve `Promise<void>`. Para conocer el resultado, consulta el listener `VerificationResult`. No se devuelve `IdentityVerificationResult`.

## Gestiona FailedToLoad

Si `create` no puede crear la hoja de verificación, el plugin emite el evento `FailedToLoad`. La Promise que devuelve `create` también se rechaza con el mismo mensaje.

Las plataformas nativas lo emiten si falta `verificationId` o `ephemeralKeySecret`. En Android, el mensaje es `Invalid Params. This method require verificationId or ephemeralKeySecret.`. iOS utiliza la misma frase con `this` en minúscula. iOS también emite el evento cuando faltan las claves del icono principal de la aplicación en `Info.plist`.

El tipo del listener es `StripeIdentityError`. iOS entrega `{ message }`. Actualmente Android envía el mensaje en `error` como una cadena. Gestiona tanto el evento del listener como el rechazo de la promesa de `create`.

En la web, `create` siempre emite `Loaded` sin validar `clientSecret`. La llamada a `present` en la web lanza `Stripe is not initialized.` o `clientSecret is not set.` en lugar de `FailedToLoad`.

<!-- !::StripeIdentityError:: -->

## Gestiona VerificationResult

`IdentityVerificationResult.result` tiene los valores `IdentityVerificationSheetResultInterface`: `Completed`, `Canceled` o `Failed`.

| `result`    | Significado                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `Completed` | El usuario ha enviado sus documentos. La verificación sigue en curso. Espera los webhooks.                                                     |
| `Canceled`  | El usuario eliminó la hoja de datos. Permítanles que lo intenten de nuevo. En la web, esto se corresponde con el valor `session_cancelled` de Stripe.js.                                   |
| `Failed`    | El flujo de datos falló. Lea el contenido de `error.message` y muéstrelo. Las plataformas nativas envían el texto de error en el idioma correspondiente; en cambio, el web envía el error de Stripe.js. |

`error` está presente en `Failed`. No registres `addListener(IdentityVerificationSheetEventsEnum.Completed)`, `Canceled` ni `Failed`. Estos miembros de la enumeración representan resultados y no son nombres de eventos válidos para registrar listeners.

<!-- !::IdentityVerificationResult:: -->

<!-- !::IdentityVerificationSheetResultInterface:: -->

## Errores y cancelación

La cancelación es una acción del usuario. Mantén registrado el listener y permite que el usuario vuelva a completar el ciclo `create` / `present`.

El comportamiento de `present()` depende de la plataforma:

- En **Android**, la promesa se resuelve cuando se muestra la hoja. Más tarde, el evento `VerificationResult`, que permanece en memoria hasta que se consume, comunica el resultado: `Completed`, `Canceled` o `Failed`. Si se produce una excepción al mostrar la hoja, la promesa se rechaza.
- En **iOS** se espera hasta que se cierre la hoja, se emite `VerificationResult` y después se resuelve `present()`.
- En la **web** se espera a `verifyIdentity`. En caso de cancelación o fallo, se emite `VerificationResult` y se resuelve la promesa. Si falta `initialize` o `clientSecret`, la promesa se rechaza.

Que `present()` se resuelva no implica que la verificación haya tenido éxito. Comprueba siempre `verification.result` para decidir cómo continuar.
