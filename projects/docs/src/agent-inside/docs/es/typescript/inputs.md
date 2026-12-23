---
title: "Entradas y salidas · TypeScript"
sourceRevision: 77662a8d99e3d20ac1661704e002f9db04cc605bb9e39a6e66833c374a8c65ef
---

Pasa `files` u `output` a `agent.run` para un turno. Estos ejemplos usan un [agente configurado](agent.md).

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Pasa los archivos en orden como `File`, como `Blob` con tipo o como objetos con los campos siguientes. Aquí `photoBytes` contiene una imagen JPEG y `menuPdf` es un archivo PDF.

| Propiedad | Tipo | Obligatoria | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `mediaType` | string | Sí | — | Tipo MIME. |
| `data` | Uint8Array | Sí | — | Contenido del archivo. |
| `filename` | string | No | `File.name` para archivos | No puede estar en blanco si se incluye. |

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

Controla cantidad, tamaño y contenido permitido de los archivos en la aplicación antes de llamar al SDK. Comprueba que el modelo y el revisor admitan todos los formatos. Con adjuntos, una advertencia de función no compatible de AI SDK detiene el turno porque podría indicar que falta un archivo.

La generación y la revisión reciben los archivos en cada inferencia de este turno. El hilo guarda el diálogo y puede contener detalles deducidos de los archivos. Nunca guarda los adjuntos. Vuelve a proporcionarlos si hace falta. El endpoint JSON del chat solo acepta texto.

<a id="request-a-typed-reply"></a>

## output

Instala Zod para este ejemplo con `npm install zod`.

Usa un esquema de objeto para `output` para definir la estructura de la respuesta final. El SDK comprueba el tipo del esquema JSON antes de la generación. El esquema de salida de una herramienta se aplica a los datos que devuelve el servicio. Para admitir más modelos, exige todos los campos y prohíbe campos adicionales.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.status === 'completed') console.log(answer.output.count)
```

Puedes combinar `files` y `output`. Comprueba si hay aprobaciones pendientes antes de usar la respuesta. Si una respuesta no es válida, se permite un único reintento solo para responder dentro del presupuesto restante. Las respuestas no válidas nunca se guardan. Una estructura válida no garantiza la veracidad. Los comprobantes llegan directamente del servicio sin otra generación.
