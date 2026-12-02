---
title: "Primeros pasos"
sourceRevision: "7ddab3baad7d1397670e02d7421025a93a0483102b2ed14a1c6ce28d2f0ec543"
---
# @rdlabo/workers-timezone

Utilidades de calendario y hora local que tienen en cuenta la zona horaria en Cloudflare Workers. Workers trabaja con instantes en UTC. Este paquete permite seleccionar una zona IANA una vez por entorno aislado y tiene en cuenta el horario de verano (DST) al convertir entre instantes y fechas locales.

Intenten la [demostración de conversión](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart). Recomendamos utilizar la biblioteca junto con [las verificaciones de ESLint](https://docs.rdlabo.dev/projects/workers-timezone/docs/eslint) para detectar el uso implícito de la zona horaria.

## Instalación

```sh
npm install @rdlabo/workers-timezone
```

## Inicio rápido

```ts
import { TIME_ZONES, initializeTimezone, localDateTimeToInstant, toLocalDateTime } from '@rdlabo/workers-timezone';

initializeTimezone({ timeZone: TIME_ZONES.NEW_YORK });

toLocalDateTime(new Date('2026-07-01T13:00:00Z'));
// '2026-07-01 09:00:00'

localDateTimeToInstant('2026-07-01', '09:00:00');
// 2026-07-01T13:00:00.000Z
```

Inicialice la configuración una sola vez durante la evaluación del módulo, pero nunca por cada solicitud o inquilino. El valor predeterminado no inicializado es `Asia/Tokyo`; se debe especificar un huso horario para que las conversiones se realicen de manera específica para el usuario.

## Documentación

- [Zonas horarias y fechas del calendario](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones): configuración, horario de verano (DST) y límites de la capa de base de datos.
- [API](https://docs.rdlabo.dev/projects/workers-timezone/docs/api) — conversiones, operaciones de calendario, tipos de datos y nombres de compatibilidad.
- [Migración](https://docs.rdlabo.dev/projects/workers-timezone/docs/migration) — se trata del paso de los cambios en el kit y en el comportamiento del producto.

Estos guías describen esta revisión de la fuente. Utilice la etiqueta de lanzamiento correspondiente para obtener la versión instalada.

<!-- rdlabo-docs-omit -->

## Desarrollo

```sh
npm install
npm run typecheck
npm test
npm run build
```

## Licencia

MIT

<!-- /rdlabo-docs-omit -->
