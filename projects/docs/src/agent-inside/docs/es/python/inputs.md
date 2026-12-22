---
title: "Entradas y salidas · Python"
sourceRevision: 340a9c73ac0c32d13ca92414026ca7e7295bf1835785426368f7e32d24d77b8e
---

Pasa `files` o `output` a `agent.run` o `thread.run` para un turno. En el [ejemplo de chat](agent.md), sustituye la primera llamada a `agent.run` y su bloque de impresión dentro de `async with AsyncOpenAI() as client:`. Mantén abierto el cliente mientras esperas cada llamada.

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Pasa uno o más archivos en orden. Empareja cada tipo MIME con los bytes correspondientes. Para indicar un nombre de archivo, añade como tercer elemento una cadena que no esté en blanco, por ejemplo `("application/pdf", menu_pdf, "menu.pdf")`. Los adaptadores propios reciben los mismos dos o tres elementos. Chat Completions usa los nombres de archivo para los PDF. Google los recibe como nombres para mostrar.

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    ("image/jpeg", photo_bytes), ("application/pdf", menu_pdf)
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
if answer.output is not None:
    print(answer.output.count)
```

Puedes combinar `files` y `output`. Comprueba si hay una interrupción antes de usar la respuesta. Si la respuesta no es válida, se reintenta solo la generación de la respuesta una vez dentro del presupuesto restante. Las respuestas inválidas nunca se guardan. Una estructura válida no garantiza la veracidad del contenido. Los comprobantes proceden directamente del servicio sin otra generación.
