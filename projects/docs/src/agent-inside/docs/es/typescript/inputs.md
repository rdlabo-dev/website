---
title: "Entradas y salidas · TypeScript"
sourceRevision: a84fd69d6980aa4d56b7d587f46220269b912a07f24b228456f509c447e05dc2
---

Pasa `files` o `output` a `agent.run` o `thread.run` para un turno. Estos ejemplos usan un [agente configurado](agent.md).

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Pasa uno o más archivos en orden. Cada entrada puede ser un `File`, un `Blob` con tipo especificado o `{ mediaType, data: Uint8Array, filename? }`. Si se indica `filename` o `File.name`, debe ser una cadena que no esté en blanco. Aquí `photoBytes` contiene una imagen JPEG y `menuPdf` es un archivo PDF.

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Comprueba que el modelo y el revisor admitan todos los formatos. Con adjuntos, una advertencia de función no compatible de AI SDK detiene el turno porque podría indicar que falta un archivo.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

<a id="request-a-typed-reply"></a>

## output

Instala Zod para este ejemplo con `npm install zod@^4.5.4`.

Usa un esquema de objeto para `output` para definir la estructura de la respuesta final. El SDK comprueba el tipo del esquema JSON antes de la generación. El esquema de salida de una herramienta se aplica a los datos que devuelve el servicio. Para admitir más modelos, exige todos los campos y prohíbe campos adicionales.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Puedes combinar `files` y `output`. Comprueba si hay una interrupción antes de usar la respuesta. Si la respuesta no es válida, se reintenta solo la generación de la respuesta una vez dentro del presupuesto restante. Las respuestas inválidas nunca se guardan. Una estructura válida no garantiza la veracidad del contenido. Los comprobantes proceden directamente del servicio sin otra generación.
