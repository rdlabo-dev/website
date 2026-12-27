---
title: "Referencia de la API de entrada y salida (TypeScript)"
sourceRevision: a4075e47da1d34f0ae16ca5b18a43d1b8a4d9db397e75fd5eaf3bdb9db98ae42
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

Limita la cantidad, el tamaño y el contenido de los archivos en la aplicación antes de llamar al SDK. Comprueba que todos los modelos que puedan recibir los archivos admitan sus formatos, incluidos los tres niveles si usas [enrutamiento](typescript-models.md#route-questions-by-difficulty). Si al enviar adjuntos AI SDK advierte de una función no compatible, el turno se detiene porque podría faltar un archivo.

## Qué se conserva en la conversación

El SDK envía los archivos con cada solicitud al modelo que propone llamadas o redacta la respuesta. La clasificación y la compresión del historial no reciben archivos. El hilo almacena la conversación, que puede incluir detalles deducidos de los archivos. Vuelve a enviarlos cuando sean necesarios, ya que el SDK no guarda los adjuntos. El endpoint JSON de chat solo acepta texto.
