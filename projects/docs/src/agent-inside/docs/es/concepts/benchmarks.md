---
title: "Pruebas de rendimiento"
sourceRevision: db537bdb3f6f48c0746d228ecbad05ffd7e2ef4f26b3f5716f5e4f2acc1c2588
---

Un cliente corrige «azul» por «rojo». El asistente indica la cantidad correcta. ¿Consultó también el producto equivocado?

## Comprobaciones con scripts

Las [pruebas de regresión de Promptfoo](../../CONTRIBUTING.md#scripted-regressions) comprueban por separado la respuesta y la secuencia de consultas.

| Caso | Llamadas esperadas |
| --- | --- |
| El cliente pide rojo | Una consulta de rojo |
| Falta el color | Ninguna consulta hasta que el cliente lo aclare |
| El modelo propone azul tras corregirse a rojo | Rechazar azul y consultar rojo |

Estas pruebas usan respuestas programadas y recuentos de tokens simulados. Muestran cómo gestiona el Agent Harness un error conocido. No indican con qué frecuencia lo comete un modelo.

## τ-bench text-v1

La comparación en vivo usa el evaluador oficial con orquestación propia. Ejecuta Vercel AI SDK, el agente estándar de τ-bench y Agent Inside con las mismas tareas. Para aislar la revisión de herramientas compara Agent Inside con una variante que acepta localmente todas las propuestas.

### Interpretar los resultados

Compara por pares los éxitos y regresiones en `comparison.json`. Revisa consumo de tokens, tiempo transcurrido y coste estimado del agente junto con los resultados. Las mediciones ausentes son desconocidas. Los costes del simulador y del juez se contabilizan por separado.

### Reproducir una ejecución

Sigue la [configuración con versiones fijadas](../../benchmark/README.md). Ejecuta `npm run benchmark` para ver los objetivos, modelos y número de tareas. Solo las [pruebas en vivo](../../benchmark/README.md#paid-comparison) generan cargos del modelo. Compara objetivos dentro de un perfil y conserva las versiones y los registros de las pruebas.

### Límites

Solo el simulador realiza operaciones. El adaptador las expone como lecturas, así que la comparación no mide aprobación humana, recuperación, autorización ni revisión de respuestas. Esas vías tienen [pruebas independientes](../../CONTRIBUTING.md#approval-and-recovery).
