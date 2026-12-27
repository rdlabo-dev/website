---
title: "Probar un cambio de reserva sin conexión"
sourceRevision: 61546999d4e43a8483da0efef16c57e20970f3ac1d5dd1bc815b9b97ce8d38bd
---

¿Se crea otra reserva si se pulsa **Aprobar** dos veces? Compruébalo con el agente real, una lista local de reservas y un modelo que siempre propone una mesa para cuatro. El modelo revisor acepta todas las propuestas. Solo la aplicación puede aprobar una escritura.

## Ejecutar el ejemplo

Copia el archivo correspondiente a tu lenguaje en un proyecto que tenga instalado el SDK. Para ejecutar los ejemplos no hacen falta ni una clave de API ni acceso a la red.

| Ejemplo | Requisitos | Comando |
| --- | --- | --- |
| [TypeScript](../examples/typescript/testing.mts) | Node.js 24, `@agent-inside/core`, `ai` 7 y `zod` 4 | `node testing.mts` |
| [Python](../examples/python/testing.py) | Python 3.12 o posterior y `agent-inside` | `python testing.py` |

Ambos muestran `One booking for four` si se superan todas las comprobaciones. Cada ejecución usa un almacén en memoria nuevo. Para recuperar datos en producción, usa el almacenamiento de [TypeScript](reference/typescript-storage.md) o [Python](reference/python-storage.md) limitado al usuario autenticado y al recurso.

## Qué comprobar

1. Un presupuesto de un token detiene el modelo antes de la revisión. Sin ese límite, la generación y la revisión suman los 14 tokens previstos en la simulación. Recuperar la propuesta pendiente con el ID de hilo asignado de antemano no requiere llamadas al modelo. Al revocar el acceso se impide la aprobación. Todavía no hay ninguna reserva.
2. El precio por persona sube de 20 a 25. Al aprobar la propuesta anterior, se obtiene un ID de acción nuevo y un total de 100. Todavía no hay ninguna reserva.
3. Al rechazar la propuesta revisada, la lista sigue vacía.
4. Se aprueba dos veces una solicitud nueva con el mismo ID de acción. Ambas llamadas indican el mismo resultado y la lista contiene una sola reserva para cuatro personas.

Sustituye `reserve` por tu propia herramienta. Conecta su servicio a una base de datos de prueba y comprueba las filas guardadas o los comprobantes del servicio después de cada decisión. Mantén en el proceso la comprobación de acceso, la validación de entradas, la vista previa y el almacenamiento. En el ejemplo, la aplicación restablece el acceso antes de comprobar el precio actualizado.

## Adaptar el modelo

El ejemplo de TypeScript usa `MockLanguageModelV4` de `ai/test`. Su método `doGenerate` devuelve una llamada a una herramienta durante la generación y `accept` durante la revisión. El ejemplo de Python implementa directamente la [generación y la revisión](reference/python-model-providers.md). Una revisión simulada permite comprobar el comportamiento de la aplicación y del SDK, pero no indica si un modelo real elegiría la herramienta adecuada.

| Escenario | Qué cambiar | Qué comprobar |
| --- | --- | --- |
| Consulta de disponibilidad | Propón una lectura y responde a partir de las horas recibidas. | Comprueba el número de personas. Excluye los campos privados de la solicitud al modelo. |
| Salida del modelo no válida | Omite el número de personas, que es obligatorio. | No llega ninguna escritura al servicio. |
| Interrupción por presupuesto | Cada respuesta simulada declara siete tokens. Fija `tokenBudget` o `token_budget` en uno. | El paso siguiente del modelo se detiene con `token_budget` y no se crea ninguna reserva. |
| Transmisión interrumpida | Cierra la transmisión mientras el modelo espera, antes de la aprobación. | No se crea ninguna reserva. Si ya se ha reservado la ejecución de una escritura, recupera el resultado antes de reintentarlo. |

El repositorio incluye pruebas sin conexión que se ejecutan con los dos SDK instalados. Tras la [configuración](../CONTRIBUTING.md), ejecuta `npm run test:packages` para probar los ejemplos y los casos siguientes. La instalación de los paquetes requiere acceso a la red.

| Escenario | TypeScript | Python |
| --- | --- | --- |
| Consulta mediante la aplicación, el chat y MCP | [lookup.mjs](../test/lookup.mjs) | [lookup.py](../test/lookup.py) |
| Continuación de una conversación | [thread.mjs](../test/thread.mjs) | [thread.py](../test/thread.py) |
| [Salida del modelo con formato incorrecto](../test/cases.json) | [agent.mjs](../test/agent.mjs) | [agent.py](../test/agent.py) |
| Generación interrumpida | [stream.mjs](../test/stream.mjs) | [stream.py](../test/stream.py) |

Para una sola función, empieza por las pruebas más sencillas de [TypeScript](typescript/tools.md#test-a-tool) o [Python](python/tools.md#test-a-tool).
