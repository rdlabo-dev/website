---
title: "Pruebas de rendimiento"
sourceRevision: 8566fed55f51948f670e7a0add052137a508154984bb1cc34f15bcc791ca6e3c
---

Un usuario corrige «azul» por «rojo» y el asistente indica correctamente las existencias en rojo. ¿Consultó también las de azul?

## Escenarios con guion

Las [pruebas de regresión de Promptfoo](../../CONTRIBUTING.md#scripted-regressions) comprueban por separado la respuesta y la secuencia de consultas.

| Escenario | Llamadas esperadas |
| --- | --- |
| El usuario especifica rojo | Consultar rojo una vez |
| El usuario omite el color | Esperar a que indique un color antes de consultar existencias |
| El modelo propone azul tras la corrección a rojo | Rechazar azul y consultar rojo |

Los scripts proporcionan respuestas y recuentos de tokens fijos. Muestran cómo responde Agent Harness a errores conocidos, pero no con qué frecuencia los comete un modelo.

## τ-bench text-v1

Para las mediciones en vivo, un ejecutor personalizado asigna las mismas tareas al Vercel AI SDK, al agente predeterminado de τ-bench y a Agent Inside. El evaluador oficial puntúa los resultados. Para aislar el efecto de la revisión, compara Agent Inside con una configuración que acepta localmente todas las propuestas.

### Interpretar los resultados

Compara aciertos y regresiones en las mismas tareas de `comparison.json`. Además del éxito de la tarea, considera los tokens, el tiempo transcurrido y el coste estimado del agente. Trata las mediciones ausentes como desconocidas. Los costes de los modelos de simulación y evaluación se calculan aparte.

### Reproducir una ejecución

[Prepara el entorno con las versiones fijadas](../../benchmark/README.md) y ejecuta `npm run benchmark` para revisar los agentes, modelos y número de tareas. Solo una [comparación en vivo](../../benchmark/README.md#paid-comparison) genera cargos del modelo. Compara resultados del mismo perfil y conserva las versiones y los registros de las pruebas.

### Limitaciones

Solo el simulador ejecuta operaciones. El adaptador expone todas como consultas, por lo que esta prueba no mide la aprobación del usuario, la recuperación, la autorización ni la revisión de respuestas. Hay [pruebas independientes](../../CONTRIBUTING.md#approval-and-recovery) para esos comportamientos.
