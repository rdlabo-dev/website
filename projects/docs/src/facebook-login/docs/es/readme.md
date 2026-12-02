---
title: "Primeros pasos"
sourceRevision: "35b922be5c503326049f61275ee67acb082c0d1d8e4b274d0942ea0abd63c49e"
---
<p align="center"><br><img src="https://user-images.githubusercontent.com/236501/85893648-1c92e880-b7a8-11ea-926d-95355b8175c7.png" width="128" height="128" /></p>
<h3 align="center">Facebook Login</h3>
<p align="center"><strong><code>@capacitor-community/facebook-login</code></strong></p>
<p align="center">
  Plugin de la comunidad de Capacitor para integrar Facebook Login de forma nativa.
</p>

<!-- rdlabo-docs-omit -->
<p align="center">
  <strong><a href="https://docs.rdlabo.dev/projects/capacitor-facebook-login">Consulta la documentación completa</a></strong>
</p>
<!-- /rdlabo-docs-omit -->

<p align="center">
  <img src="https://img.shields.io/maintenance/yes/2026?style=flat-square" />
  <a href="https://www.npmjs.com/package/@capacitor-community/facebook-login"><img src="https://img.shields.io/npm/l/@capacitor-community/facebook-login?style=flat-square" /></a>
<br>
  <a href="https://www.npmjs.com/package/@capacitor-community/facebook-login"><img src="https://img.shields.io/npm/dw/@capacitor-community/facebook-login?style=flat-square" /></a>
  <a href="https://www.npmjs.com/package/@capacitor-community/facebook-login"><img src="https://img.shields.io/npm/v/@capacitor-community/facebook-login?style=flat-square" /></a>
</p>

## Responsables del mantenimiento

| Responsable del mantenimiento          | GitHub                              | Redes sociales                                | Sitio web                               |
| ------------------- | ----------------------------------- | ------------------------------------- | ------------------------------------- |
| Masahiko Sakakibara | [rdlabo](https://github.com/rdlabo) | [@rdlabo](https://twitter.com/rdlabo) | [rdlabo.dev](https://rdlabo.dev/) |

Estado de mantenimiento: activo

## Colaboradores ✨

<a href="https://github.com/capacitor-community/facebook-login/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=capacitor-community/facebook-login" />
</a>

Creado con [contributors-img](https://contrib.rocks).

## Demostración

[Código de la demostración.](./demo/angular)

## Descripción general

Es un complemento para la comunidad de Capacitor, diseñado para el inicio de sesión en Facebook y las eventos de la aplicación de Facebook, en plataformas como Android, iOS y web. Este complemento encapsula los SDK nativos de Meta en Android e iOS, así como el SDK JavaScript de Facebook en web.

## Instalación

Este plugin requiere Capacitor 9 (9.0.0 o posterior), iOS 16 o posterior y Android API 26 o posterior. Declara las dependencias nativas del SDK de Facebook tanto para CocoaPods como para Swift Package Manager.

```bash
npm install @capacitor-community/facebook-login
npx cap sync
```

Instala la versión principal del plugin que corresponda a la versión principal de Capacitor.

| Capacitor | Plugin |
| --------- | ------ |
| 8         | 8.x    |
| 7         | 7.x    |
| 6         | 6.x    |

Complete la configuración necesaria tanto en el entorno nativo como en el entorno web en la sección [Configuración](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration), antes de llamar al plugin.

## Primer inicio de sesión por correo electrónico

Después de la [instalación](/docs/readme#installation) y la [configuración](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration), inicia la sesión desde una acción del usuario, por ejemplo, al pulsar un botón. Para la primera comprobación, solicita únicamente `email`:

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

async function onLoginClick() {
  const result = await FacebookLogin.login({ permissions: ['email'] });

  if (result.accessToken) {
    console.log('Facebook login succeeded.');
  } else {
    console.log('Facebook login canceled or returned no token.');
  }
}
```

Resultado esperado: el proceso se resuelve con un objeto `accessToken` (no se debe registrar la cadena de texto del token sin procesar). En Android e iOS, la cancelación del proceso se realiza sin necesidad de utilizar un token. En la versión web, en cambio, si el inicio de sesión falla, se rechaza el proceso.

iOS Limited Login devuelve un token de autenticación OIDC (JWT), y no un token de acceso a la API Graph. Para acceder al perfil a través de la API Graph, se requieren condiciones diferentes para obtener el token. Consulte [Autenticación](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication).

## Documentación

Comience por [Configuración](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration). Luego, utilice la guía correspondiente a la función que está implementando. Las señas de método y la información sobre los tipos generados se encuentran en la sección [API](/docs/api) a continuación.

- [Configuración](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration): opciones de la aplicación en Meta y configuración de los SDK para Android, iOS y la web.
- [Autenticación](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication): inicio y cierre de sesión, tokens actuales, campos del perfil, renovación de la autorización y diferencias entre plataformas.
- [App Events](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/app-events): eventos personalizados, parámetros, registro automático de eventos y configuración del anunciante.

<!-- rdlabo-docs-omit -->

## Canales de versiones preliminares

Una pull request abierta que ya no sea un borrador se puede publicar en npm con el dist-tag `beta` una vez que pasen los flujos de trabajo `Validation` y `Package Candidate`. El propietario del repositorio o un responsable de mantenimiento debe añadir un comentario que contenga únicamente lo siguiente:

```text
/beta
```

La solicitud autoriza únicamente la versión de SHA de la cabecera del request de pull que existía en el momento en que se agregó el comentario. El flujo de trabajo vuelve a validar el permiso del propietario o mantenedor y la versión de SHA de la cabecera inmediatamente antes de la publicación. Cualquier nuevo commit requiere que el proceso de CI sea aprobado nuevamente, y que haya un nuevo propietario o mantenedor que haga un comentario en `/beta`. Se admiten request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento. Los request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento no pueden ser publicados en beta hasta que esos cambios se hayan implementado en `main`.

Las versiones beta usan `<base>-beta.pr<PR number>.sha<12-character SHA>`. El candidato se compila en un flujo de solo lectura que carece de credenciales de publicación en npm. El flujo de publicación con privilegios publica únicamente el artefacto de paquete inmutable que se ha validado y desactiva los scripts del ciclo de vida. Un fallo de notificación no invalida una publicación correcta en npm.

Cuando una solicitud de pull se fusiona en `main`, se publica automáticamente en `beta` solo después de que se logre el proceso de CI y el `Package Candidate` sea aceptado para esa commit específica. Las actualizaciones directas a `main` no publican un candidato.

Solo `npm run release` crea una etiqueta de lanzamiento. Las etiquetas estables `vX.Y.Z` se publican en npm `latest`; las etiquetas de revisión/prerelease se publican en `next`. Ni `beta` ni `next` cambian la etiqueta de distribución `latest` de npm.

<!-- /rdlabo-docs-omit -->

## API

<docgen-index>

* [`initialize(...)`](/docs/readme#initialize)
* [`login(...)`](/docs/readme#login)
* [`logout()`](/docs/readme#logout)
* [`reauthorize()`](/docs/readme#reauthorize)
* [`getCurrentAccessToken()`](/docs/readme#getcurrentaccesstoken)
* [`getProfile(...)`](/docs/readme#getprofile)
* [`logEvent(...)`](/docs/readme#logevent)
* [`setAutoLogAppEventsEnabled(...)`](/docs/readme#setautologappeventsenabled)
* [`setAdvertiserTrackingEnabled(...)`](/docs/readme#setadvertisertrackingenabled)
* [`setAdvertiserIDCollectionEnabled(...)`](/docs/readme#setadvertiseridcollectionenabled)
* [Interfaces](/docs/readme#interfaces)
* [Alias de tipos](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### initialize(...)

```typescript
initialize(options: Partial<FacebookConfiguration>) => Promise<void>
```

Inicializa el SDK JavaScript de Facebook en la web. En Android e iOS no hace nada, porque allí el SDK se configura de forma nativa.

| Parámetro         | Tipo                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#partial">Partial</a>&lt;<a href="#facebookconfiguration">FacebookConfiguration</a>&gt;</code> |

--------------------


### login(...)

```typescript
login(options: { permissions: string[]; tracking?: 'limited' | 'enabled'; nonce?: string; }) => Promise<FacebookLoginResponse>
```

Inicia el flujo de acceso de Facebook con los permisos solicitados. Si se cancela el inicio de sesión nativo, la promesa se resuelve sin token.

| Parámetro         | Tipo                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------ |
| **`options`** | <code>{ permissions: string[]; tracking?: 'limited' \| 'enabled'; nonce?: string; }</code> |

**Devuelve:** <code>Promise&lt;<a href="#facebookloginresponse">FacebookLoginResponse</a>&gt;</code>

--------------------


### logout()

```typescript
logout() => Promise<void>
```

Cierra la sesión actual de Facebook.

--------------------


### reauthorize()

```typescript
reauthorize() => Promise<FacebookLoginResponse>
```

Solicita la renovación del acceso a los datos para la sesión actual de Facebook.

**Devuelve:** <code>Promise&lt;<a href="#facebookloginresponse">FacebookLoginResponse</a>&gt;</code>

--------------------


### getCurrentAccessToken()

```typescript
getCurrentAccessToken() => Promise<FacebookCurrentAccessTokenResponse>
```

Devuelve el token actual. En iOS, Limited Login devuelve un token de autenticación OIDC. Si se ha cerrado la sesión en las plataformas nativas, la promesa se resuelve sin token. En la web se rechaza si no hay una sesión de Facebook conectada.

**Devuelve:** <code>Promise&lt;<a href="#facebookcurrentaccesstokenresponse">FacebookCurrentAccessTokenResponse</a>&gt;</code>

--------------------


### getProfile(...)

```typescript
getProfile<T extends Record<string, unknown>>(options: { fields: readonly string[]; }) => Promise<T>
```

Solicita los campos seleccionados al endpoint `/me` de la API Graph de Facebook.

| Parámetro         | Tipo                                        |
| ------------- | ------------------------------------------- |
| **`options`** | <code>{ fields: readonly string[]; }</code> |

**Devuelve:** <code>Promise&lt;T&gt;</code>

--------------------


### logEvent(...)

```typescript
logEvent(options: { eventName: string; parameters?: Record<string, string | number>; }) => Promise<void>
```

Registra un App Event de Facebook con parámetros opcionales de tipo cadena o número.

| Parámetro         | Tipo                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| **`options`** | <code>{ eventName: string; parameters?: <a href="#record">Record</a>&lt;string, string \| number&gt;; }</code> |

--------------------


### setAutoLogAppEventsEnabled(...)

```typescript
setAutoLogAppEventsEnabled(options: { enabled: boolean; }) => Promise<void>
```

Activa o desactiva el registro automático de App Events en las plataformas nativas.

| Parámetro         | Tipo                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### setAdvertiserTrackingEnabled(...)

```typescript
setAdvertiserTrackingEnabled(options: { enabled: boolean; }) => Promise<void>
```

Activa o desactiva el seguimiento publicitario en iOS.

| Parámetro         | Tipo                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### setAdvertiserIDCollectionEnabled(...)

```typescript
setAdvertiserIDCollectionEnabled(options: { enabled: boolean; }) => Promise<void>
```

Activa o desactiva la recopilación del identificador de publicidad en las plataformas nativas.

| Parámetro         | Tipo                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### Interfaces


#### FacebookConfiguration

| Propiedad                   | Tipo                 | Descripción                                                          |
| ---------------------- | -------------------- | -------------------------------------------------------------------- |
| **`appId`**            | <code>string</code>  | ID de la aplicación de Meta.                                                 |
| **`autoLogAppEvents`** | <code>boolean</code> | Indica si el SDK web registra App Events automáticamente.                   |
| **`xfbml`**            | <code>boolean</code> | Indica si el SDK web analiza los complementos sociales XFBML.                     |
| **`version`**          | <code>string</code>  | Versión de la API Graph de Facebook que utiliza el SDK web. El valor predeterminado es `v27.0`. |
| **`locale`**           | <code>string</code>  | Configuración regional con la que se carga el SDK web. El valor predeterminado es `en_US`.                |


#### FacebookLoginResponse

| Propiedad                             | Tipo                                                        | Descripción                                          |
| -------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| **`accessToken`**                | <code><a href="#accesstoken">AccessToken</a> \| null</code> | Respuesta con el token, si la plataforma la devuelve. |
| **`recentlyGrantedPermissions`** | <code>string[]</code>                                       | Permisos concedidos durante este inicio de sesión.               |
| **`recentlyDeniedPermissions`**  | <code>string[]</code>                                       | Permisos denegados durante este inicio de sesión.                |


#### AccessToken

| Propiedad                      | Tipo                  | Descripción                                                                                                                              |
| ------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **`applicationId`**       | <code>string</code>   | ID de la aplicación de Meta que emitió el token.                                                                                               |
| **`declinedPermissions`** | <code>string[]</code> | Permisos que el usuario ha rechazado.                                                                                                        |
| **`expires`**             | <code>string</code>   | Fecha de caducidad del token en formato ISO 8601.                                                                                                          |
| **`isExpired`**           | <code>boolean</code>  | Indica si el token ha caducado.                                                                                                            |
| **`lastRefresh`**         | <code>string</code>   | Fecha de la última renovación del token en formato ISO 8601.                                                                                         |
| **`permissions`**         | <code>string[]</code> | Permisos concedidos al token.                                                                                                        |
| **`token`**               | <code>string</code>   | Cadena del token devuelto por la plataforma. Con Limited Login en iOS, es un token de autenticación OIDC (JWT) en lugar de un token de acceso a Graph API. |
| **`userId`**              | <code>string</code>   | ID del usuario de Facebook asociado al token.                                                                                              |


#### FacebookCurrentAccessTokenResponse

| Propiedad              | Tipo                                                        | Descripción                                                  |
| ----------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| **`accessToken`** | <code><a href="#accesstoken">AccessToken</a> \| null</code> | Respuesta con el token actual, si la plataforma la devuelve. |


### Alias de tipos


#### Partial

Convierte en opcionales todas las propiedades de T

<code>{
 [P in keyof T]?: T[P];
 }</code>


#### Record

Construye un tipo con un conjunto de propiedades K de tipo T

<code>{
 [P in K]: T;
 }</code>

</docgen-api>
