---
title: "Por qué creamos Agent Inside"
sourceRevision: 9904b2554d45c673bf37dd9da7ff4d58edbbab034a82cd9acd251ebe10ad4150
---

El encargado de un restaurante pregunta «¿Tenemos mesa para cuatro mañana a las siete?». La aplicación ya sabe consultar la disponibilidad. Conoce el restaurante donde trabaja el encargado, qué días abre y qué mesas están libres.

Lo difícil era decidir **cuándo llamar a esa función**. El modelo puede proponer una fecha válida para el día equivocado. Un esquema comprueba el formato de la fecha y un revisor puede detectar la discrepancia. Solo el servicio de reservas puede comprobar la disponibilidad en tiempo real y los permisos actuales del encargado.

«Resérvala» exige otra decisión. Si alguien reserva la mesa mientras el encargado lee la vista previa, el servicio debe rechazar la escritura obsoleta. La confirmación registra lo que aceptó el usuario, pero por sí sola no bloquea la mesa. Consulta [cómo confirmar una acción con control de versiones](typescript/confirmation.md).

[ToolLoopAgent de AI SDK](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent) ofrece controles por paso. [Deep Agents](https://docs.langchain.com/oss/javascript/deepagents/overview) permite resumir el contexto. El [ciclo de turnos de Codex](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/session/turn.rs) y el [gestor del historial](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/context_manager/history.rs) nos ayudaron a distinguir un turno de la conversación que se ha guardado. Para una comparación más detallada, consulta las [notas de diseño de TypeScript](../sdk/typescript/core/src/codex.md).

## Compartir una acción de reserva

Supongamos que usas AI SDK para el chat y el SDK oficial de MCP para HTTP. Una nueva regla permite al cliente consultar precios por MCP, pero exige confirmar desde la aplicación cualquier cambio de reserva.

| Trabajo | Con registros separados | Con Agent Inside |
| --- | --- | --- |
| Ofrecer un presupuesto | Vincula la misma función de presupuesto y el mismo esquema de entrada a ambos registros. | Añade un permiso de vista previa a [una acción](typescript/tools.md#ask-what-would-change). Ambos adaptadores exponen `preview_update`. |
| Restringir el acceso | Aplica la política al chat, al descubrimiento de MCP y a las llamadas directas. | Pasa el catálogo a ambos adaptadores. Determina los permisos de cada solicitante a partir de su sesión o token. |
| Confirmar en el chat | Guarda el cambio propuesto y compara las condiciones vigentes cuando se apruebe. | Proporciona un almacén de hilos con bloqueo. El agente guarda la orden y solicita una nueva decisión si la vista previa cambia. |
| Guardar la reserva | Comprueba la propiedad, la versión y la idempotencia en el servicio. | Mantén esas comprobaciones. La acción recibe la versión aprobada y la clave de idempotencia. |

Si la integración ya centraliza estas comprobaciones, el ahorro puede ser pequeño. También puedes [ofrecer solo MCP](../sdk/typescript/mcp/README.md#connect-a-route) sin ejecutar un agente. Para el chat, [mide el impacto de las decisiones adicionales](../eval/README.md#compare-with-ai-sdk) según tus límites de latencia y coste.

## Límites de ejecución

El agente define las operaciones disponibles y el proveedor. Cada ejecución corresponde a un intento de ejecutar un comando. Un hilo conecta las ejecuciones de una conversación autorizada. Una ejecución aislada usa la misma política, el mismo bucle y la misma contabilidad sin leer ni guardar el historial del chat. Cada ejecución devuelve un `RunResult`.

| Límite | Contrato |
| --- | --- |
| Anfitrión → Herramientas | Se resuelven las identidades y los servicios de confianza, según las solicitudes recibidas. Se verifican las reglas de negocio durante la operación. |
| Chat y MCP → herramientas | Comparte la validación, los permisos, la aprobación y la selección de campos del resultado público. Los clientes MCP controlan su propio bucle. |
| Hilo → ejecución | Adquiere el bloqueo por propietario antes de determinar el acceso actual. Guarda las evidencias y los recibos sin objetos de servicio ni permisos. |
| Ejecución → proveedor | Verifique las capacidades del modelo antes de proceder con el enrutamiento. No incluya los detalles relacionados con el transporte y el proveedor en la política de ejecución. |
| Ejecución → Uso | Liquida el consumo una sola vez, incluso si se cancela la operación, falla el guardado o se cierra el flujo. Los observadores no autorizan operaciones ni liquidan cargos. |
| Ejecución → transporte | Selecciona explícitamente los datos de las respuestas públicas. Mantén las instrucciones, los argumentos y los identificadores de ejecución en el servidor. |

Un punto de control identifica la operación original. Cada nuevo intento tiene su propio identificador de observación y contabiliza solo el trabajo nuevo. La recuperación vuelve a comprobar el propietario, la versión de ejecución y el ámbito de facturación. Antes de continuar, verifica el resultado de las escrituras pendientes de confirmación. El ciclo de vida incluye guardar los datos y liberar el bloqueo incluso después de enviar las cabeceras HTTP.

Consulta [recuperación](typescript/execution.md), [uso](typescript/usage.md) y [pruebas de distribución](../test/README.md). El entorno de ejecución debe depender de los contratos de las operaciones y los proveedores. La integración con los SDK, la conversión de esquemas y la exportación de telemetría corresponden a las capas externas. La [matriz de compatibilidad](typescript/api.md#compatibility-before-10) describe las dependencias instaladas.

## Una reserva en varios turnos

| Situación | Lo que debe hacer el asistente |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| ¿Podemos sentar a cuatro personas a las 7 de la tarde? Sin fecha específica. | Pídale la fecha y espere. Esclarecer un hecho que se ha perdido es un paso positivo. |
| “Mañana”. | Preserve el tiempo y el número de comensales. Compruebe la disponibilidad en tiempo real para mañana. |
| El modelo propone hoy. | Corrige la fecha antes de llamar a la herramienta. Mantén el nivel actual. |
| Una fuente autorizada puede proporcionar información que falte en los datos disponibles. | Léelo y conserva las pruebas que ya se han obtenido. |
| El cliente pregunta por mañana, pero el restaurante solo informa sobre esta noche. | Explica que no puedes consultar la disponibilidad de mañana. No deduzcas que el restaurante está lleno. |
| El modelo realiza cálculos erróneos, basados en resultados válidos. | Revisa los resultados obtenidos. Un modelo más sólido podría ser de ayuda. |
| La revisión no está disponible o se repiten argumentos rechazados sin nuevas evidencias. | Detente antes de enviar la solicitud y contabiliza el trabajo realizado. |

El asistente gestionado mantiene un índice compacto de toda la conversación, además de una ventana separada donde se muestran los últimos mensajes. Un punto de control revisado cubre las conversaciones más antiguas. Los mensajes que se encuentran entre ese punto de control y la ventana de los últimos mensajes permanecen disponibles. Una búsqueda en el pasado representa una instantánea de la situación. Revisa la disponibilidad actual antes de

## El ciclo de un turno

Una ejecución conversacional produce un **turno**. Cada muestreo del modelo de respuesta constituye un **paso**. En las conexiones directas, la conexión principal se encarga de clasificar. Si se configura un `reviewer` independiente, este revisa las propuestas. En caso contrario, la conexión principal también se encarga de la revisión. Si solo se utiliza un modelo, no se configura un clasificador explícito y no hay preguntas de enrutamiento adicionales, [Conexión directa integrada](typescript/providers/chat-completions.md#choose-a-reviewer) puede omitir la clasificación de la dificultad. La respuesta propuesta se sigue revisando. Las comprobaciones basadas en modelos consumen tokens sin gastar pasos de generación.

El [controlador de Rust](../runtime/src/driver.rs) es el que dirige el proceso de turno. El [enlace de TypeScript](../sdk/typescript/core/src/loop/turn.ts) invoca al modelo, a los validadores y a las herramientas necesarias. Este diagrama describe cómo se realiza el chat dentro de la aplicación, utilizando herramientas locales. Los clientes MCP controlan su propio ciclo de procesamiento. Su aplicación asegura el acceso adecuado y la aprobación humana en ambos casos.

```mermaid
flowchart TD
  A["Restore recent history and bounded evidence"] --> B["Classify if needed"]
  B --> S["Select an eligible model"]
  S --> C["Sample at the current tier"]
  C --> D{"Proposal"}
  D -->|Tool calls| E{"One valid offered call or an allowed batch of reads?"}
  E -->|No| X["Record rejection"]
  E -->|Yes| F{"Did review accept every call?"}
  F -->|No| X
  F -->|Yes| G["Check access and apply the confirmation policy"]
  G -->|Rejected| X
  G -->|Reads including previews| H["Feed back results in proposal order"]
  G -->|Action or proposal| T["Return the host reply, status or confirmation request"]
  D -->|Answer| I{"Does the answer pass review?"}
  I -->|Yes| R["Return reply, history and usage"]
  I -->|No| X
  X --> J{"What needs repair?"}
  J -->|Missing detail or limitation| Q["Restrict the next proposal to a question or explanation"]
  J -->|Same lookup rejected twice or only one lookup step left| Q
  J -->|Arguments or lookup| P["Repair within authorized scope at the same tier"]
  J -->|Invalid output or faulty reasoning| M["Promote if a higher tier is available"]
  J -->|Missing review or repeated rejected arguments| L
  H --> K{"Step remaining?"}
  Q --> K
  P --> K
  M --> K
  K -->|Yes| C
  K -->|No| L["Return fallback and usage"]
  D -->|Unavailable| L
```

- **Comienza con algo pequeño, si es necesario.** De forma predeterminada, el clasificador exige una confianza mínima de 0,8 para elegir el nivel rutinario. Si no hay un dictamen claro, se exige al menos el nivel de razonamiento. Una decisión explícita a favor del nivel avanzado tiene prioridad. Para las preguntas de seguimiento, el clasificador recibe texto reciente, hasta seis mensajes de 512 unidades de código UTF-16 cada uno. La redacción por sí sola nunca impone un nivel. Opcionalmente, `reasoningSignal(question, hasPriorContext)` puede exigir un nivel mínimo específico de la aplicación.
- **Verifique antes de ejecutarlo.** De forma predeterminada, se realiza una sola llamada local. Con [Lecturas paralelas](typescript/execution.md#parallel-reads), el entorno de ejecución valida todo el lote y revisa cada lectura por separado antes de iniciar ninguna. Se rechazan los lotes que mezclan lecturas y escrituras. Es posible que el proveedor ya haya ejecutado herramientas en el servidor. Sus resultados se reproducen.
- **Mantén el progreso.** Una lectura exitosa, un argumento corregido, una nueva búsqueda, una aclaración o explicación, se mantienen en el nivel actual. Una salida de modelo inválida, una tarea mal comprendida, hechos no compatibles o razonamientos erróneos pueden llevar a un descenso de nivel. Un veredicto de `lookup` puede requerir otra lectura autorizada antes de poder realizar una escritura.
- **Cuente cada generación.** La ruta gestionada AI SDK tiene por defecto cuatro pasos. [Catálogos de solo lectura, con múltiples lecturas y un esquema de salida público.](typescript/tools.md#reviewing-related-reads) Se requiere cinco pasos. Cuando queda una generación de información necesaria para completar el proceso, el agente utiliza esa información para explicar qué falta. El revisor aún revisa esa explicación. Los planes estructurados tienen por defecto dos propuestas, con espacio para una versión final. Un `maxSteps` explícito incluye las versiones preliminares y las correcciones necesarias.
- **Trabajar de manera segura.** Una reseña faltante significa que la ronda termina sin que se pueda realizar ninguna acción. Repetir argumentos rechazados sin nuevas pruebas también termina con la ronda sin que se pueda enviar ningún mensaje. Echar algo desde un instrumento también termina con la ronda. Regresar a `undefined` rechaza la llamada; por lo tanto, hay que hacerlo antes de que ocurran cualquier efecto secundario. El anfitrión debe autorizar las operaciones y asegurar

El clasificador recibe la pregunta, los mensajes recientes y la marca de contexto previo. Los mensajes visibles para el modelo son enviados, incluyendo los resultados del instrumento y la propuesta. Solo se proporcionan datos autorizados para ambos servicios. Los hooks `retain` y `references` del instrumento afectan la historia posterior. Estos hooks no eliminan los resultados actuales del instrumento.

[Guía de desarrollo](README.md)
