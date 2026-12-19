---
title: "OpenRouter"
sourceRevision: 0ecfcead85166b83f63ca22ed7abcb3f1f8c4eaa0fddfda388c4bd7dc3dab4e8
---

En la [consulta de mesas](../README.md#ask-about-a-table), el adaptador directo puede encargarse de la generación y la revisión. Usa la configuración siguiente para delegar las decisiones en un modelo independiente.

El [proveedor de AI SDK](https://github.com/OpenRouterTeam/ai-sdk-provider) se encarga de generar las respuestas. El [Decisiones del cliente](https://openrouter.ai/typesafe/jev-1.14) utiliza Jev para el enrutamiento y la revisión de las respuestas. Configure ambos componentes en el servidor.

El ejemplo directo utiliza `OPENROUTER_API_KEY` y `OPENROUTER_MODEL` en el servidor, y envía solicitudes pagadas. El registro `turn.usage` se encuentra dentro del bucle, con el fin de analizar cada turno.

Para el ajuste predeterminado AI SDK, los niveles de calidad por defecto son `openai/gpt-6-luna`, `openai/gpt-6.1-terra` y `openai/gpt-6.3-astra`. Jev tiene en cuenta la pregunta y las acciones realizadas recientemente. Cada llamada devuelve información sobre su propio uso, incluyendo las verificaciones que se realizan antes de la ejecución y la entrega del resultado.

Para usar credenciales, plazos o endpoints personalizados, crea la conexión con tus propios clientes.

```js
import { openRouterProvider } from '@agent-inside/core/openrouter';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { OpenRouter } from '@openrouter/sdk';

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error('Set OPENROUTER_API_KEY');
const chat = createOpenRouter({ apiKey });
const client = new OpenRouter({ apiKey });
const provider = openRouterProvider(chat, client.alpha.decisions);
```

`openRouterJev` se establece por defecto en `typesafe/jev-1.14`. Acepta los recursos oficiales del cliente `alpha.decisions`. Por lo tanto, la aplicación se encarga de controlar la autenticación, los tiempos de espera y las actualizaciones de SDK. El punto final alfa puede cambiar independientemente del chat. Jev recibe el contexto visible para el modelo, así como las acciones o respuestas propuestas para su revisión. Solo se exponen los datos autorizados para ambos servicios.

Cuando OpenRouter informa del coste de todas las muestras, `usage.cost` suma esos importes. Si faltan cargos, el catálogo predeterminado proporciona estimaciones para los modelos admitidos. Los valores opcionales de [tarifas](../usage.md#usage-and-cost) cubren casos como Jev. Configura `openRouter(key, { pricing: false })` para omitir las consultas al catálogo. Comprueba [finishReason](../api.md#completion-and-recovery) y registra el uso observado aunque falle la generación.

¿Se está utilizando [Cloudflare Puerta de enlace de IA para OpenRouter](https://developers.cloudflare.com/ai-gateway/usage/providers/openrouter/)? Establezca el valor `baseURL` del proveedor de chat como el punto de acceso OpenRouter del gateway. El cliente Decisions sigue enviando sus propias solicitudes por separado.
