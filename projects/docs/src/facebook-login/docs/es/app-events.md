---
title: "App Events"
sourceRevision: "92118b9740e77979d9542bc5f63c871412067c2e3887dbc762ef4fdbca28468c"
---
# App Events

Complete la [configuración](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration) antes de registrar los eventos de la aplicación de Facebook.

## Comportamiento por plataforma

| Método                             | Android                 | iOS       | Web       |
| ---------------------------------- | ----------------------- | --------- | --------- |
| `logEvent`                         | Compatible               | Compatible | Compatible |
| `setAutoLogAppEventsEnabled`       | La Promise permanece pendiente | Compatible | Sin efecto     |
| `setAdvertiserTrackingEnabled`     | Sin implementar         | Compatible | Sin efecto     |
| `setAdvertiserIDCollectionEnabled` | La Promise permanece pendiente | Compatible | Sin efecto     |

## Registra un evento

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

await FacebookLogin.logEvent({
  eventName: 'completed_tutorial',
  parameters: {
    content_name: 'Getting Started',
    step: 3,
  },
});
```

Los valores de los parámetros deben ser cadenas de texto o números. Otros tipos de valores no forman parte de la API pública y son ignorados por las implementaciones nativas.

## Eventos automáticos y configuración del anunciante

En iOS puedes esperar a que se apliquen estos ajustes:

```ts
await FacebookLogin.setAutoLogAppEventsEnabled({ enabled: true });
await FacebookLogin.setAdvertiserIDCollectionEnabled({ enabled: true });
await FacebookLogin.setAdvertiserTrackingEnabled({ enabled: true });
```

Si tu aplicación iOS lo requiere, solicita por separado el permiso de App Tracking Transparency antes de habilitar el seguimiento publicitario.

En Android, las propiedades `setAutoLogAppEventsEnabled` y `setAdvertiserIDCollectionEnabled` aplican el valor solicitado. Sin embargo, las promesas que devuelven estos métodos aún están pendientes de ejecución. El método `setAdvertiserTrackingEnabled` no está implementado en Android. Los tres métodos no tienen ningún efecto en la versión web de la aplicación.
