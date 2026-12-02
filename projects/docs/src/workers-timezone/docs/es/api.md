---
title: "API"
sourceRevision: "f6b7caf6a607dc107b7a26eb06d78c37f498b5264be72305788972c1ee1bf6a7"
---
# API

Todas las exportaciones a continuación provienen de `@rdlabo/workers-timezone`. `timeZone?` utiliza el valor predeterminado inicial, o `Asia/Tokyo`, antes de la inicialización. Para más información sobre errores y el comportamiento del DST, consulte [Timezones](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones).

## Configuración

#### `function` initializeTimezone

`initializeTimezone(config: TimezoneConfig): Readonly<TimezoneConfig>` establece el valor predeterminado una sola vez.

#### `function` getTimezoneConfig

`getTimezoneConfig(): Readonly<TimezoneConfig>` devuelve la configuración activa.

## Conversiones

#### `function` toLocalDate

`toLocalDate(instant: Date, timeZone?: TimeZone): BusinessDate` devuelve `YYYY-MM-DD`.

#### `function` toLocalDateTime

`toLocalDateTime(instant: Date, timeZone?: TimeZone): BusinessDateTime` devuelve `YYYY-MM-DD HH:mm:ss`.

#### `function` localDateTimeToInstant

`localDateTimeToInstant(date: BusinessDate, time: string, timeZone?: TimeZone): Date` convierte una fecha local en una fecha instantánea. El tiempo puede indicarse en formato `H:mm` o `HH:mm`, opcionalmente con segundos.

#### `function` startOfDay

`startOfDay(date: BusinessDate, timeZone?: TimeZone): Date` devuelve el primer instante del día.

#### `function` endOfDay

`endOfDay(date: BusinessDate, timeZone?: TimeZone): Date` devuelve su segundo entero final.

#### `function` addDays

`addDays(date: BusinessDate, days: number): BusinessDate` suma un número entero de días del calendario.

## Utilidades adicionales de calendario

`today(reference?: Date, timeZone?: TimeZone)` devuelve una fecha del calendario. `normalizeBusinessDate(value: string | Date | null | undefined, timeZone?: TimeZone)` devuelve una fecha del calendario o `null`. Para entradas que representan instantes, utiliza preferentemente cadenas ISO con un desfase explícito. `formatBusinessDateTime(instant, pattern?, timeZone?)` admite los elementos de formato `YYYY`, `MM`, `DD`, `hh`, `mm`, `ss` y `S`. El valor de `DEFAULT_BUSINESS_DATETIME_PATTERN` es `YYYY-MM-DDThh:mm:ss`. `parseBusinessDateTime(value: BusinessDateTime, timeZone?: TimeZone): Date` interpreta un valor local con formato `YYYY-MM-DD HH:mm:ss` y también admite `T` como separador. `ageOnBusinessDate(birthDate: BusinessDate, asOfDate?: BusinessDate): number` calcula la edad en años cumplidos y utiliza `today()` como fecha de referencia predeterminada.

## Tipos y constantes

`TIME_ZONES` contiene los IDs comunes de IANA. `TimeZone` también acepta otras cadenas de texto compatibles con IANA. `TimezoneConfig` contiene `timeZone`. `BusinessDate` y `BusinessDateTime` son alias de cadena, no validadores en tiempo de ejecución. `BusinessTimeZone` y `BusinessTimeConfig` son alias de tipos de compatibilidad. `BUSINESS_TIMEZONE` es el descriptor tradicional de Tokio, no la zona horaria configurada actualmente.

La compatibilidad con las exportaciones incluye las siguientes funciones: `toBusinessDate`, `toBusinessDateTime`, `businessDateTimeInstant`, `startOfBusinessDay`, `endOfBusinessDay`, y `addBusinessDays`. Estas funciones son alias de las funciones correspondientes mencionadas anteriormente. Además, `BUSINESS_TIME_ZONES`, `initializeBusinessTime`, y `getBusinessTimeConfig` son alias de las constantes relacionadas con las zonas horarias y las funciones de configuración.
