---
title: "Migración"
sourceRevision: "9e3e7ddbb0bc8eba0b9220cfc682dfe62545a016605422c8bdb4d923d2d46b00"
---
# Migración

A partir de la versión `0.12.0`, `@rdlabo/workers-hono-kit/business-time` es una versión obsoleta de este paquete. Es recomendable instalar directamente `@rdlabo/workers-timezone` y cambiar la ruta de importación. Los nombres de las funciones existentes siguen estando disponibles; el nuevo código puede utilizar `toLocalDateTime`, `localDateTimeToInstant`, y los otros nombres neutros en cuanto a la zona horaria, que se encuentran en la [API](https://docs.rdlabo.dev/projects/workers-timezone/docs/api).

## Cambios de comportamiento

El valor predeterminado sigue siendo `Asia/Tokyo`, pero la compatibilidad no resulta idéntica en todos los casos.

- La conversión utiliza los desfases históricos de IANA en lugar de un desfase fijo de `+09:00`. Por ello, las fechas históricas de Tokio pueden producir resultados distintos.
- Los valores de solo fecha no válidos se normalizan a `null`. Construir una fecha y hora no válida lanza `RangeError` en lugar de trasladar la fecha al mes siguiente.
- Se debe elegir la ocurrencia anterior cuando haya superposiciones entre DST. Se omiten los relojes de pared y las fechas completamente omitidas. Se utiliza el pronombre “tú” para dirigirse al desarrollador.

Trate estos cambios como cambios que afectan negativamente el funcionamiento del sistema cuando se migra desde la implementación anterior con offset fijo. Pruebe las fechas históricas y los límites de validación antes de la implementación. La importación de compatibilidad comparte el mismo módulo subyacente; no se trata de una configuración separada para zonas horarias.
