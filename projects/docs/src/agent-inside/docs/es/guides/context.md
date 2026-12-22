---
title: "Contexto"
sourceRevision: c861c96a708713b4e154806899913e1a3a99c2ae896c23c3a53bd925f33d35c1
---

Un cliente pregunta «¿Cuántas plazas?» mientras consulta el restaurante West. El modelo necesita el nombre del restaurante. Tu herramienta necesita los permisos del cliente autenticado.

| Campo | Qué pasar | ¿Visible para el modelo y el revisor? |
| --- | --- | --- |
| `context` | Servicios y permisos del solicitante actual | No, salvo que los devuelva tu herramienta |
| `ephemeral` | Datos públicos de este turno, como el restaurante elegido | Sí |
| `instructions` | Reglas de confianza como «Indica precios en JPY» | Sí |
| `prior` | Pares previos de preguntas y respuestas para `agent.run` | Sí |

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Historial de conversación

Usa `prior` para el historial gestionado por tu aplicación, por ejemplo `[["Dinner?", "How many guests?"]]`. Los hilos y [HTTP](http.md) gestionan su propio historial. Define `context`, `instructions` y `ephemeral` en el servidor al llamar a `handle`.

Estos campos no se guardan como historial de conversación. Las respuestas y llamadas propuestas pueden repetir información que vio el modelo.

## Límites

Los datos de pantalla y la conversación previa tienen un límite conjunto de 16 KiB. Las indicaciones serializadas, incluidas las instrucciones, se limitan a 64 KiB. La solicitud completa al modelo, incluidas las definiciones de herramientas, tampoco puede superar los 64 KiB antes de añadir adjuntos.
