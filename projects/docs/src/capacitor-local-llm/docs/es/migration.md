---
title: "Migración"
sourceRevision: "797546168d7d52f3c5629004481f1eac86e55be46699566a1bc8b25142dc66dc"
---
# Migración

Se han descontinuado las API de compatibilidad de la versión 1. Se proporcionan instrucciones detalladas para la migración desde Ionic upstream. Guías relacionadas: [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability), [Chat](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat), [Gestión de errores](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors), [Configuración](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup).

## API de compatibilidad obsoletas

Las API de la versión 1 siguen disponibles, pero están obsoletas. En su lugar, usa los métodos explícitos de chat y disponibilidad:

| Obsoleto                                   | Sustitución                                        |
| -------------------------------------------- | -------------------------------------------------- |
| `systemAvailability()`                       | `getAvailability()`                                |
| `download()`                                 | `downloadModel()`                                  |
| `prompt()`                                   | `createChat()` + `generateText()` / `streamText()` |
| `endSession()`                               | `deleteChat()`                                     |
| `addListener('systemAvailabilityChange', …)` | `addListener('availabilityChange', …)`             |
| `warmup({ sessionId })`                      | `warmup({ chatId })`                               |

`systemAvailability()` y `systemAvailabilityChange` agrupan los estados detallados de `Availability` que se describen en [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability) para devolver uno de los cuatro valores originales de `LLMAvailability`: `available`, `unavailable`, `notready` o `downloadable`.

Por compatibilidad con versiones anteriores, si llamas a `prompt()` sin `sessionId` se sigue ejecutando una generación independiente.

## Migración desde la versión 1 del plugin original de Ionic

Para migrar a este fork tienes que adaptar el código. Cambia la dependencia y las importaciones a `@rdlabo/capacitor-local-llm`, usa `getAvailability()` y gestiona explícitamente el ciclo de vida con `createChat()`, `generateText()` y `deleteChat()`. Ten en cuenta los estados detallados y los códigos de error estables. Los requisitos mínimos son iOS 18.4 y Android API 29. Los puntos de entrada obsoletos de la versión 1 se conservan para facilitar la transición, incluidos los cuatro valores de disponibilidad originales.
