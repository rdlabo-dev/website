---
title: "Chat Completions compatible con OpenAI"
sourceRevision: b4c31278096f8ddb35c85584f9f3395984f700781ad51bf79b2e1a906a30d0bc
---

Mantén en el ámbito actual las `tools` de la [consulta de mesas](../README.md#ask-about-a-table) y sustituye la conexión del modelo por tu endpoint.

Conecta un modelo de texto que admita llamadas a funciones, selección obligatoria de funciones y controles de llamadas paralelas. Proporciona una URL raíz de confianza para API que incluya la versión. El adaptador añade `/chat/completions`. Usa HTTPS para los servicios remotos. Al ejecutar este ejemplo se envían solicitudes de pago.

```ts
import { createAgent } from '@agent-inside/core';
import { openAICompatible } from '@agent-inside/core/provider';

const model = openAICompatible({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY!,
  model: process.env.OPENROUTER_MODEL!,
});
const agent = createAgent({ model, tools });
const result = await agent.run('A table for four tonight?');
console.log(result.finishReason, result.text, result.usage.totalTokens);
```

El adaptador TypeScript utiliza el método “fetch” y el contrato de proveedor directo existente. No requiere ningún cliente de tipo AI SDK o OpenRouter.

- Todos los niveles de generación usan el modelo configurado. Las revisiones usan solicitudes independientes al mismo punto de conexión. El modelo opcional `reviewer` también toma decisiones de enrutamiento de TypeScript. Recibe las evidencias necesarias para cada decisión.
- TypeScript utiliza funciones terminales para enviar respuestas finales. El tiempo de ejecución del agente se encarga de gestionar el despacho de tareas y la autorización necesaria para realizar las acciones correspondientes. El veredicto del revisor no puede aprobar
- Las solicitudes no son de tipo de flujo. TypeScript envía la señal de cancelación y utiliza `max_completion_tokens` cuando se configura un límite de salida. El punto final debe soportar ese campo para poder aplicar el límite establecido.
- El uso incluye la generación y la revisión de los datos. Si faltan los datos sobre las cantidades o precios, los totales pueden quedar desconocidos. Este adaptador no descarga ningún catálogo de precios.
- Sigue comprobando el motivo de finalización del agente. Una respuesta individual del modelo con `finish_reason: "tool_calls"` es un paso intermedio.

## Elegir un revisor

Elige modelos en la conexión. Los endpoints de revisión pueden recibir pregunta, conversación y pruebas. Usa solo los autorizados para esos datos.

### Migrar revisores independientes

Para dirigir solo revisiones a otro preajuste directo combina las conexiones antes de llamar a `createAgent`. Mantén la clasificación en la conexión principal.

```js
const main = primary(primary.models);
const judge = secondary(secondary.models);
const model = {
  ...main,
  models: primary.models,
  jev: input => input.questions.review ? judge.jev(input) : main.jev(input),
};
const agent = createAgent({ model, tools });
```

Para que se requiera una clasificación, se debe pasar de `decide` a `defineProvider`, o se debe proporcionar una conexión directa de tipo `{ models, jev, transport }`. Al extender la conexión integrada y envolverla o reemplazar su parámetro `jev`, se conserva la política de enrutamiento integrada. Si anteriormente reemplazó `jev` de esa manera para obligar a la clasificación, regístrelo como `decide` en su lugar.

La revisión sigue siendo independiente. La ausencia de veredicto nunca equivale a la aceptación.

Para diagnosticar problemas en el servidor, revisa `result.usage.calls` por etapa. Un fallo puede incluir `failure` y `retryAfterMs`. El plazo indicado es informativo y no autoriza repetir todo el turno. Antes de mostrar una respuesta, comprueba el estado final.
