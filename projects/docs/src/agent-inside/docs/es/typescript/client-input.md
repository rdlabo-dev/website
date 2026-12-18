---
title: "Enviar texto y archivos adjuntos"
sourceRevision: ca295b2e9655d24578d5d9ceebe7f95b88fd77776eeb2576dd7fd018e96cb214
---

Un empleado puede fotografiar la etiqueta de una botella de vino y pedir al asistente que la lea. Envía la foto y la pregunta juntas a [tu endpoint](http.md).

Usa `createAgentClient` para obtener una respuesta JSON o un flujo de progreso. Una cadena mantiene la estructura de solicitud JSON con la forma `{ message, ...context }`. Las partes de texto se unen en una sola cadena con saltos de línea. Una imagen, un clip de audio o un archivo convierten la solicitud en multipart. Fetch establece el delimitador.

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/agent' });
const reply = await client.send({
  content: [
    { type: 'text', text: 'Read the label.' },
    { type: 'image', mediaType: 'image/png', data: new Uint8Array(await file.arrayBuffer()) },
  ],
});
```

Use `readAgentRequest` de `@agent-inside/core` para obtener un punto final personalizado. Este punto final lee el contenido de `Request` una vez y devuelve `{ message, context }`. Pasar `message` a `agent.run` después de validar los archivos adjuntos. Considere `context` como una entrada no confiable y seleccione solo los campos que se esperan. Obtenga la identidad, permisos y alcance de facturación desde la sesión del servidor autenticado.

Autentica al solicitante y limita el tamaño total de la solicitud antes de analizarla. Fetch almacena en memoria los cuerpos multipart. El descodificador comprueba [Límites de anexión](providers/README.md) y coteja cada archivo con el tipo MIME declarado. Verifica los bytes reales en el servidor. El campo `body` de JSON contiene las partes de `message.content` en orden, sin los datos binarios. A cada parte binaria le corresponde un campo de archivo `part-N`, donde N es su índice a partir de cero entre todas las partes, incluidas las de texto.

En cuanto a la historia local, `history.prepare` recibe el texto con un marcador de posición para cada archivo adjunto, como `[image attachment]`. El cuerpo de respuesta proporciona los demás campos de la solicitud. El cliente envía las partes originales en `message`. Se debe mantener los bytes fuera del contexto de la aplicación y de la historia. Una inspección posterior requerirá que se vuelva a utilizar ese archivo. Para ejecuciones interrumpidas, véase [Unos vínculos duraderos](execution.md#durable-attachments).
