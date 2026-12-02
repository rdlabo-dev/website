---
title: "Drizzle y las fechas"
sourceRevision: "7e4a3e16ce927a27d41a8c6675fd9257c96bafc29feb868469261c8d8ed0b4e4"
---
# Drizzle y las fechas

Instale `drizzle-orm` al importar los archivos `/drizzle` o `/testing`. Es una opción, ya que la aplicación y sus esquemas utilizan la misma identidad de tipo Drizzle. Es importante mantenerlo resuelto en una sola copia, especialmente cuando se utilizan enlaces de paquetes locales. La importación raíz no carga Drizzle.

La aplicación define el esquema y crea el ORM. `DRIZZLE_ORM_OPTIONS` proporciona `casing: 'snake_case'` y `workersDrizzleConfig` aplica el mismo ajuste a la configuración de Drizzle Kit. Antes de cambiar la convención de nombres de un esquema existente, revisa el SQL generado.

## Configuración predeterminada de la conexión

`hyperdriveConnectionOptions` establece `disableEval: true`, `decimalNumbers: true` y `timezone: '+09:00'`. `createHyperdriveDatabase` acepta modificaciones en `connectionOptions`. Se debe mantener la desactivación de la evaluación para Workers. La conversión de números DECIMAL puede perder precisión; por lo tanto, se debe utilizar `decimalNumbers: false` y manejar cadenas de texto cuando se requieran valores decimales exactos.

## La zona fija JST forma parte del contrato de almacenamiento

El valor de `MYSQL_TIMEZONE` está fijado en `+09:00`, independientemente de la configuración de `@rdlabo/workers-timezone` y de los cambios históricos de desfase horario registrados por IANA. Determina cómo convierte mysql2 los valores `Date` de JavaScript. La variable de sesión `time_zone` de MySQL se configura por separado. Los valores `CURRENT_TIMESTAMP` generados en el servidor usan la zona horaria de la sesión, así que comprueba que esta se ajuste a las convenciones de almacenamiento de tu aplicación.

`jstTimestamp` y `jstDatetime` proporcionan tipos de columnas de fecha. `jstDate` normaliza las entradas de tipo DATE mediante `toJstDate`. Estos componentes no configuran el servidor ni automatizan el almacenamiento de datos en diferentes zonas horarias. En las implementaciones que no utilizan JST, es recomendable elegir columnas y comportamientos de conexión adecuados, en lugar de asumir que estos componentes siguen la zona horaria del negocio.

La función `toJstDate` pasa una cadena de formato `YYYY-MM-DD` ya formateada, sin validar la fecha en sí. Es necesario validar la entrada del usuario por separado; esto no es equivalente al proceso más estricto de `normalizeBusinessDate` para las zonas horarias.

Para indicar los timestamps de actualización, `jstOnUpdateNow(fsp?)` proporciona la expresión SQL utilizada con `.$onUpdateFn(() => jstOnUpdateNow(6))`. Revisar tanto las migraciones generadas como la zona horaria del servidor.

Véase [Runtime](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime), [Tooling](https://docs.rdlabo.dev/projects/workers-mysql/docs/tooling) y [API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api).
