---
title: "Migrar hilos guardados"
sourceRevision: 0b60fec8b1c88d5f39e811ddea303feb1d4b5270e94021031c8b05fc355a1866
---

## Añadir lecturas a un chat guardado

Conserva el ID del hilo, la versión del contrato y el ámbito de almacenamiento del usuario autenticado y el recurso. Un chat sin propuestas guardadas, reservas de ejecución ni comprobantes puede reanudarse con lecturas adicionales si siguen disponibles todos los nombres de herramienta autorizados antes.

- `restore` solo lee el chat. El siguiente guardado correcto registra el conjunto ampliado. A partir de entonces, reducir el conjunto, cambiar un nombre o retirar un permiso provoca `thread_conflict`.
- Inicia otro chat para una acción recién autorizada. Añadirla a un chat guardado provoca `thread_conflict` en `restore`, `run` y `stream` incluso con la vista previa activada. Así se evita que peticiones anteriores activen la nueva acción en otro turno. Puedes seguir el chat original con sus herramientas originales.
- Una propuesta guardada (incluso caducada), una reserva de ejecución o un comprobante requieren exactamente los nombres autorizados originales. Usa la configuración original para resolver o recuperar esas operaciones. La disponibilidad de herramientas debe mantenerse estable durante todo el turno guardado.

El SDK ve nombres autorizados. No distingue un registro nuevo de un permiso recién concedido ni detecta una sustitución solo por el nombre. Verifica el acceso en la aplicación en cada solicitud. Si cambian los privilegios y ya no es seguro reutilizar el contexto, inicia otro hilo. Cambia la versión del contrato si sustituyes una herramienta por otra incompatible.

## Cambiar de entorno con seguridad

Compara los formatos de almacenamiento y contratos antiguos y nuevos. Si ambos son compatibles y [los mismos usuarios conservan el acceso a las mismas herramientas](#compatible-storage-formats), mantén la versión del contrato para transferir el historial y las propuestas pendientes.

Si los formatos son incompatibles o cambian el significado de una entrada o las condiciones de actualización, sigue estos pasos.

1. Deja de aceptar nuevas solicitudes de cambio en el entorno antiguo. Sigue aceptando allí decisiones sobre las propuestas ya mostradas.
2. Espera a que los usuarios decidan y termina de tramitar esas decisiones, o deja caducar las propuestas. Nunca reutilices una aprobación con un contrato de herramienta modificado.
3. Para cada operación de resultado desconocido, busca el comprobante en el servicio de reservas por ID de propuesta. Si comenzó una escritura, verifica el resultado incluso tras caducar la aprobación. Un conflicto no basta para demostrar que la escritura falló.
4. Asigna una versión nueva del contrato a la especificación modificada. Si los formatos son incompatibles, usa almacenes o prefijos de claves distintos para cada entorno.
5. Antes de redirigir el tráfico, verifica los controles de acceso, la aprobación, el rechazo y la recuperación con una reserva de prueba en el entorno nuevo.

### Formatos de almacenamiento compatibles

Conserva el ámbito del propietario y la versión del contrato. Mantén los nombres autorizados salvo al [añadir lecturas a un chat guardado](#add-reads-to-a-saved-chat). Las propuestas pendientes y las escrituras con ejecución reservada también requieren el ID original de herramienta. Si algo no coincide, el SDK se detiene antes de la vista previa, la ejecución o la recuperación. Genera una excepción y registra `thread_conflict` si hay un registrador configurado. Ante una solicitud válida en conflicto, el manejador HTTP devuelve HTTP 409 o un evento de error SSE.

### Formatos de almacenamiento incompatibles

El SDK actual no restaura instantáneas de texto de v0.6.1, hilos anteriores ni registros transitorios `{state, version}`. No hay conversión automática. Usa el SDK anterior y el almacenamiento original para recuperar esos registros, incluidos los de ID de hilo personalizados. Nunca deduzcas un ID de herramienta ausente de la lista actual.

En el entorno nuevo, limita el almacenamiento al usuario autenticado y al recurso de destino. Usa los UUID que genera el SDK o [elige un UUID nuevo para la primera pregunta](reference/http.md#requests). El manejador HTTP devuelve 400 si el ID del hilo no es un UUID o si se usa el formato antiguo de las solicitudes de decisión.

Para volver atrás, detén primero las escrituras en el entorno nuevo y comprueba las operaciones de resultado desconocido. Accede al almacenamiento antiguo solo con el código antiguo.

## Migrar de 0.x a 1.x

Antes de actualizar, prueba el nuevo SDK con una copia de varias filas representativas en un entorno aislado con servicios simulados. Incluye una propuesta pendiente, una operación con ejecución reservada y un comprobante de una operación completada. Comprueba que el acceso siga limitado al mismo usuario y recurso, que al reabrir el hilo no se escriba nada y que solo se pueda confirmar una propuesta con una decisión válida. La [garantía de compatibilidad de la serie 1.x](compatibility.md) se aplica a partir de las filas guardadas con la versión 1.0.0. Los datos de prueba previos al lanzamiento solo cubren algunas compilaciones anteriores.

Distingue las siguientes versiones.

| Valor | Quién lo determina y para qué sirve |
| --- | --- |
| Versión del SDK | Elige el paquete de npm o la distribución de Python. |
| Formato de almacenamiento | El SDK lee sus registros de estado opaco y de mensajes. Consérvalos tal como los recibes. |
| Versión del contrato del agente | El anfitrión indica qué versiones de la lógica de negocio son compatibles. |
| Versión del hilo | Al guardar, el almacén comprueba e incrementa este contador en una operación atómica. |
| Versión del protocolo MCP | El cliente y el servidor acuerdan el formato de comunicación. |

Durante un despliegue gradual, dirige las escrituras de cada ámbito de almacenamiento a una sola generación de instancias compatibles. Impide que las instancias antiguas accedan a las filas actualizadas por el SDK nuevo, salvo que hayas verificado que aún son compatibles. Para volver atrás, espera a que terminen las operaciones en curso, concilia las escrituras pendientes con el servicio de negocio y conserva el acceso a las filas nuevas mediante un lector compatible. Nunca restaures una instantánea antigua sobre un comprobante más reciente ni repitas una escritura solo porque el SDK anterior no puede abrir el hilo.

## Comprobar las entradas anidadas de las herramientas

Revisa las claves que envían los formularios y clientes existentes. Un error al escribir una clave en los datos anidados de una reserva podría hacer que se usara el número de personas predeterminado. Ahora el SDK rechaza por defecto las claves desconocidas en los [objetos de entrada de Zod](reference/typescript-tools.md) y los [modelos de entrada de Pydantic](reference/python-tools.md) anidados. Si tu aplicación acepta campos adicionales de forma intencionada, declara esa política en el objeto anidado.

## Conservar los valores numéricos de entrada de las acciones

Para representar importes exactos con decimales, usa una cadena como `"70368744177664.01"` o un número entero de céntimos dentro del intervalo seguro. Cuando el SDK recibe el JSON sin procesar del modelo, rechaza los decimales que cambian durante la conversión o que distintos procesos redondean de forma diferente. No puede recuperar los dígitos que el proveedor ya haya redondeado. Al volver a comprobar una propuesta, el SDK considera que `100` y `100.0` representan el mismo importe. Convertir el número en una cadena sigue requiriendo una nueva decisión.

Usa cadenas para los identificadores grandes. Los argumentos de las acciones gestionadas y los campos `changes` de las vistas previas solo admiten números finitos de valor absoluto inferior a 2⁵³. Así, ambos SDK pueden conservar los enteros con exactitud cuando otro proceso reanuda una acción. Por ejemplo, envía `"9007199254740993"` como cadena desde el origen, antes de que JavaScript pueda redondearlo.

Si una acción pendiente antigua contiene valores fuera de ese intervalo, al restaurarla o aprobarla se obtiene `thread_conflict`. Recházala con el ID original o deja que caduque. Si cambias el esquema de entrada, [actualiza la versión del contrato](#switch-environments-safely) y solicita una nueva decisión. Las reservas de ejecución y los comprobantes existentes siguen disponibles para la recuperación.

## Cambios por SDK

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Informar de una revisión obsoleta antes de escribir

Modifica las acciones que devuelven `{ status: 'version_conflict' }` para detener una escritura. Importa `VersionConflictError` desde `@agent-inside/core` y usa `throw new VersionConflictError()` en TypeScript. En Python, impórtala de `agent_inside` y usa `raise VersionConflictError()`. Elimina la variante de conflicto del tipo de retorno. El SDK ahora valida todos los valores devueltos como datos de la aplicación, incluidos los objetos con ese estado.

Antes de actualizar, busca `version_conflict` y prueba que una revisión obsoleta al confirmar produzca cero escrituras y un comprobante `not_executed`. Si el valor anterior cumple el esquema de salida, el SDK podría indicar `executed` aunque no se haya escrito nada.

Usa esta excepción solo si la revisión aprobada está obsoleta y la aplicación no hizo ningún cambio. Las acciones gestionadas indican `not_executed`. En las llamadas directas de ejecución inmediata con `preview: false` o `preview=False`, captura la excepción en la aplicación. Si la escritura pudo completarse, verifica la operación original antes de reintentar.

## Comprobar la aprobación por separado del ID de operación

Antes de actualizar, busca los manejadores que interpretan la mera presencia de `actionId` o `action_id` como una aprobación. Comprueba también la revisión aprobada (`revision`) y vuelve a verificar los permisos y las condiciones antes de escribir. Conserva juntos la revisión y el ID de una misma aprobación. En Python, declara ambos parámetros u omite los dos. En los manejadores que permitan la ejecución inmediata, usa `None` como valor predeterminado de ambos.

| Ejecución | ID de acción del SDK | Revisión del SDK |
| --- | --- | --- |
| Propuesta aprobada | ID de la propuesta revisada | Revisión aprobada |
| Inmediata mediante un agente o MCP | ID de operación guardado | No se proporciona |
| Llamada directa de ejecución inmediata a la función | No se proporciona | No se proporciona |

Guarda los comprobantes por ámbito del solicitante e ID de operación. Si se pierde una respuesta, restaura el hilo con el SDK del anfitrión. El resultado `outcome_unknown` ahora incluye el ID guardado. Actualiza las simulaciones de este resultado del SDK en TypeScript para que proporcionen `actionId`. HTTP y SSE siguen omitiendo el ID para este estado. [Verifica la escritura original](reference/errors.md#when-the-outcome-is-unknown) antes de reintentarlo. Para escrituras inmediatas anteriores, usa la clave original de la aplicación si el servicio nunca recibió el ID del SDK.
