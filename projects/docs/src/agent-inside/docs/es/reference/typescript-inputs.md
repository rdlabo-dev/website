---
title: "Referencia de la API de entrada y salida (TypeScript)"
sourceRevision: 341440307a0d2094814452c55ab4adab8e3c914c1a2fa25d8efae5ec0bc3d2cf
---

## Respuestas no válidas y aprobación pendiente

Si el [estado del resultado](typescript-agent.md#result) es `completed`, lee la respuesta de `output`. Si es `pending`, muestra la propuesta y espera la decisión del usuario.

Si la respuesta no cumple el esquema, el SDK reintenta una vez dentro del presupuesto restante y solicita solo una respuesta. Nunca guarda respuestas no válidas. Una estructura válida no garantiza la exactitud de los datos. Usa el comprobante del servicio para confirmar un cambio de reserva.

## Campos de los adjuntos

Pasa un array de valores `File` u objetos con las siguientes propiedades en `files`. Consulta el [ejemplo de foto y menú](../typescript/agent.md#attach-images-and-pdfs).

| Campo | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `mediaType` | string | Sí | — | Tipo MIME. |
| `data` | Uint8Array | Sí | — | Contenido del archivo. |
| `filename` | string | No | `File.name` para archivos | No puede estar en blanco si se incluye. |

## Comprobar los formatos admitidos antes del envío

Limita el número, tamaño y contenido de los archivos en la aplicación antes de llamar al SDK. Comprueba que tanto el modelo como el revisor admitan todos los formatos. Si AI SDK advierte de una función no admitida al enviar adjuntos, el turno se detiene porque podría faltar algún archivo.

## Qué se conserva en la conversación

El SDK envía los archivos en cada llamada de generación y revisión del turno. El hilo guarda la conversación, que puede incluir detalles deducidos de los archivos. Reenvía los archivos cuando hagan falta, ya que el SDK no guarda los adjuntos. El endpoint de chat JSON solo acepta texto.
