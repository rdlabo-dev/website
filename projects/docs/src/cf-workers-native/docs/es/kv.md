---
title: "Workers KV"
sourceRevision: "a913662843c0a6ceea8859d7bd89a492ae797929673df489eca15c223c4759ea"
---
# Enlace KV local

`LocalStorageKV` implementa el perfil `kv.local.v1` a través de la función común “host”. La API utiliza los nombres de métodos de Workers KV y realiza sobrecarga de dichos métodos. WebView `localStorage` conserva cada valor junto con sus metadatos y fecha de vencimiento. La aplicación selecciona un espacio de nombres estable; la eliminación de las funcionalidades no elimina los datos de la aplicación.

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";
import { openFeature } from "cf-workers-native/shared/contracts";
import { LocalStorageKV } from "cf-workers-native/cloudflare/bindings/kv";
import worker from "./worker";

const kv = await openFeature(new LocalStorageKV("my-app-settings"));
const runtime = workersCapacitor({
  worker,
  baseURL: "https://example.com/api",
  env: { KV: kv.api },
});
// Al cerrar la aplicación: runtime.dispose(); await kv.dispose();
```

El Worker puede asignar a este enlace el tipo exportado `KVNamespace`. El mismo Worker también puede utilizar un enlace real de Workers KV. Esta configuración utiliza ejecución directa: los enlaces que contienen funciones no pueden atravesar mediante clonación estructurada el límite del Worker aislado. Proporcionar RPC para los enlaces queda pendiente como tarea de transporte independiente. Esta implementación conserva el host y el ejecutor comunes.

Con las reglas de envío generadas al compilar, la ejecución en red predeterminada mantiene las operaciones KV en el Worker desplegado. Para usar KV local, selecciona explícitamente las rutas con un array `execution` o, en una aplicación independiente, configura `"local"` para todo el Worker. Después, asigna una política a cada nombre KV de Wrangler en el plugin de compilación mediante `kvExecution: { KV: "local" }` o `kvExecution: { KV: "remote" }`. Si falta una política o no es válida, la compilación falla. Para `local`, proporciona la instancia mediante `env` como en el ejemplo anterior. Con `remote`, las rutas que solo necesitan KV se envían al Worker. Si R2 u otra dependencia del servidor obliga a ejecutar el controlador en remoto, toda la solicitud utiliza el Worker desplegado y su KV en la nube. Los datos locales y remotos son independientes. Consulta la [guía de envío de solicitudes](remote-service-bindings.md).

## API compatible

| Operación                   | Comportamiento                                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `get(key, typeOrOptions?)`  | Resultados en formato de texto predeterminado/explicito, JSON, ArrayBuffer y flujo de bytes. Si faltan las claves, se devuelve null.                                              |
| `get(keys, typeOrOptions?)` | Hasta 100 claves; resultados en formato texto o JSON, incluyendo el valor “null” para las claves que no existen.                                                               |
| `getWithMetadata`           | Los mismos modos de lectura individual y en lote, con metadatos. Si falta una clave, la lectura individual devuelve `{value: null, metadata: null}` y la entrada correspondiente en el lote vale null. |
| `put(key, value, options?)` | String, ArrayBuffer, vistas de bytes con tipo definido, o flujos de bytes; metadatos en formato JSON, opcionalmente; y plazo de vencimiento absoluto o relativo.                          |
| `delete(key)`               | Se eliminan la valor, los metadatos y la fecha de vencimiento al mismo tiempo. Los claves que no existen no causan ningún problema.                                                                |
| `list(options?)`            | Ordenación de claves en formato UTF-8, prefijo, límite (1–1000), cursor de continuación, metadatos y fecha de vencimiento.                                                |

Tanto `expirationTtl` como la fecha absoluta futura de `expiration` requieren un mínimo de 60 segundos. Si se indican ambas, prevalece el TTL. El TTL empieza después de recoger y codificar la entrada, justo antes de publicarla. La caducidad absoluta se valida al invocar la operación y, si ha vencido antes de publicar, la operación se rechaza y se conserva el valor anterior. La caducidad se comprueba al leer y al enumerar las claves, incluso tras iniciar otra sesión. Los registros caducados se eliminan cuando se consultan. Sobrescribir sin opciones borra los metadatos y la caducidad anteriores. Los cursores son tokens locales opacos ligados al espacio de nombres y al prefijo. No son transferibles a Cloudflare. Permiten reanudar la enumeración después de la última clave devuelta. Eliminar claves anteriores no hace que se salte la siguiente. Si hay escrituras concurrentes, la lista no representa una instantánea transaccional.

## Restricciones de la implementación

La validación se realiza en la implementación de la vinculación, independientemente de las pruebas. Se rechazan las claves inválidas, los modos de lectura, las opciones, los límites, la expiración, los metadatos y los modos de almacenamiento en masa. Las claves deben tener un tamaño de 1–512 bytes en formato UTF-8, excluyendo los caracteres `.` y `..`. Los valores no pueden superar los 25 MiB, y los metadatos serializados no pueden superar los 1024 bytes. La cuota de almacenamiento en el navegador puede ser mucho menor. Se acepta un `cacheTtl` válido (al menos 30 segundos), pero no se introduce ninguna memoria caché local. Los campos de opciones desconocidos se rechazan en lugar de ser ignorados silenciosamente.

Los flujos de bytes se codifican en base64 y se comprueba su tamaño de forma incremental antes de publicar el registro. Los fragmentos decodificados no se retienen ni se concatenan en un segundo búfer completo. Una entrada fallida o demasiado grande deja intacto el registro anterior. El valor, la caducidad y los metadatos se serializan en una única escritura. Los errores de cuota y seguridad se propagan sin recurrir a la memoria como alternativa. Los bytes y los metadatos devueltos son copias independientes. Si falta `localStorage` se lanza `FeatureUnavailable`. Los errores de acceso a propiedades también se propagan.

El segundo argumento opcional del constructor permite proporcionar un backend `Storage` existente para las pruebas deterministas. No se introduce un registro genérico de almacenamiento ni una abstracción para el ciclo de vida de la persistencia. Las comprobaciones del entorno de ejecución y las pruebas de fallos del backend están en `tests/unit/kv.test.ts`.

## Límites de compatibilidad y persistencia

`kvContract`, exportado desde `cf-workers-native/cloudflare/bindings/kv/testing`, prueba 18 comportamientos compartidos por el enlace real de workerd local y el adaptador local. `kvTextContract` sigue disponible para el perfil más pequeño `kv.text.v1`. Cada proveedor del contrato debe disponer de un espacio de nombres de prueba vacío y encargarse de su limpieza. Nunca ejecutes estas pruebas con datos de la aplicación. Los límites de caducidad y las rutas de error se prueban por separado. Las pruebas con workerd también esperan a que transcurra un TTL mínimo real.

Este perfil no emula la replicación global, la consistencia eventual, el comportamiento de la caché regional, los límites de velocidad de producción o la sincronización en la nube. Tampoco pretende tener un rendimiento idéntico al de Cloudflare. Las comprobaciones del tamaño de las respuestas en masa se realizan localmente, basadas en los límites de resultados serializados, y no representan una reproducción de los procesos internos de Cloudflare. La API KV está implementada en TypeScript; no incluye el motor V8.

El almacenamiento pertenece a la fuente WebView. Eliminar datos de la aplicación/navegador, desinstalarla, o cambiar la fuente puede causar la pérdida del acceso a los datos. No se garantiza la seguridad de los datos ni su durabilidad en el sistema operativo. Las llamadas a Web Storage son sincrónicas, a través de una API de Promises. Los valores binarios se codifican en formato base64, por lo que valores de gran tamaño pueden causar sobrecarga de memoria y cuotas. Las lecturas de flujo decodifican hasta 48 KiB por cada acción de extracción y liberación; el almacenamiento web devuelve el registro completo codificado. Las escrituras de flujo conservan las partes codificadas hasta que se realice la escritura atómica del almacenamiento. El formato del registro utiliza un prefijo de almacenamiento con versión; no se proporciona la posibilidad de migrar desde el prototipo anterior, que solo utilizaba texto sin formato.

Las pruebas nativas utilizan recursos empaquetados en el WebView de un simulador de iOS y un emulador de Android. Se comprueba además que los datos persisten al recargar el documento en Chromium y WebKit. Estas pruebas no garantizan la persistencia en dispositivos físicos ni tras actualizar la aplicación.

Referencias de Cloudflare: [lectura de KV](https://developers.cloudflare.com/kv/api/read-key-value-pairs/), [escritura en KV](https://developers.cloudflare.com/kv/api/write-key-value-pairs/) y [enumeración de claves](https://developers.cloudflare.com/kv/api/list-keys/). Se comprueban con workerd real la forma de las entradas ausentes en las lecturas en lote con metadatos y la conservación de U+FEFF al inicio de las claves. Al leer una sola clave como texto se conserva la marca BOM inicial. Si se lee como JSON, un BOM al principio provoca el rechazo. Las lecturas en lote eliminan el BOM incluso antes de analizar el JSON. Esa diferencia se reproduce y se prueba para get y getWithMetadata.
