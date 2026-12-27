---
title: "Compatibilidad en la serie 1.x"
sourceRevision: c38defcb569a5ff9014dee617811e2dcba60774ad6928d9d50cb6095c863915a
---

A partir de la versión 1.0, las versiones de parche corrigen errores y las versiones menores pueden añadir funciones retrocompatibles. El código que use la API documentada debería seguir funcionando tras una actualización. Eliminar una exportación, exigir un argumento nuevo, cambiar la configuración predeterminada de aprobación o añadir un caso a una unión cerrada de resultados o eventos requiere una versión mayor y una guía de migración. Las correcciones pueden hacer que se rechacen solicitudes que ya incumplían las reglas documentadas de validación o autorización.

## Importaciones públicas

Las referencias de [TypeScript](reference/typescript.md) y [Python](reference/python.md) enumeran las firmas y los tipos públicos.

| Importación de TypeScript | Exportaciones en tiempo de ejecución |
| --- | --- |
| `@agent-inside/core` | `createAgent`, `tool`, `memoryStorage`, `durableStorage`, `webStorage`, `AgentError`, `VersionConflictError` |
| `@agent-inside/core/cloudflare` | `workersProvider` |
| `@agent-inside/core/redis` | `redisStorage` |
| `@agent-inside/mcp` | `createMcpServer` |
| `@agent-inside/auth` | `protectMcp` |

| Importación de Python desde `agent-inside` | Nombres públicos |
| --- | --- |
| `agent_inside` | Nombres incluidos en `agent_inside.__all__`, entre ellos `Agent` y `tool` |
| `agent_inside.providers` | `chat`, `create_openai`, `create_google` |
| `agent_inside.redis` | `redis_storage` |
| `agent_inside.mcp` | `create_mcp_server`, `register_tools` |

Los módulos internos, las rutas de los archivos generados y los enlaces nativos pueden cambiar entre versiones. Comprueba la [compatibilidad de las dependencias](dependencies.md) antes de actualizar un proveedor o el SDK de MCP.

## Qué casos se pueden tratar de forma exhaustiva

En ambos SDK, `Result.status`, `StreamEvent.type`, `ProgressStage`, `AgentError.reason` y `AgentError.limitReason` (`limit_reason` en Python) tienen conjuntos cerrados de valores posibles. Añadir, eliminar o cambiar el nombre de un valor requiere una versión mayor. Una versión menor puede añadir metadatos opcionales a `Usage` o a una respuesta HTTP. Sigue procesando los campos existentes e ignora los metadatos desconocidos.

Para los diagnósticos, la serie 1.x mantiene estables los valores publicados de `classification` y `compressionOutcome`. Las estrategias internas de enrutamiento y compresión pueden cambiar.

## Parámetros de las herramientas de Python

Cuando una herramienta necesite el contexto del anfitrión, declara `context` como parámetro que solo se pueda pasar por nombre. En las lecturas, otros nombres como `revision`, `action_id` y `storage` pueden ser entradas de negocio. Una lectura directa ignora el argumento `storage` del solicitante solo si la función no tiene un parámetro con ese nombre.

En las acciones registradas en un agente, declara `revision` y `action_id` como parámetros que solo se puedan pasar por nombre u omite ambos. El SDK excluye estos parámetros y `context` del esquema de entrada de la acción. El decorador reserva `preview`, `storage`, `version`, `approval_timeout_ms`, `action`, `hash`, `expected_version`, `approve` y `reject`. Reservar el nombre de una entrada de negocio existente o convertirla en parámetro del anfitrión requiere una versión mayor.

## Qué se conserva al actualizar

- **Almacenamiento.** Un SDK 1.x más reciente puede cargar hilos guardados por versiones 1.x anteriores si se mantienen el ámbito autenticado, el contrato de herramientas y la versión del contrato. Conserva el estado opaco del hilo e implementa comprobaciones atómicas de versión en `ThreadStorage.save`. La versión del hilo permite detectar escrituras simultáneas. La aplicación define la versión del contrato independientemente de la versión del SDK. Consulta la [migración de hilos guardados](migration.md) antes de cambiar de herramientas o volver a una versión anterior.
- **HTTP.** Sigue usando las [solicitudes, los códigos de estado y los campos de respuesta documentados](reference/http.md). Admite campos de respuesta opcionales adicionales. Basa las decisiones del programa en los estados estructurados y los [motivos de error](reference/errors.md). Los mensajes de texto para los usuarios pueden cambiar.
- **Transmisión.** Considera provisional el contenido de `text` y bórralo al recibir `reset`. Espera el resultado de la transmisión del SDK para obtener la respuesta final y el consumo del turno. En HTTP, gestiona los dos eventos SSE finales (`result` y `error`). Ninguno incluye el consumo. Los límites de los fragmentos, los tiempos y la salida del modelo pueden variar.
- **MCP.** Para una misma versión negociada del protocolo, el SDK mantiene las comprobaciones de visibilidad de las herramientas, la correspondencia de los resultados de lectura y el control de las aprobaciones por parte del anfitrión. Las respuestas de acciones completadas con éxito exponen `status` y `text`. El anfitrión sigue autenticando a los solicitantes y exigiendo los permisos de acceso al confirmar los cambios. Consulta los contratos de servidor de [TypeScript](reference/typescript-mcp.md) y [Python](reference/python-mcp.md).
