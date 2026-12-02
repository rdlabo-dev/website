---
title: "Autenticación"
sourceRevision: "876a29c09664c032c29acad5e4b1750831ef35bc8859978d94134a10822c3b50"
---
# Autenticación

Complete la [configuración](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration) antes de utilizar los métodos de autenticación.

## Comportamiento por plataforma

| Método                  | Android   | iOS                      | Web             |
| ----------------------- | --------- | ------------------------ | --------------- |
| `login`                 | Compatible | Limited Login de forma predeterminada | Compatible       |
| `logout`                | Compatible | Compatible                | Compatible       |
| `reauthorize`           | Compatible | Compatible                | Sin implementar |
| `getCurrentAccessToken` | Compatible | Token de Limited Login      | Compatible       |
| `getProfile`            | Compatible | Requiere un token de Graph   | Compatible       |

La opción de inicio de sesión `tracking` solo se aplica en iOS. Su valor predeterminado es `limited`. Con Limited Login, iOS devuelve un token de autenticación OIDC (JWT) en lugar de un token de acceso a Graph API. Actualmente el plugin tampoco devuelve el token de acceso a Graph obtenido con `tracking: 'enabled'`.

La opción `nonce` se utiliza en Android e iOS y se omite en la web. Pasa el nonce original: las implementaciones nativas calculan su hash antes de enviarlo al SDK de Facebook.

## Inicio de sesión

Solo solicite los permisos que su aplicación necesita. Llame a la función `login` desde una acción del usuario, como por ejemplo, al hacer clic en un botón.

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

const result = await FacebookLogin.login({
  permissions: ['email'],
});

if (result.accessToken) {
  console.log('Facebook login succeeded.');
} else {
  // La operación se canceló o la plataforma nativa no devolvió ningún token.
  console.log('Facebook login canceled or returned no token.');
}
```

No se debe registrar `accessToken.token`. En la web, el inicio de sesión falla si Facebook no devuelve un token válido. En Android e iOS, el inicio de sesión cancelado se resuelve sin necesidad de utilizar un token.

### Modo de seguimiento y nonce en iOS

```ts
const result = await FacebookLogin.login({
  permissions: ['email'],
  tracking: 'limited',
  nonce: crypto.randomUUID(),
});
```

Tu backend debe validar los tokens de Limited Login como tokens OIDC. No los trates como tokens de acceso a Graph API.

## Token actual

```ts
const result = await FacebookLogin.getCurrentAccessToken();

if (result.accessToken) {
  console.log('Current Facebook token is available.', {
    isExpired: result.accessToken.isExpired,
    permissions: result.accessToken.permissions,
  });
}
```

Las plataformas nativas resuelven el problema sin necesidad de utilizar tokens, cuando se cierra la sesión de usuario. En cambio, la web rechaza las solicitudes cuando no existe una sesión conectada a Facebook.

## Campos del perfil

```ts
const profile = await FacebookLogin.getProfile<{
  id: string;
  email?: string;
}>({ fields: ['id', 'email'] });
```

Los campos deben estar permitidos para tu aplicación de Meta y autorizados por el usuario. El objeto devuelto contiene únicamente los campos que devuelva Graph API. En iOS se necesita un token de acceso a Graph. El token predeterminado de Limited Login no sirve para esta consulta.

## Volver a autorizar el acceso a los datos

La renovación de la autorización solo está disponible en Android e iOS.

```ts
const result = await FacebookLogin.reauthorize();

if (result.accessToken) {
  console.log('Data access was renewed.');
}
```

## Cerrar sesión

```ts
await FacebookLogin.logout();
```

Al cerrar la sesión se borra la sesión de Facebook que gestiona el SDK de la plataforma.
