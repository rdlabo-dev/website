---
title: "Eventos"
sourceRevision: "67a8c132bc7208d7aaf6fe34239fd3d14fd67bd58f3b9baaaeaed5c0ab71c931"
---
# Eventos

Eventos relacionados con la disponibilidad del contenido, el progreso de la descarga, los fragmentos de datos transmitidos en streaming, y el ciclo de vida del contenido generado. Guías relacionadas: [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability), [Chat](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat), [Configuración](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup), [Manejo de errores](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors).

| Evento                   | Descripción                                                                                                                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `availabilityChange`    | Se emite cuando cambia la disponibilidad del modelo de texto y hay listeners registrados.                                                                                                                                     |
| `downloadProgress`      | Se emite durante `downloadModel()` en Android. Los eventos intermedios pueden contener únicamente `downloadedBytes` porque ML Kit no expone el tamaño total en bytes. Cuando se conoce el progreso, `progress` vale `0` al principio y `1` al finalizar. |
| `textChunk`             | Se emite durante `streamText()` con cada nuevo fragmento de texto correspondiente a `chatId` y `generationId`.                                                                                                                  |
| `generationStateChange` | Las generaciones de texto aceptadas emiten primero `started` y después `completed`, `cancelled` o `failed`. Los eventos finales de error incluyen un `errorCode` estable.                                                            |

Para eliminar los listeners, usa `PluginListenerHandle.remove()` en el objeto devuelto o llama a `removeAllListeners()`.

En la web, `downloadProgress.progress` proviene del progreso de descarga normalizado de Chrome (0–1). Los conteos de bytes se omiten. Los eventos de disponibilidad reflejan los cambios observados durante las comprobaciones de disponibilidad del plugin y durante la creación/descarga de la sesión. Los eventos relacionados con la transmisión y el ciclo de vida de la generación de datos utilizan el mismo contrato que el de los componentes nativos.
