---
title: "Referencia de la API de modelos (TypeScript)"
sourceRevision: 8dfce31d2a931f1f1b81efec050641e297ca2d49eb8f06048fdd01976bace070
---

## Qué acepta `model`

Empieza con un [modelo de lenguaje](typescript-model-providers.md) en `createAgent()`. Cuando hay un solo modelo, procesa todas las solicitudes sin llamadas de clasificación. Omite `router` en esta configuración.

| Propiedad | Valores aceptados |
| --- | --- |
| `model` | Pasa un `LanguageModelV4` de `@ai-sdk/provider` o una implementación de `Pick<LanguageModelV4, 'doGenerate'>`. Para el [enrutamiento](#route-questions-by-difficulty), pasa un objeto con un modelo para cada nivel, `routine`, `reasoning` y `advanced`. |
| `router` | Opcional y solo disponible con tres niveles. Pasa un modelo de lenguaje para clasificar cada pregunta nueva. Por defecto se usa `routine`. |

Al transmitir, el SDK usa `doStream` si el modelo lo implementa. Un modelo que solo admita respuestas completas debe proporcionar únicamente `doGenerate`. Si falla una solicitud de transmisión, el turno termina sin enviar una segunda solicitud.

## Enrutar preguntas por dificultad

| Nivel | Solicitud de ejemplo |
| --- | --- |
| `routine` | «¿A qué hora abre el restaurante?» |
| `reasoning` | «¿Qué menú sale más barato para seis personas con los cargos por servicio?» |
| `advanced` | «Planifica tres cenas para seis comensales con un presupuesto de 300 dólares, teniendo en cuenta las alergias y los horarios de apertura». |

Consulta el [ejemplo de enrutamiento](../typescript/agent.md#route-questions-by-difficulty) para ver cómo configurar el proveedor y hacer una consulta con varias herramientas.

### Cómo selecciona el SDK un modelo

1. El enrutador recibe la pregunta actual y las instrucciones de clasificación. El SDK excluye los mensajes anteriores, las instrucciones de la aplicación, las herramientas, los adjuntos y los datos de la pantalla. Una pregunta de seguimiento como «¿Y mañana?» puede carecer del contexto necesario para clasificarla.
2. El enrutador devuelve un nivel y una puntuación de confianza. Si la clasificación no es válida o se elige `routine` con una confianza inferior al 80 %, se usa `reasoning`.
3. El modelo elegido recibe el [contexto autorizado](context.md), propone llamadas a herramientas y redacta la respuesta. Si la consulta se completa con éxito, se mantiene el nivel. Una corrección puede subirlo un nivel, hasta `advanced`.

La clasificación añade una solicitud por pregunta, incluidas las de seguimiento en un hilo guardado. Cuenta para el [presupuesto de tokens](../typescript/agent.md#set-a-token-budget). La aprobación, el rechazo y la restauración omiten la clasificación. El modelo `routine` sigue comprimiendo la conversación aunque proporciones un enrutador independiente.

## Migrar desde la revisión por parte del modelo

Elimina `reviewer` de las opciones del agente y del modelo. Si usas enrutamiento, sustituye los adaptadores de decisión por [proveedores de modelos de lenguaje](typescript-model-providers.md). Usa `router` solo para elegir un nivel antes de la generación. El SDK ya no pide a un segundo modelo que compruebe las llamadas propuestas ni las afirmaciones de que una operación se ha completado.

Se han eliminado las importaciones exclusivas para decisiones `@agent-inside/core/openrouter` y `@agent-inside/core/vercel`, la función auxiliar `workersJev` y el tipo `DecisionProvider`. La función `workersProvider` sigue generando respuestas. Elimina los manejadores de la etapa de progreso `review`, de `tool.review`, de `answer.review` y de `verdict`.

Comprueba todas las llamadas que establecen `preview: false`. Estos cambios se ejecutan sin una segunda comprobación del modelo ni confirmación humana. Mantén la ejecución inmediata solo en las acciones que el anfitrión pueda autorizar de forma segura en esas condiciones.

La validación de entradas puede aceptar seis personas aunque el usuario haya pedido cuatro. Durante la [aprobación](../typescript/approval.md#request-approval-in-chat), muestra con exactitud qué se va a cambiar y en qué condiciones. Vuelve a comprobar los permisos y las reglas de negocio al ejecutar la operación y confirma el cambio con el comprobante del servicio.
