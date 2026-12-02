---
title: "Migración"
sourceRevision: "b0800c499ebb62ac033c7ee304692ea9d1a0984559726c5b0c1c68423f14c3c3"
---
# Migración

Las utilidades de base de datos son independientes del kit `0.12.0`. Instale `@rdlabo/workers-mysql` directamente; mantenga `@rdlabo/workers-hono-kit` solo si está utilizando su integración con Hono. `mysql2` está incluido, mientras que `drizzle-orm` sigue siendo un alternativa opcional para `/drizzle` y `/testing`. Los consumidores de TypeScript necesitan las declaraciones de Node que se describen en el [README](https://docs.rdlabo.dev/projects/workers-mysql/docs/readme).

| Importación anterior                        | Nueva importación                         |
| -------------------------------------- | ---------------------------------- |
| `createContainerRuntime` desde la raíz del kit      | `@rdlabo/workers-hono-kit/mysql`   |
| `retryWhenDeadlock` desde la raíz del kit           | `@rdlabo/workers-mysql`            |
| Utilidades de ejecución y de representación de JST de `/db` en el kit | `@rdlabo/workers-mysql`            |
| Utilidades de columnas y configuración de `/db` en el kit | `@rdlabo/workers-mysql/drizzle`    |
| Utilidades de base de referencia de `/db` en el kit             | `@rdlabo/workers-mysql/migrations` |
| Utilidades de base de datos de `/testing` en el kit        | `@rdlabo/workers-mysql/testing`    |

Las rutas anteriores `/db` y las de base de datos en `/testing` siguen disponibles como reexportaciones mantenidas por compatibilidad, con avisos `@deprecated`. No se ha previsto eliminarlas. En código nuevo para Workers, usa los puntos de entrada específicos en lugar de importar el agregado antiguo `/db`. Así, el código de migración exclusivo de Node queda fuera del paquete del Worker. Al actualizar la configuración, cambia `honoDrizzleConfig` por `workersDrizzleConfig`.

Este paquete de bases de datos no requiere la dependencia de No Hono. El contrato de almacenamiento fijo-JST también permanece separado de los husos horarios comerciales configurables; véase [Drizzle and dates](https://docs.rdlabo.dev/projects/workers-mysql/docs/drizzle).
