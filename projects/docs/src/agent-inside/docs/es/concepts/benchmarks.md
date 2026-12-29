---
title: "Pruebas de rendimiento"
sourceRevision: 67ad63ceee1415f6d9b30132932c58bbef02a3d7c1fa3f74dd02a5d30ff88804
---

El asistente indica correctamente las existencias en rojo. ¿Cuántas veces consultó el servicio de inventario?

## Escenarios con guion

Las [pruebas de regresión de Promptfoo](../../CONTRIBUTING.md#scripted-regressions) comprueban por separado la respuesta y la secuencia de consultas.

| Escenario | Llamadas esperadas |
| --- | --- |
| El usuario especifica rojo | Consultar rojo una vez |
| El usuario omite el color | Esperar a que indique un color antes de consultar existencias |
| El modelo propone un color no admitido y luego rojo | Rechazar la entrada no válida y consultar rojo una sola vez |

Los scripts proporcionan respuestas y recuentos de tokens fijos para probar la validación del esquema y los reintentos. Tanto rojo como azul son entradas válidas. La validación por sí sola no detecta que el modelo consulte azul cuando el usuario pidió rojo. Los scripts tampoco indican con qué frecuencia se equivoca así un modelo.

## Descripciones de las herramientas

El [estudio sobre las descripciones de las herramientas](../../benchmark/tool-descriptions/README.md) compara el éxito de las tareas, la latencia y el consumo de tokens al variar los detalles del esquema que el SDK muestra al modelo antes de una consulta.

## τ-bench text-v1

Para las mediciones en vivo, un ejecutor personalizado asigna las mismas tareas al Vercel AI SDK, al agente predeterminado de τ-bench y a Agent Inside. El evaluador oficial puntúa los resultados. La opción `router-agent` permite medir el coste adicional de la clasificación con el mismo modelo en los tres niveles.

### Interpretar los resultados

El [informe de diciembre de 2026](../../benchmark/results.md) compara dos revisiones de Agent Inside con el agente integrado de τ-bench, Mastra, Vercel AI SDK y OpenAI Agents SDK en las mismas 900 tareas.

En aquel momento, nuestro adaptador de Vercel AI SDK solo pasaba el último paso al turno siguiente. Ahora conserva todos los pasos, incluidos los resultados anteriores de las herramientas. Se desconoce cómo afecta este cambio a la puntuación.

Compara aciertos y regresiones en las mismas tareas de `comparison.json`. Además del éxito de la tarea, considera los tokens, el tiempo transcurrido y el coste estimado del agente. Trata las mediciones ausentes como desconocidas. Los costes de los modelos de simulación y evaluación se calculan aparte.

### Reproducir una ejecución

[Prepara el entorno con las versiones fijadas](../../benchmark/README.md) y ejecuta `npm run benchmark` para revisar los agentes, modelos y número de tareas. Solo una [comparación en vivo](../../benchmark/README.md#paid-comparison) genera cargos del modelo. Compara resultados del mismo perfil y conserva las versiones y los registros de las pruebas.

### Limitaciones

Solo el simulador ejecuta operaciones. El adaptador las expone todas como consultas, por lo que esta prueba no mide la aprobación del usuario, la recuperación ni la autorización. Hay [pruebas independientes](../../CONTRIBUTING.md#approval-and-recovery) para esos comportamientos.
