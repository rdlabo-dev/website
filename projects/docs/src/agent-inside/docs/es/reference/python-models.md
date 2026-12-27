---
title: "Referencia de la API de modelos (Python)"
sourceRevision: 997297cad9ab68166e3967da1a7654dbfe1f17a5f98f67250b987864f9f18b86
---

## Qué acepta `model`

Empieza con un [modelo de lenguaje](python-model-providers.md) en `Agent()`. Cuando hay un solo modelo, procesa todas las solicitudes sin llamadas de clasificación. Omite `router` en esta configuración.

| Argumento | Valores aceptados |
| --- | --- |
| `model` | Pasa un objeto con un método `generate`. Para el [enrutamiento](#route-questions-by-difficulty), pasa un diccionario con un modelo para cada nivel, `routine`, `reasoning` y `advanced`. |
| `router` | Opcional y solo disponible con tres niveles. Pasa un modelo de lenguaje para clasificar cada pregunta nueva. Por defecto se usa `routine`. |

## Enrutar preguntas por dificultad

| Nivel | Solicitud de ejemplo |
| --- | --- |
| `routine` | «¿A qué hora abre el restaurante?» |
| `reasoning` | «¿Qué menú sale más barato para seis personas con los cargos por servicio?» |
| `advanced` | «Planifica tres cenas para seis comensales con un presupuesto de 300 dólares, teniendo en cuenta las alergias y los horarios de apertura». |

Consulta el [ejemplo de enrutamiento](../python/agent.md#route-questions-by-difficulty) para ver cómo configurar el proveedor y hacer una consulta con varias herramientas.

### Cómo selecciona el SDK un modelo

1. El enrutador recibe la pregunta actual y las instrucciones de clasificación. El SDK excluye los mensajes anteriores, las instrucciones de la aplicación, las herramientas, los adjuntos y los datos de la pantalla. Una pregunta de seguimiento como «¿Y mañana?» puede carecer del contexto necesario para clasificarla.
2. El enrutador devuelve un nivel y una puntuación de confianza. Si la clasificación no es válida o se elige `routine` con una confianza inferior al 80 %, se usa `reasoning`.
3. El modelo elegido recibe el [contexto autorizado](context.md), propone llamadas a herramientas y redacta la respuesta. Si la consulta se completa con éxito, se mantiene el nivel. Una corrección puede subirlo un nivel, hasta `advanced`.

La clasificación añade una solicitud por pregunta, incluidas las de seguimiento en un hilo guardado. Cuenta para el [presupuesto de tokens](../python/agent.md#set-a-token-budget). La aprobación, el rechazo y la restauración omiten la clasificación. El modelo `routine` sigue comprimiendo la conversación aunque proporciones un enrutador independiente.

## Migrar desde la revisión por parte del modelo

Elimina el argumento `reviewer` y las llamadas a `decision()` o `decision_model()`. Los modelos personalizados solo necesitan [`generate`](python-model-providers.md#implement-generate). El SDK ya no llama al método `review()` del modelo personalizado, aunque antes lo usara por defecto para comprobar las propuestas y las afirmaciones de que una operación se había completado. Usa `router` solo para elegir un nivel antes de la generación.

Elimina los manejadores de la etapa de progreso `review`, de `tool.review`, de `answer.review` y de `verdict`.

Comprueba todas las llamadas que establecen `preview=False`. Estos cambios se ejecutan sin una segunda comprobación del modelo ni confirmación humana. Mantén la ejecución inmediata solo en las acciones que el anfitrión pueda autorizar de forma segura en esas condiciones.

La validación de entradas puede aceptar seis personas aunque el usuario haya pedido cuatro. Durante la [aprobación](../python/approval.md#request-approval-in-chat), muestra con exactitud qué se va a cambiar y en qué condiciones. Vuelve a comprobar los permisos y las reglas de negocio al ejecutar la operación y confirma el cambio con el comprobante del servicio.
