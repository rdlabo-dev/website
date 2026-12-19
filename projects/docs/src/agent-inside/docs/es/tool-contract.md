---
title: "Contrato de herramientas portable"
sourceRevision: e31c1ffdf667f5c05e42aeb403489a7e82572879f78cf4ace491430edab39262
---

«¿Qué mesas quedan libres?» consulta datos. «Pon cuatro» prepara el formulario. «Cambia mi reserva» puede dar lugar a una escritura. Declara estas diferencias una sola vez para que cada adaptador sepa cómo tratar la solicitud.

Para ver ejemplos de implementación, consulte [herramientas de TypeScript](typescript/tools.md) y [funciones de Python](python/tools.md).

## Envío a ejecución

La lectura permite recuperar datos, sin que se produzcan cambios en la información. Solo se pueden realizar operaciones de lectura. Una propuesta devuelve argumentos validados al host, sin que sea necesario ejecutar ningún proceso de tratamiento de datos. Una acción, por su parte, puede cambiar el estado del negocio. Los adaptadores de proveedores describen estas herramientas y permiten la traducción de mensajes

1. Ofrece solo herramientas habilitadas dentro del ámbito verificado de las credenciales. Aplica el mismo control a llamadas directas y vuelve a verificar el destino antes de ejecutar.
2. Valida la entrada del proveedor y aplica transformaciones de esquema una vez por invocación. Detente ante fallos. Guarda una instantánea JSON independiente como prueba y para reproducir la operación. Usa el valor validado para la vista previa y ejecución.
3. Determina si hace falta aprobación. Las acciones TypeScript con vista previa sin política explícita la requieren. Las políticas explícitas son required, not_required o una función que devuelve uno de esos valores. El host puede exigir otra aprobación. Las decisiones no válidas detienen la ejecución.
4. Se requiere una vista previa cuando el proceso de aprobación es necesario y es dinámico. Se debe detener el proceso si la vista previa o el canal de aprobación confiable no están disponibles.
5. Revisar nuevamente el acceso y la cancelación antes de invocar al controlador correspondiente. Validar el resultado final antes de proyectarlo en el modelo. Un flujo asincrónico solo proporciona el último elemento producido. Un flujo vacío no produce ningún resultado. Dejar de procesar los elementos producidos durante interrupciones o fallos, incluyendo casos de tiempo de espera excesivo.

## Vista previa y aprobación

La vista previa es de solo lectura e incluye una revisión y un resumen con contenido, un objeto de cambios con una clave por campo y, opcionalmente, advertencias en un array de cadenas. Cada cambio incluye el valor anterior, el posterior o ambos en formato JSON. Rechaza las representaciones JSON con pérdida de datos, los números no finitos y las vistas previas excesivamente grandes. El límite por vista previa es de 16 KiB de JSON compacto en UTF-8. Los datos de la vista previa nunca sustituyen a la entrada de ejecución.

Excluye las pruebas de aprobación y la revisión interna de las entradas del modelo y los resultados externos. El chat deriva una lectura de una acción con vista previa en Python y cuando TypeScript omite `approval`. Hereda el acceso de la acción. Para estimaciones independientes o MCP registra otra lectura. Esta devuelve solo resumen, cambios y advertencias. El host debe autorizar la divulgación de cada campo anidado. Una previsión nunca consume aprobaciones ni invoca el controlador de la acción. La aplicación debe mantener la vista previa sin efectos secundarios. Para pedir una decisión al modelo envía solo los campos visibles pertinentes. Su decisión de continuar no sustituye la aprobación humana.

La aprobación debe estar vinculada al principal, al inquilino, al nombre de la herramienta, a la versión del contrato, a los datos normalizados y a la vista previa completa. Al reanudar la operación, se deben verificar la identidad, los permisos actuales y la fecha de vencimiento. Se debe validar nuevamente los datos guardados y comparar el resultado normalizado con los datos reales. Se recalcula la vista previa a partir de los datos reales. Se comparan todos los campos de forma recursiva, ignorando el orden de los objetos y manteniendo el orden del array. Si hay cambios en la vista previa, es necesario

Rust tiene la capacidad de tomar decisiones de coincidencia y transición de forma portátil. El host proporciona los datos en tiempo real y afirma de manera atomica la operación aprobada una vez. La versión aprobada se pasa como expectedVersion, y se mantiene una clave de idempotencia para esa operación. La empresa API debe garantizar que la versión se mantenga durante el proceso de actualización y de eliminación de duplicados. En caso de conflicto, es necesario realizar una nueva previsualización y aprobación antes de intentar nuevamente la operación. El tiempo de ejecución por sí solo no puede garantizar una entrega precisa una vez

## Recuperación

La cancelación o interrupción antes de que el handler se ejecute significa que no se realizan ninguna operaciones. Después de la ejecución del handler, si se pierde la respuesta o se interrumpe la operación sin que se determine un resultado definitivo, el resultado se considera “desconocido”. Es necesario reconciliar los datos con el sistema de negocios antes de intentar nuevamente la operación. Una operación que no se resuelve permanece como “desconocida”. Una operación que se realiza con éxito permanece como exitosa, incluso si la validación de

En TypeScript, después de que se produzca una ejecución independiente o una llamada a MCP, el `reconcile` configurado puede verificar la clave de negocio original en la misma solicitud. Una desconexión puede impedir que esta verificación se realice. Para solicitudes posteriores, es necesario almacenar la clave y el resultado de manera duradera, y autorizar cualquier búsqueda de estado. Las acciones de la versión Python utilizan el [diario del host](python/confirmation.md). Estos dos enlaces no intercambian registros pendientes.

## Estado de conformidad

Ejecuta `npm run conformance` tras compilar. [Casos de inventario](../test/fixtures/stock.v1.json) comprueban la validación y la ejecución en Workers, OpenRouter, AI SDK y MCP. Las pruebas de SDK cubren la mutación de argumentos, la normalización y el cierre del flujo.

Los valores [casos de aprobación](../test/fixtures/tool-contract/approval.v1.json) permiten distinguir las llamadas al controlador de las escrituras condicionales exitosas. Se deben reproducir en el agente TypeScript, en el diario nativo Rust y en el enlace Python. Es necesario verificar que las revisiones, las tarifas, los objetivos y las advertencias cambiados requieran una nueva decisión (T05–T08). Solo el orden de los objetos puede garantizar que la aprobación sea válida (T19). Además, se debe indicar si existe un conflicto en la escritura condicional, para que se solicite una nueva aprobación sin que se produzca ningún cambio (T24).

## Coste de las declaraciones y la inferencia

Se ejecuta `node eval/tool-contract.mjs` después de una compilación. Utiliza respuestas basadas en scripts y las mismas operaciones de inventario para todas las tres políticas. La opción `--tokens` utiliza un paquete `js-tiktoken` instalado localmente. Los siguientes datos corresponden a la versión 1.0.21, con el codificador o200k_base. Estos datos describen el conjunto de herramientas JSON, incluyendo las declaraciones de adaptadores. No se trata de datos relacionados con la facturación de proveedores.

| Operaciones registradas | SDK bytes | SDK tokens | Workers bytes | Workers tokens |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 2,651 | 642 | 4,030 | 926 |
| 50 | 13,331 | 3,202 | 14,670 | 3,446 |
| 100 | 26,681 | 6,402 | 27,970 | 6,596 |

El arreglo inicial era idéntico, en todos los aspectos, para las acciones inmediatas. Las acciones inmediatas incluían una vista previa de los resultados, así como aquellas que requerían aprobación previa. Cada script utilizaba cinco llamadas a los modelos correspondientes, incluyendo las funciones de clasificación y revisión. Una sola acción utilizaba tres de estas llamadas. No existía ningún herramienta que impidiera el acceso a las informaciones por parte de personas no autoriz

El [Pruebas realizadas por el proveedor](../sdk/typescript/core/test/media-providers.test.mjs) introduce las respuestas en los serializadores reales del SDK. El [Lambda Test](../sdk/typescript/core/test/lambda-approval.test.mjs) utiliza procesos locales, con un almacenamiento compartido para verificar las situaciones de arranque en condiciones adversas, así como para garantizar la independencia de las identidades y la capacidad de reanudar las operaciones en modo concurrente. Ninguno de los tests requiere cred
