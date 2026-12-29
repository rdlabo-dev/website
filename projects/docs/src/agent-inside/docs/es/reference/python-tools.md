---
title: "Referencia de la API de herramientas (Python)"
sourceRevision: 3deb1f6388c55adc9d1e56ab7df70102273f83d92a0a2e5e2f9e06d244250fbe
---

## Definición de una herramienta

### Identificar una herramienta con `id`

Por ejemplo, `booking.get` identifica la misma operación en distintas solicitudes. El ID es opcional para consultas y obligatorio para herramientas que solicitan aprobación. El nombre de la función indica al modelo y al cliente MCP qué nombre usar al llamar.

### Explicar cuándo llamar a la herramienta en su cadena de documentación

Incluye «por ID» para que los modelos y clientes MCP distingan una consulta de reserva de una búsqueda de disponibilidad. Especifica la moneda o unidad de los precios.

### Comprobar el acceso con `enabled` y `context`

Antes de ejecutar la consulta, el SDK pasa el `context` de la aplicación a `enabled`. Si la comprobación devuelve `False`, la llamada lanza `PermissionError`. Declara `context` después de `*` para separarlo de los argumentos del modelo. Obtén los permisos de la solicitud autenticada y vuelve a comprobar el acceso en el servicio.

Omite `enabled` para permitir por defecto las llamadas directas y el chat. Agent Inside exige una regla de acceso explícita para exponer herramientas a clientes MCP externos. Sin ella, no se puede crear el servidor ni siquiera para una lectura.

| `enabled` | Lectura directa | Chat | MCP |
| --- | --- | --- | --- |
| Omitido | Permitida | Disponible | Falla el registro |
| `True` | Permitida | Disponible | Disponible |
| `False` | Denegada | Oculta | Oculta |
| Predicado | Permitida si es verdadero | Visible si es verdadero | Visible si es verdadero |

Usa `enabled=True` para datos públicos. Para datos privados, mantén la comprobación de permisos aunque la aplicación oculte el botón correspondiente.

### Definir entradas con anotaciones de parámetros

El SDK valida los argumentos según los tipos anotados antes de ejecutar la función. El modelo ve `booking_id` como una cadena obligatoria. Esto lo ayuda a colocar «B42» en el campo correcto al proponer una llamada.

### Definir el resultado público con una anotación de retorno

En una lectura, la descripción de la herramienta incluye el esquema de retorno. El SDK omite los esquemas genéricos como `Any` que no aportan restricciones ni descripciones. Ver `guests` y `total` ayuda al modelo a elegir esta herramienta para preguntas sobre el número de personas o el precio. Incluye solo los campos que el solicitante tenga permiso para ver.

En una acción, el modelo ve la descripción y el esquema de entrada. El SDK excluye el esquema de retorno de la solicitud al modelo y lo usa para validar el resultado después de ejecutar la función.

### Ejecutar la operación en el cuerpo de la función

El `find_booking` de la aplicación debe buscar el ID entre las reservas autorizadas del comensal. Una lectura síncrona devuelve un valor directamente. Usa `await` para lecturas asíncronas.

### Nombre de la función, `id` y `action_id`

| Identificador | Ejemplo | Finalidad |
| --- | --- | --- |
| Nombre de la función | `update_booking` | Nombre que invoca un modelo o cliente MCP. |
| `id` | `"booking.update"` | Identificador estable de la herramienta. Obligatorio para acciones y opcional para lecturas. |
| `action_id` | `result.action_id` | Identifica una operación. Para las decisiones, usa el ID que revisó el usuario. |

Conserva el nombre y el ID al reanudar la conversación. Los agentes y servidores MCP rechazan los ID duplicados, incluidos los de consultas.

## Opciones y llamadas

### Opciones de `@tool()` y anotaciones de función

| Definición | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `id` | string | Acciones | Ninguno | Identificador estable y único dentro del registro. |
| Cadena de documentación | str | Chat y MCP | Ninguno | Explica cuándo llamar a la herramienta. |
| `enabled` | Booleano o predicado | MCP | [Depende del solicitante](#check-access-with-enabled-and-context) | Comprueba el contexto del solicitante actual. |
| Anotaciones de parámetros | Tipos de Python | Entradas | — | Validan los argumentos. Usa valores predeterminados para los parámetros opcionales. |
| Anotación de retorno | Tipo de Python | Sí | — | Valida el resultado público. |
| `preview` | Función | Acciones | Sin aprobación | Calcula la [propuesta](../python/approval.md#ask-for-approval-before-running-a-tool) sin escribir. |

Pasa `id`, `enabled` y `preview` al decorador. La cadena de documentación y las anotaciones de la función aportan la descripción y los esquemas. Usa `inputs` para inspeccionar el modelo de entrada. Consulta la [referencia de Python](../reference/python.md#tool).

### Argumentos de `preview` y de la función de la herramienta

La vista previa recibe las entradas por nombre y `context`. Si usas los parámetros inyectados `context`, `revision` y `action_id`, decláralos de modo que solo se puedan pasar por nombre. Declara tanto `revision` como `action_id` u omite los dos. Las escrituras aprobadas reciben ambos. Las escrituras inmediatas mediante agentes y MCP solo reciben `action_id` si se ha declarado. Las llamadas directas de ejecución inmediata no reciben ninguno. El ID por sí solo no demuestra que haya aprobación. Durante la ejecución, el SDK comprueba si los parámetros de aprobación obligatorios impiden la ejecución inmediata.

### Opciones de llamada directa

Pasa los controles de acción por nombre. Activa DEBUG en el registrador `agent_inside.tools` para rastrear lecturas directas y acciones. Los manejadores asíncronos usan la cancelación de tareas de Python.

| Argumento | Tipo | Obligatorio | Valor predeterminado | Descripción |
| --- | --- | --- | --- | --- |
| `context` | Definido por la aplicación | Si hace falta | Ninguno | Permisos y servicios actuales. |
| `storage` | [Almacenamiento de hilos](../python/storage.md) | Propuesta, decisión y recuperación | Ninguno | Limita el ámbito al solicitante y al recurso. |
| `version` | string | No | `id` de la herramienta | Versión del contrato para acciones guardadas. |
| `preview` | Boolean | No | `True` | Solicita aprobación para una propuesta nueva. |
| `approval_timeout_ms` | Entero | No | 900000 | Duración positiva en milisegundos por propuesta. |
| `action_id` | string | Decisión | — | Identifica la propuesta pendiente. |
| `action` | string | Decisión | — | `approve` o `reject`. |

### Argumentos y valores de retorno de llamadas directas

Espera siempre a que terminen las acciones. Los comprobadores de tipos verifican las opciones de almacenamiento y decisión e infieren el tipo de retorno a partir de `preview`. El SDK comprueba las entradas de negocio de la acción y el contexto obligatorio en tiempo de ejecución. Usa el `context` autenticado actual y el mismo ámbito de `storage` al guardar una propuesta, tomar una decisión y restaurar el hilo.

#### Consultar una reserva

`get_booking("B42", context=context, storage=storage)` devuelve la reserva validada. Las lecturas aceptan `context` si se ha declarado y conservan la forma de llamada original, síncrona o asíncrona. Una lectura directa ignora el argumento opcional `storage` salvo que la función lo declare como entrada. Si no necesitas `storage`, omítelo para que los comprobadores de tipos verifiquen los argumentos originales y el `context` obligatorio. En Python, `ParamSpec` no permite añadir a una firma arbitraria un argumento que solo se pueda pasar por nombre. Aunque añadas `storage=`, el SDK sigue validando las entradas y exigiendo `context` en tiempo de ejecución si se declaró obligatorio.

#### Solicitar aprobación

`await update_booking(4, context=context, storage=storage)` devuelve un [Result](python-agent.md#result). Muestra la propuesta si el estado es `pending`. Envía argumentos JSON. Los validadores pueden producir modelos Pydantic, fechas, fechas con hora y decimales finitos.

#### Aprobar o rechazar

`await update_booking(action_id=action_id, action="approve", context=context, storage=storage)` devuelve un [Result](python-agent.md#result). Omite los argumentos originales. Usa `"reject"` para rechazar. Un nuevo resultado `pending` requiere otra decisión. Solo `executed` confirma una escritura.

#### Restaurar

`await update_booking.restore(thread_id, context=context, storage=storage)` recibe el ID del hilo como primer argumento. Devuelve el resultado guardado o `None` si no hay ninguna operación actual.

#### Ejecutar de inmediato

La función de devolución de llamada `preview` calcula la propuesta. Solo el código de confianza del anfitrión puede pasar `preview=False` para omitir la aprobación si la aplicación autoriza la ejecución inmediata. Asigna valores predeterminados a `revision` y `action_id` y gestiona su ausencia. Omite `version` y `approval_timeout_ms`. La llamada devuelve la salida validada. Si el manejador lanza `VersionConflictError`, captúrala en la aplicación. Usa la [aprobación con almacenamiento](../python/approval.md) para una recuperación persistente.

### Esquemas

En registros, un [TypedDict](../../test/tools.py) puede exponer horarios disponibles y precios sin revelar notas privadas.

El SDK conserva las restricciones de `Annotated` de Pydantic, los validadores y los serializadores. Las llamadas directas de Python usan los nombres de los parámetros y devuelven valores de Python validados. Los agentes y clientes MCP usan los alias de entrada del esquema y reciben resultados serializados. Evita efectos secundarios en validadores y fábricas de valores predeterminados porque el SDK puede repetir la validación al tramitar la aprobación.

Usa una cadena única y no vacía para cada alias de entrada. Por ejemplo, `quantity: Annotated[int, Field(validation_alias="units")]` acepta `quantity=2` en Python y `{"units": 2}` por MCP. La aprobación guarda el JSON original y lo valida de nuevo al aprobar la propuesta. No se admiten rutas ni alternativas de alias.

Los modelos de entrada anidados de Pydantic rechazan las claves inesperadas por defecto. Por ejemplo, un error al escribir la clave del número de personas no hace que se use el valor predeterminado sin avisar. El SDK respeta la configuración explícita de `extra` en el modelo anidado. El filtrado de la salida es independiente de esta comprobación de la entrada.

Dentro de `OnErrorOmit` o de un mecanismo que proporciona un valor predeterminado si falla la validación, el SDK conserva la política del propio modelo sobre los campos adicionales. Introducir un nuevo error de validación podría eliminar una reserva válida de una lista sin avisar. Evita omitir las entradas no válidas al sustituir una lista completa. Con `request_input`, MCP sigue comprobando el esquema anunciado antes de solicitar los datos y puede rechazar una solicitud con campos adicionales.

Para indicar importes exactos, pasa una cadena decimal a un parámetro de tipo `Decimal`. El SDK rechaza las entradas numéricas que se redondean de forma distinta al convertirlas desde JSON, incluidos los argumentos que proporciona un cliente MCP o un modelo personalizado.

Admite `context` del solicitante solo como argumento por nombre. El SDK lo pasa separado de los argumentos del modelo.
