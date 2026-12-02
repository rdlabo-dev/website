---
title: "API"
sourceRevision: "c85b743c3cb08458ae4bb74a8ec71e381931fde215c8d549953d641db079f6e8"
---
* [`initialize(...)`](#initialize)
* [`login(...)`](#login)
* [`logout()`](#logout)
* [`reauthorize()`](#reauthorize)
* [`getCurrentAccessToken()`](#getcurrentaccesstoken)
* [`getProfile(...)`](#getprofile)
* [`logEvent(...)`](#logevent)
* [`setAutoLogAppEventsEnabled(...)`](#setautologappeventsenabled)
* [`setAdvertiserTrackingEnabled(...)`](#setadvertisertrackingenabled)
* [`setAdvertiserIDCollectionEnabled(...)`](#setadvertiseridcollectionenabled)
* [Interfaces](#interfaces)
* [Alias de tipos](#type-aliases)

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
