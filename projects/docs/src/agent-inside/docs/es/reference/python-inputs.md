---
title: "Referencia de la API de entrada y salida (Python)"
sourceRevision: 10a00d12625af7c2bce44774a637bf67da73f7be362b3df9ec2531820b27a21f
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

Limita el número, tamaño y contenido de los archivos en la aplicación antes de llamar al SDK. Comprueba que tanto el modelo como el revisor admitan todos los formatos. El adaptador de Chat Completions envía imágenes y archivos WAV, MP3 y PDF en línea. El adaptador de Google incluye los bytes en la solicitud. También se aplican los límites del proveedor.

## Qué se conserva en la conversación

El SDK envía los archivos en cada llamada de generación y revisión del turno. El hilo guarda la conversación, que puede incluir detalles deducidos de los archivos. Reenvía los archivos cuando hagan falta, ya que el SDK no guarda los adjuntos. El endpoint de chat JSON solo acepta texto.
