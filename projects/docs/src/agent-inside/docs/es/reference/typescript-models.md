---
title: "Referencia de la API de modelos (TypeScript)"
sourceRevision: 9dc2214d11ac9e21215bb297338143c23e4f77cca831efbe34af701f5c5d9abf
---

## Qué acepta `model`

Pasa el modelo devuelto por tu proveedor como `model` a `createAgent()`. Por ejemplo, en `openai('gpt-4.1')` la función `openai()` recibe un nombre de modelo. El agente llama a `doGenerate()` en el objeto devuelto.

| Propiedad | Tipos aceptados |
| --- | --- |
| `model` | Un `LanguageModelV4` de `@ai-sdk/provider` o una implementación de `Pick<LanguageModelV4, 'doGenerate'>`. Ambos pueden incluir `reviewer?: DecisionProvider`. Para el [enrutamiento](#route-questions-by-difficulty), asigna un modelo a cada clave de `{ routine, reasoning, advanced }`. |
| `reviewer` | Un modelo de lenguaje, un `Experimental_DecisionModelV4` de AI SDK o una función [`DecisionProvider`](typescript-model-providers.md#custom-decision-providers) de `@agent-inside/core`. |

- [Proveedores de modelos y funciones compatibles](typescript-model-providers.md)
- [Archivos y respuestas tipadas](../typescript/agent.md#attach-images-and-pdfs)
- [Contexto de la solicitud](context.md)

## Enrutar preguntas por dificultad

Asigna a `model` un objeto con los tres modelos, `{ routine, reasoning, advanced }`. Cada valor acepta los [mismos tipos que un modelo individual](#what-model-accepts).

| Nivel | Finalidad |
| --- | --- |
| `routine` | Clasificación y consultas sencillas |
| `reasoning` | Decisiones basadas en varios resultados |
| `advanced` | Planificación con varias restricciones |

### Cómo selecciona el SDK un modelo

Si configuras los tres niveles, el SDK hace una llamada adicional a `routine` por cada pregunta nueva. Esto consume tiempo y tokens del presupuesto. La clasificación solo usa el texto de la pregunta, así que puede pasar por alto detalles de mensajes anteriores, archivos, herramientas o instrucciones de la aplicación.

Si el clasificador devuelve un resultado no válido o elige `routine` con menos del 80 % de confianza, el SDK usa `reasoning`.

El modelo elegido propone llamadas y redacta la respuesta. Las consultas correctas conservan el modelo. Si una propuesta requiere corrección, el siguiente intento sube un nivel hasta llegar a `advanced`. Cada pregunta inicia una selección nueva incluso en el mismo hilo. Aprobar, rechazar y restaurar omiten la clasificación.

## Elegir un revisor

### Orden de selección del revisor

Con tres niveles, `model` en la lista siguiente se refiere a `routine`. También se encarga de comprimir el historial. Cambiar de nivel durante un turno no cambia el revisor.

1. Tiene prioridad el `reviewer` que pases explícitamente a `createAgent`.
2. En caso contrario, el SDK usa `model.reviewer` si el proveedor lo ofrece, como hace `workersProvider`.
3. En los demás casos, `model` revisa sus propias propuestas.

El SDK elige al revisor al crear el agente. Si el revisor no devuelve un veredicto válido, el SDK detiene el turno sin cambiar de revisor.

### Sustituir `reviewer`

Omite `reviewer` para usar el valor predeterminado. Para sustituirlo, elige una de estas opciones.

| Opción de revisión | Valor de `reviewer` | Cómo evalúa la propuesta |
| --- | --- | --- |
| Otro modelo de lenguaje | `google('gemini-2.5-flash')` | El modelo lee las instrucciones de revisión y devuelve un veredicto. |
| Modelo de decisión | `google.decisionModel('gemini-decision-2')` | El endpoint de Decisions elige una de las opciones que ofrece el SDK. |
| Servicio de decisión personalizado | Una función `DecisionProvider` | Tu adaptador convierte la respuesta del servicio en una opción de los criterios del SDK. |

Para solicitudes con adjuntos y herramientas disponibles, elige un modelo de lenguaje compatible con los formatos de archivo. Con un modelo de decisión de solo texto, el SDK rechaza la solicitud antes de generar propuestas o respuestas. Si usas tres niveles, es posible que ya se haya cobrado la clasificación.

### Qué comprueba el revisor

- En las llamadas a herramientas, el revisor puede rechazar argumentos como seis comensales cuando el usuario pidió cuatro. El SDK omite la llamada y pide al modelo que corrija la propuesta o solicite una aclaración. El SDK permite una sola revisión adicional de la misma consulta. Si el modelo repite un cambio rechazado sin una consulta nueva, el SDK le pide que solicite una aclaración al usuario o explique qué sigue sin estar claro.
- Si hay herramientas que pueden realizar cambios, el revisor también comprueba si las respuestas generadas afirman falsamente que un cambio se realizó. Puede pedir una corrección dentro del presupuesto restante del turno. El SDK omite esta comprobación si no hay herramientas de ese tipo.

La revisión cuenta para el presupuesto del turno. El revisor ve las descripciones de los argumentos y, en consultas con varias herramientas, los nombres y campos de otras consultas autorizadas. Un veredicto favorable no sustituye la [aprobación del usuario](../typescript/approval.md) para los cambios.


[Endpoints de decisión y configuración de proveedores](typescript-model-providers.md#decision-endpoint-support)
