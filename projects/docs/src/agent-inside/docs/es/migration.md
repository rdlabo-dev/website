---
title: "Migrar hilos guardados"
sourceRevision: 26c69d2f568c5994459a162fef5392894c8dd07abedd2f94b29661a70382b1e9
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

En el entorno nuevo, limita el almacenamiento al usuario autenticado y al recurso de destino. Usa UUID generados por el SDK para nuevas conversaciones. El manejador HTTP devuelve 400 para ID de hilo que no sean UUID y solicitudes de decisión antiguas.

Para volver atrás, detén primero las escrituras en el entorno nuevo y comprueba las operaciones de resultado desconocido. Accede al almacenamiento antiguo solo con el código antiguo.

## Cambios por SDK

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Informar de una revisión obsoleta antes de escribir

Modifica las acciones que devuelven `{ status: 'version_conflict' }` para detener una escritura. Importa `VersionConflictError` desde `@agent-inside/core` y usa `throw new VersionConflictError()` en TypeScript. En Python, impórtala de `agent_inside` y usa `raise VersionConflictError()`. Elimina la variante de conflicto del tipo de retorno. El SDK ahora valida todos los valores devueltos como datos de la aplicación, incluidos los objetos con ese estado.

Antes de actualizar, busca `version_conflict` y prueba que una revisión obsoleta al confirmar produzca cero escrituras y un comprobante `not_executed`. Si el valor anterior cumple el esquema de salida, el SDK podría indicar `executed` aunque no se haya escrito nada.

Usa esta excepción solo si la revisión aprobada está obsoleta y la aplicación no hizo ningún cambio. Las acciones gestionadas indican `not_executed`. Para llamadas inmediatas con `preview: false` o `preview=False`, captura la excepción en la aplicación. Si la escritura pudo completarse, verifica la operación original antes de reintentar.
