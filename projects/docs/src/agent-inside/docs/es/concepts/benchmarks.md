---
title: "Pruebas de rendimiento"
sourceRevision: 583643777d797c3aa3e12242102472af96ba131ac22bd5e0cce457395c33a42a
---

¿Evita la revisión de una llamada propuesta suficientes errores para justificar otra solicitud al modelo? Compara los resultados de las tareas, el consumo de tokens y el tiempo transcurrido en las mismas condiciones.

## Comprobaciones con scripts

Un cliente corrige «azul» por «rojo». Una respuesta final correcta puede ocultar una consulta innecesaria de existencias de azul. Las [pruebas de regresión de Promptfoo](../../BUILD.md#scripted-regressions-and-playground) verifican la respuesta y las llamadas. Los recuentos sintéticos de tokens solo prueban la contabilidad.

## τ-bench text-v1

La [comparación](../../BUILD.md#performance-on-τ-bench-text-v1) usa el evaluador oficial con orquestación propia. Compara Agent Inside, Vercel AI SDK y el agente estándar de τ-bench. Una variante acepta todas las llamadas propuestas para aislar el efecto de la revisión de herramientas.

El simulador ejecuta todas las operaciones. Esta configuración no prueba la revisión de respuestas, la autorización del host, la aprobación humana ni la recuperación. Esas funciones tienen pruebas independientes.

Tras la configuración, `npm run benchmark` muestra una vista previa de los ajustes. Las [pruebas en vivo](../../BUILD.md#paid-comparison) requieren activación explícita y generan cargos.
