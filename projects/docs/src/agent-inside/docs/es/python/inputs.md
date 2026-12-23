---
title: "Entradas y salidas · Python"
sourceRevision: bf65465766a762f6453ab516a7113f93a7ace759b4717b325974ff1b7091bc92
---

Pasa `files` u `output` a `agent.run` para un turno. En el [ejemplo de chat](agent.md), sustituye la primera llamada a `agent.run` y su bloque de impresión dentro de `async with AsyncOpenAI() as client:`. Mantén el cliente abierto mientras esperas cada llamada.

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Pasa una lista ordenada de diccionarios [Attachment](../reference/python.md#attachment). Los proveedores personalizados reciben los mismos campos. Chat Completions usa los nombres de archivo para los PDF. Google los recibe como nombres para mostrar.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `media_type` | string | Sí | — | Tipo MIME. |
| `data` | bytes | Sí | — | Contenido del archivo. |
| `filename` | string | No | Ninguno | No puede estar en blanco si se incluye. |

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
])
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Verifica que modelo y revisor admitan cada formato. El adaptador de Chat Completions envía imágenes, WAV, MP3 y PDF. El de Google incluye los bytes directamente en la solicitud. Siguen vigentes los límites del proveedor.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

<a id="request-a-typed-reply"></a>

## output

Usa `output` para definir la estructura de la respuesta final. El esquema de salida de una herramienta se aplica a los datos que devuelve el servicio. Para admitir más modelos, exige todos los campos y prohíbe campos adicionales.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if isinstance(answer.output, Seats):
    print(answer.output.count)
```

Puedes combinar `files` y `output`. Comprueba si hay aprobaciones pendientes antes de usar la respuesta. Si una respuesta no es válida, se permite un único reintento solo para responder dentro del presupuesto restante. Las respuestas no válidas nunca se guardan. Una estructura válida no garantiza la veracidad. Los comprobantes llegan directamente del servicio sin otra generación.
