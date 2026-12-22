---
title: "Recuperación"
sourceRevision: a026e7c60f3af482b8eddc75a57a8f861d6668832b8f35bb6093d0f147f20217
---

Si se pierde la conexión al guardar una reserva, vuelve a abrir el hilo original con el mismo propietario autorizado y llama a `restore`. No repitas la escritura. Actualiza la pantalla con el resultado por separado del texto generado.

| Resultado | Qué hacer |
| --- | --- |
| Oferta pendiente | Muestra toda la vista previa y espera una decisión explícita. |
| Acción completada | Muestra la confirmación y vuelve a cargar el registro. Si falla, repite solo la lectura. |
| Rechazada o sin ejecutar con certeza | Informa al cliente de que no se realizó el cambio. |
| `outcome_unknown` | Mantén la operación bloqueada y resuélvela con el servicio original. |
| `thread_conflict` | Verifica propietario, herramientas autorizadas y versión del contrato antes de volver a abrir. |

## Verificar el comprobante

Cada acción ofrece `reconcile` para consultar el comprobante por ID de acción. Devuelve `completed` solo con un comprobante coincidente y `not_executed` solo si la operación original nunca podrá confirmarse. La ausencia del comprobante no demuestra ninguna de las dos cosas. Incluso un fallo tras reclamar la operación de forma persistente y antes de enviarla puede exigir una resolución en el servicio.

Para confirmaciones públicas devuelve los mismos campos `status` y `text` en ejecución y conciliación. Incluye ambos en el esquema de salida. Otros resultados satisfactorios reciben confirmación genérica. Excluye datos privados del mensaje porque se añade a la conversación.

Repetir una decisión idéntica puede devolver el último comprobante. Una decisión obsoleta o contraria no puede escribir. El siguiente turno guardado sustituye la última decisión. Consulta las [pruebas de reinicio](../../test/journey.py).

## Redirigir el tráfico de forma segura

1. Pausa las escrituras nuevas en el despliegue anterior. Resuelve allí las aprobaciones pendientes o deja que caduquen. Concilia las escrituras inciertas con el servicio original antes de reintentar.
2. Separa las instantáneas antiguas. Inicia hilos 0.3 en un espacio de almacenamiento nuevo limitado al usuario autenticado y al recurso. Nunca reutilices una aprobación antigua con una herramienta nueva.
3. Antes de redirigir el tráfico prueba acceso, aprobación, rechazo y recuperación con una reserva de prueba. Para revertir, pausa las escrituras y concilia primero el despliegue nuevo. Abre solo el espacio anterior con el código anterior. Vuelve a revisar los registros de negocio antes de aceptar cambios.

[Guía de desarrollo](../README.md)
