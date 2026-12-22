---
title: "Entradas y salidas · TypeScript"
sourceRevision: 7260503c522f8342a4abdd8ea494845feb289206154218921b10fb5d39d2e2ff
---

Pasa `files` o `output` a `agent.run` o `thread.run` para un turno. Estos ejemplos usan un [agente configurado](agent.md).

## Enviar una imagen

Proporciona bytes JPEG de tu aplicación. Elige un modelo que admita imágenes.

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## Enviar varios archivos

Pasa imágenes, audio y documentos juntos y en orden. Usa `File`, un `Blob` tipado o `{ mediaType, data: Uint8Array, filename? }`.

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Comprueba que el modelo y el revisor admitan todos los formatos. Con adjuntos, una advertencia de función no compatible de AI SDK detiene el turno porque podría indicar que falta un archivo.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

## Solicitar una respuesta tipada

Instala Zod para este ejemplo con `npm install zod@^4.5.4`.

Usa `output` para definir la estructura de la respuesta final. El esquema de salida de una herramienta se aplica a los datos que devuelve el servicio. Para admitir más modelos, exige todos los campos y prohíbe campos adicionales.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Puedes combinar `files` y `output`. Comprueba si hay una interrupción antes de usar la respuesta. Si la respuesta no es válida, se reintenta solo la generación de la respuesta una vez dentro del presupuesto restante. Las respuestas inválidas nunca se guardan. Una estructura válida no garantiza la veracidad del contenido. Los comprobantes proceden directamente del servicio sin otra generación.
