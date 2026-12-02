---
title: "Disponibilidad y comportamiento por plataforma"
sourceRevision: "3f2099b8e00f4bb36f67c2fd694e6dbaa4eb862d346bd9b8a01a677f1373f54e"
---
# Disponibilidad y comportamiento por plataforma

Cómo interpretar los estados de [`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) y el comportamiento en cada plataforma. Guías relacionadas: [Configuración](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup), [Modelo alternativo en Android](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback), [Chat](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat), [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images) y [Eventos](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/events).

## Disponibilidad

[`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) devuelve un valor de `status` que indica la disponibilidad del modelo:

| Estado                | Significado                                                                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `available`           | El modelo de texto está listo para generar.                                                                                                                                                   |
| `device-not-eligible` | El dispositivo o la versión del sistema operativo no admite el modelo de texto local. iOS indica este motivo de forma explícita. El estado `FeatureStatus.UNAVAILABLE` de Android no especifica el motivo y se traduce en `unavailable`. |
| `not-enabled`         | El dispositivo soporta la inteligencia artificial dentro del mismo, pero el usuario no la ha activado (por ejemplo, Apple Intelligence está desactivada). Este problema se reporta principalmente en iOS.                                                             |
| `downloadable`        | El modelo se puede descargar (Android).                                                                                                                                                    |
| `downloading`         | Se está descargando un modelo (Android).                                                                                                                                                |
| `not-ready`           | El modelo está presente, pero aún se está inicializando.                                                                                                                                               |
| `unavailable`         | El modelo no está disponible por otro motivo.                                                                                                                                              |

Suscríbase a `availabilityChange` (o al alias obsoleto `systemAvailabilityChange`) para recibir actualizaciones mientras los escuchadores estén registrados. En Android, el plugin realiza consultas periódicamente mientras los escuchadores están activos.

Los métodos obsoletos `systemAvailability()` y `systemAvailabilityChange` reúnen los estados detallados en los cuatro valores originales: `available`, `unavailable`, `notready` y `downloadable`. Los valores `downloading` y `not-ready` se asignan al valor `notready`. Los valores `device-not-eligible`, `not-enabled` y `unavailable` se asignan al valor `unavailable`.

## Comportamiento por plataforma

### iOS

- **El LLM de texto requiere iOS 26 y Apple Intelligence.** En versiones anteriores a iOS 26 se devuelve `device-not-eligible`. Solo algunos modelos de iPhone (iPhone 15 Pro o posterior) y de iPad admiten Apple Intelligence. [Más información](https://www.apple.com/apple-intelligence/).
- **Los chats usan el historial nativo de Foundation Models.** El estado de la conversación se conserva en `LanguageModelSession`. Antes de generar texto, el plugin aplica un límite conservador de caracteres basado en el `contextSize` nativo del modelo. Incluye las instrucciones, el mensaje actual y el espacio reservado para la respuesta. Si se supera algún límite, elimina los turnos completos de pregunta y respuesta más antiguos, conserva las instrucciones y vuelve a crear la sesión.
- **`warmup({ chatId, promptPrefix })` precarga un chat específico** creado con `createChat()`.
- **`cancelGeneration()` cancela la `Task` en curso** del chat. La promesa de `streamText()` o `generateText()` se rechaza con `LOCAL_LLM_GENERATION_CANCELLED`. El texto que ya se haya enviado mediante `textChunk` permanece en la interfaz.
- Consulta [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images) para obtener más información sobre el **análisis y la generación de imágenes**.

### Android

- **El plugin conserva en memoria un historial estructurado de la conversación.** Cada chat almacena los turnos de usuario y asistente y los recorta según `history.maxMessages` (valor predeterminado: **20**) y `history.maxCharacters` (valor predeterminado: **12000**). A continuación, Gemini Nano utiliza `countTokens()` de ML Kit para ajustar los turnos al contexto disponible. Como la versión 0.16.1 de LiteRT-LM no tiene una API estable para contar tokens, utiliza una estimación conservadora de un carácter por token y reserva espacio para el mensaje y las imágenes. Ambas implementaciones descartan los turnos completos más antiguos. Las instrucciones del sistema se almacenan aparte y nunca se recortan. El historial se pierde al reiniciar la aplicación.
- **`warmup()` precarga el modelo de forma global** e ignora `chatId` y `promptPrefix`.
- **`cancelGeneration()` es una solución de mejor a mejor.** Cancela la coroutina del plugin; es posible que ML Kit ya haya emitido algún resultado parcial antes de que se complete el cancelamiento. La promesa rechaza el resultado con el valor `LOCAL_LLM_GENERATION_CANCELLED` cuando se produce el cancelamiento.
- **Los valores de `GenerationOptions` no admitidos se rechazan** con `LOCAL_LLM_INVALID_OPTIONS`. No se ajustan silenciosamente al intervalo permitido. `maxOutputTokens` debe estar en el intervalo `1..min(device token limit, 4096)`. Si se omite, el valor predeterminado del plugin es **256**.
- **Las operaciones del modelo nativo se ejecutan de forma secuencial.** El mutex del plugin protege la generación de Gemini Nano y LiteRT-LM, así como la configuración de fallback, el proceso de calentamiento, la descarga de datos y el cierre de los procesos. Por lo tanto, las generaciones concurrente en diferentes chatas se encadenan entre sí.
- **No todos los dispositivos API 29+ son compatibles con el Gemini Nano.** El dispositivo debe tener una pila de inteligencia artificial compatible en su propio equipo. [Más información aquí](https://developers.google.com/ml-kit/genai#device-support).
- **Las aplicaciones pueden configurar explícitamente un modelo alternativo LiteRT-LM** cuando Gemini Nano no esté disponible. Una vez finalizada la inicialización, `getAvailability()` devuelve `available`. Consulta el [modelo alternativo para Android](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback).
- En [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images) se explica cómo se selecciona el backend de **análisis de imágenes**.
- **Los modelos locales no están disponibles mientras la aplicación está en segundo plano.** Las solicitudes de inferencia realizadas en segundo plano fallan.
- **AICore impone cuotas de inferencia por aplicación.** Las solicitudes excesivas pueden causar errores relacionados con las cuotas, ya que el SDK subyacente no puede manejarlas. Se recomienda utilizar un método de retraso exponencial en las solicitudes.

### Web (Chrome)

La disponibilidad del modelo de texto se corresponde directamente con los estados `available`, `downloadable`, `downloading` y `unavailable` de Chrome. Si falta la API, se devuelve `unavailable`. Los eventos de disponibilidad reflejan los cambios observados cuando el plugin consulta el estado, crea una sesión o descarga el modelo. No hay sondeos periódicos en segundo plano. El análisis de imágenes devuelve actualmente `unavailable`. Consulta [Web](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web) para ver la configuración, los métodos admitidos y los controles de generación.
