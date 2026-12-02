---
title: "Zonas horarias y fechas del calendario"
sourceRevision: "dfd7bad05cce7cbbc2fc1b0ffb41741965c46545acfb777146249fcfd11e9784"
---
# Zonas horarias y fechas del calendario

Un `Date` de JavaScript representa un instante específico. Un `BusinessDate` es una cadena de formato de calendario, como `2026-07-01`; un `BusinessDateTime` es una hora local, como `2026-07-01 09:00:00`. Ninguna de estas cadenas contiene la zona horaria. Se debe utilizar una zona horaria IANA explícita al convertir de nuevo a un instante.

## Configuración

`initializeTimezone({ timeZone })` establece el tiempo regional predeterminado para una instancia del módulo. Es seguro repetir el mismo tiempo regional; sin embargo, cambiarlo puede causar problemas. Se debe configurar durante la evaluación del módulo, utilizando ajustes estáticos aplicables a todo el sistema. Sin inicialización, el tiempo regional predeterminado es `Asia/Tokyo`.

Para las configuraciones específicas de los solicitantes, inquilinos o usuarios, se debe indicar un huso horario, sin modificar el valor predeterminado.

```ts
import { toLocalDateTime, localDateTimeToInstant } from '@rdlabo/workers-timezone';

const wallClock = toLocalDateTime(new Date('2026-07-01T13:00:00Z'), 'America/New_York');
// '2026-07-01 09:00:00'
const instant = localDateTimeToInstant('2026-07-01', '09:00:00', 'America/New_York');
// 2026-07-01T13:00:00.000Z
```

`TIME_ZONES` proporciona valores comunes para el autocompletado, pero no una lista exhaustiva de permitidos. Otros IDs de IANA compatibles con la ejecución `Intl` de Workers son aceptados y validados durante la ejecución.

## Cambios de horario de verano

- Si una hora local se repite, se elige el primer instante.
- Una hora local inexistente lanza `RangeError`.
- `startOfDay` y `endOfDay` devuelven el primer y el último segundo entero representable del día, incluso cuando se omite la medianoche o se repite la última hora del reloj local. Si se omite la fecha por completo, se lanza una excepción.
- `addDays` cambia la fecha del calendario. No desplaza un instante un número fijo de milisegundos: un día local puede tener una duración distinta de 24 horas. `endOfDay` no es un límite superior inclusivo con precisión de milisegundos.

La construcción del calendario no es válida; en lugar de aceptar el rollover de fechas en JavaScript, `normalizeBusinessDate` devuelve `null` para entradas de fechas no válidas.

## Interacción con la base de datos

Este paquete no configura MySQL. `@rdlabo/workers-mysql` cuenta con ayudas independientes para la hora `+09:00`; cambiar la zona horaria del negocio aquí no afecta a dichas ayudas, a las opciones de mysql2, ni al horario de la sesión de MySQL. Mantenga separado el almacenamiento instantáneo y la conversión del calendario para el usuario.

Véase [API](https://docs.rdlabo.dev/projects/workers-timezone/docs/api) y [Migración](https://docs.rdlabo.dev/projects/workers-timezone/docs/migration).
