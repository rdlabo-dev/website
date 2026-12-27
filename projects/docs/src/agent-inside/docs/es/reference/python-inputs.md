---
title: "Referencia de la API de entrada y salida (Python)"
sourceRevision: 093b814748a58fa54d57f58f658a2f51f44c72a6ab383e15faf10540b31d9ea0
---

## Respuestas no válidas y aprobación pendiente

Comprueba si hay una [aprobación pendiente](python-agent.md#result) antes de usar la respuesta. Si no es válida, se reintenta una vez solo la respuesta con el presupuesto restante. Las respuestas no válidas nunca se guardan. Una estructura válida no garantiza la exactitud de los datos. Los comprobantes proceden directamente del servicio sin otra generación.

## Campos de los adjuntos

Cada diccionario [`Attachment`](../reference/python.md#attachment) admite estos campos.

| Campo | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `media_type` | string | Sí | — | Tipo MIME. |
| `data` | bytes | Sí | — | Contenido del archivo. |
| `filename` | string | No | Ninguno | No puede estar en blanco si se incluye. |

## Comprobar los formatos admitidos antes del envío

Limita la cantidad, el tamaño y el contenido de los archivos en la aplicación antes de llamar al SDK. Comprueba que todos los modelos que puedan recibir los archivos admitan sus formatos, incluidos los tres niveles si usas [enrutamiento](python-models.md#route-questions-by-difficulty). El adaptador de Chat Completions incluye imágenes y archivos WAV, MP3 y PDF en la propia solicitud. El adaptador de Google envía los bytes en la solicitud. También se aplican los límites del proveedor.

## Qué se conserva en la conversación

El SDK envía los archivos con cada solicitud al modelo que propone llamadas o redacta la respuesta. La clasificación y la compresión del historial no reciben archivos. El hilo almacena la conversación, que puede incluir detalles deducidos de los archivos. Vuelve a enviarlos cuando sean necesarios, ya que el SDK no guarda los adjuntos. El endpoint JSON de chat solo acepta texto.
