---
title: "Chat Completions compatible con OpenAI"
sourceRevision: b3bdca661485e17b8690414c7bad1ca9a3a928c48d53590d8b8dc65d260563a5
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

Usa `createAgent({ model, reviewer })` para conectar dos modelos directos. Cada uno puede tener su propia URL raíz de API, su identificador de modelo y sus credenciales. Elige únicamente un punto de conexión de revisión de confianza que esté autorizado para recibir la pregunta, la conversación y las evidencias. Si usas el punto de entrada raíz, migra `createAgent({ provider })` a `createAgent({ model: provider })`. La clave antigua se rechaza. Para una conexión por niveles, usa `createAgent({ model, models: { routine: 'small', reasoning: 'medium', advanced: 'large' } })` con los identificadores declarados por esa conexión.

En los casos en que se toman decisiones de forma automática, un único modelo eficaz puede omitir la predicción de la dificultad, siempre y cuando no haya preguntas adicionales relacionadas con la ruta a seguir. Una respuesta simple ahora requiere dos pasos: generación y revisión. La selección de los datos, las restricciones, la clasificación explícita y el proceso de ruta
### Migrar revisores independientes

La clasificación se realiza en el nivel de conexión principal, incluso si un revisor independiente también recibe esas solicitudes. Es necesario asegurarse de que el punto final principal pueda recibir las preguntas de enrutamiento y su contexto correspondiente. Un clasificador explícito funciona incluso con un solo modelo. La cadena `reviewer` en el nivel de conexión selecciona un modelo para la clasificación y la revisión por defecto en ese mismo punto final. La cadena `reviewer` en el nivel de agente solo sobrepasa los aspectos relacionados con la revisión, utilizando su propio punto final y credencial

Para que se requiera una clasificación, se debe pasar de `decide` a `defineProvider`, o se debe proporcionar una conexión directa de tipo `{ models, jev, transport }`. Al extender la conexión integrada y envolverla o reemplazar su parámetro `jev`, se conserva la política de enrutamiento integrada. Si anteriormente reemplazó `jev` de esa manera para obligar a la clasificación, regístrelo como `decide` en su lugar.

La revisión sigue siendo independiente. La ausencia de veredicto nunca equivale a la aceptación.

Para diagnosticar problemas en el servidor, revisa `result.usage.calls` por etapa. Un fallo puede incluir `failure` y `retryAfterMs`. El plazo indicado es informativo y no autoriza repetir todo el turno. Antes de mostrar una respuesta, comprueba el estado final.
