---
title: "Referencia de la API de modelos (Python)"
sourceRevision: b256a45aec48b802c48c9cd8acaee6f53fe22fdff0e1c1007166a113ca934b61
---

## Qué acepta `model`

Pasa el objeto que devuelve `create_openai(client)("gpt-4.1")`. La cadena selecciona un modelo del proveedor. El agente llama a los métodos del objeto resultante.

| Argumento | Anotación de tipo en Python | Comportamiento requerido |
| --- | --- | --- |
| `model` | `object` | Proporciona `generate` para propuestas y respuestas, además de `review` si el mismo objeto se encarga de la revisión. Para el [enrutamiento](#route-questions-by-difficulty), pasa un diccionario con un modelo para cada nivel, `routine`, `reasoning` y `advanced`. |
| `reviewer` | `Any` | Proporciona `review` mediante un adaptador de chat, uno de decisiones o una [implementación personalizada](python-model-providers.md#custom-providers). |

- [Proveedores de modelos y funciones compatibles](python-model-providers.md)
- [Archivos y respuestas tipadas](../python/agent.md#attach-images-and-pdfs)
- [Contexto de la solicitud](context.md)

## Enrutar preguntas por dificultad

| Nivel | Solicitud de ejemplo |
| --- | --- |
| `routine` | «¿A qué hora abre el restaurante?» |
| `reasoning` | «¿Qué menú sale más barato para seis personas con los cargos por servicio?» |
| `advanced` | «Planifica tres cenas para seis comensales con un presupuesto de 300 dólares, teniendo en cuenta las alergias y los horarios de apertura». |

### Cómo selecciona el SDK un modelo

Si configuras los tres niveles, el SDK hace una llamada adicional a `routine` por cada pregunta nueva. Esto consume tiempo y tokens del presupuesto. La clasificación solo usa el texto de la pregunta, así que puede pasar por alto detalles de mensajes anteriores, archivos, herramientas o instrucciones de la aplicación.

Si el clasificador devuelve un resultado no válido o elige `routine` con menos del 80 % de confianza, el SDK usa `reasoning`.

El modelo elegido propone llamadas y redacta la respuesta. Las consultas correctas conservan el modelo. Si una propuesta requiere corrección, el siguiente intento sube un nivel hasta llegar a `advanced`. Cada pregunta inicia una selección nueva incluso en el mismo hilo. Aprobar, rechazar y restaurar omiten la clasificación.

## Elegir un revisor

### Orden de selección del revisor

Con tres niveles, `model` en la lista siguiente se refiere a `routine`. También se encarga de comprimir el historial. Cambiar de nivel durante un turno no cambia el revisor.

1. Si pasas `reviewer` a `Agent`, el SDK llama a su método `review`.
2. En caso contrario, el SDK llama a `model.review`.

El SDK elige al revisor al crear el agente. Si el revisor no devuelve un veredicto válido, el SDK detiene el turno sin cambiar de revisor.

### Sustituir `reviewer`

Omite `reviewer` para usar el valor predeterminado. Para sustituirlo, elige una de estas opciones.

| Opción de revisión | Valor de `reviewer` | Cómo evalúa la propuesta |
| --- | --- | --- |
| Otro modelo de lenguaje | `google("gemini-2.5-flash")` | El modelo lee las instrucciones de revisión y devuelve un veredicto. |
| Modelo de decisión | `google.decision_model("gemini-decision-2")` | El endpoint de Decisions elige una de las opciones que ofrece el SDK. |

Para solicitudes con adjuntos y herramientas disponibles, elige un modelo de lenguaje compatible con los formatos de archivo. Con un modelo de decisión de solo texto, el SDK rechaza la solicitud antes de generar propuestas o respuestas. Si usas tres niveles, es posible que ya se haya cobrado la clasificación.

### Qué comprueba el revisor

- En las llamadas a herramientas, el revisor puede rechazar argumentos como seis comensales cuando el usuario pidió cuatro. El SDK omite la llamada y pide al modelo que corrija la propuesta o solicite una aclaración.
- Si hay herramientas que pueden realizar cambios, el revisor también comprueba si las respuestas generadas afirman falsamente que un cambio se realizó. Puede pedir una corrección dentro del presupuesto restante del turno. El SDK omite esta comprobación si no hay herramientas de ese tipo.

La revisión cuenta para el presupuesto del turno. El revisor ve las descripciones de los argumentos y, en consultas con varias herramientas, los nombres y campos de otras consultas autorizadas. Un veredicto favorable no sustituye la [aprobación del usuario](../python/approval.md) para los cambios.


[Endpoints de decisión y configuración de proveedores](python-model-providers.md#decision-endpoint-support)
