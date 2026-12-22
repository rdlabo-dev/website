---
title: "Entradas y salidas · Python"
sourceRevision: 9993bfe9527e32f44ea4095dba4b1d85b1a77175bc9a85fcfb8c01a4b1d2fe98
---

Pasa `files` o `output` a `agent.run` o `thread.run` para un turno. Estos ejemplos usan un [agente configurado](agent.md).

## Enviar una imagen

Proporciona bytes JPEG de tu aplicación. Elige un modelo que admita imágenes.

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## Enviar varios archivos

Pasa imágenes, audio y documentos juntos y en orden. Usa pares de tipo MIME y bytes.

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Verifica que modelo y revisor admitan cada formato. El adaptador de Chat Completions envía imágenes, WAV, MP3 y PDF. El de Google incluye los bytes directamente en la solicitud. Siguen vigentes los límites del proveedor.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

## Solicitar una respuesta tipada

Usa `output` para definir la estructura de la respuesta final. El esquema de salida de una herramienta se aplica a los datos que devuelve el servicio. Para admitir más modelos, exige todos los campos y prohíbe campos adicionales.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

Puedes combinar `files` y `output`. Comprueba si hay una interrupción antes de usar la respuesta. Si la respuesta no es válida, se reintenta solo la generación de la respuesta una vez dentro del presupuesto restante. Las respuestas inválidas nunca se guardan. Una estructura válida no garantiza la veracidad del contenido. Los comprobantes proceden directamente del servicio sin otra generación.
