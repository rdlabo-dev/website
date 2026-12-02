---
title: "no-implicit-timezone"
sourceRevision: "189b0a9b9a800d20239c75d63a7d48697dd9bb6310ff32df867340e66d49bc4e"
---
# @rdlabo/rules/no-implicit-timezone

> Evite el comportamiento implícito relacionado con el horario del host durante el proceso de análisis de fechas, su construcción, acceso y formateo en el idioma internacional.

Cloudflare Workers utiliza el UTC como la zona horaria local del host. Por lo tanto, el código que parece utilizar la zona horaria local del servidor puede cambiar las fechas del calendario o los valores de la hora después de la migración. Esta regla evita que dichas operaciones se realicen fuera del límite especificado por el UTC o la zona horaria IANA.

## Detalles de la regla

Una regla abarca las posibles formas de evasión comunes. Por lo tanto, las aplicaciones no necesitan descubrir ni configurar un conjunto de reglas relacionadas con fechas.

| Operación señalada                                                       | Alternativa                                                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `new Date(year, month, ...)`                                             | `Date.UTC(...)` para UTC o una conversión de hora local que tenga en cuenta la zona horaria                       |
| Llamada a `Date()` como función                                                        | Crea un instante y dale un formato explícito                                               |
| Getters y setters locales, como `getDate()` y `setHours()`               | Una conversión de zona horaria o la API `getUTC*`/`setUTC*` correspondiente si se desea UTC |
| `toString()`, `toDateString()`, `toTimeString()`                         | Formato explícito                                                                      |
| `Intl.DateTimeFormat` o `Date#toLocale*` sin una zona `timeZone` explícita | Añade `{ timeZone: '...' }` u otra opción explícita de zona horaria                            |
| Literales de fecha y hora de estilo ISO sin `Z` ni `±HH:mm`                      | Añade un desfase o interpreta el valor como hora local en una zona horaria                              |

Las métricas `toISOString()`, `toJSON()`, `getTime()`, `valueOf()`, así como los métodos relacionados con el horario UTC, son aceptables. También son permitidas las cadenas de texto de tipo `YYYY-MM-DD`, que representan únicamente fechas. La métrica `toISOString()` es la representación correcta para muchos contratos instantáneos. Además, esta métrica no está prohibida intencionalmente.

Se requiere análisis con información de tipos. La regla comprueba que el receptor del método sea el tipo integrado `Date` para evitar señalar objetos ajenos con métodos como `getDate()`. El análisis estático no cubre `any`, `unknown`, opciones dinámicas de Intl (incluido un `timeZone` dinámico), expansiones entre los dos primeros argumentos de `Intl.DateTimeFormat` o `Date#toLocale*` que impidan determinar la posición de las opciones, cadenas de fecha dinámicas, métodos desestructurados ni argumentos expandidos del constructor Date. Si la expansión aparece después de un argumento de opciones fijo, sí se comprueba. Se acepta una cadena `timeZone` estática y no vacía. Se señalan las opciones ausentes, las opciones `null` y el `undefined` global sin redefinir cuando se usa como opciones o como valor de `timeZone`.

La comprobación de cadenas abarca literales `YYYY-MM-DD[T ]HH:mm[:ss[.fraction]]` con estructura similar a la de ISO. Detecta cuando falta el desfase horario. No valida el calendario ni cualquier cadena de fecha.

## Ejemplos

### Incorrecto

```ts
const local = new Date(2026, 0, 2, 9, 0);
const day = instant.getDate();
const label = instant.toLocaleString('ja-JP');
const parsed = new Date('2026-01-02T09:00:00');
```

### Correcto

```ts
const instant = new Date('2026-01-02T00:00:00Z');
const epoch = instant.getTime();
const iso = instant.toISOString();
const utcDay = instant.getUTCDate();
const label = instant.toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
```

Para `@rdlabo/workers-timezone`, se recomienda utilizar `toLocalDate`, `toLocalDateTime` y `localDateTimeToInstant` en los límites del calendario empresarial.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-implicit-timezone.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-implicit-timezone.ts)
