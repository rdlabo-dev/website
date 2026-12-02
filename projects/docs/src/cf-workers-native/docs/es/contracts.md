---
title: "Contratos del entorno de ejecución"
sourceRevision: "2abd218820f51c815c80bce214eb40a5d2aaa32afe36c5e8b4db1c673bb791be"
---
# API de contratos de funciones

La unidad de compatibilidad es un **perfil nombrado y tipificado**, y no una clase base para cada categoría de API. Un perfil conecta su tipo de API, los casos de comportamiento declarados, las implementaciones y las pruebas relacionadas con ese tipo de API. Una implementación puede ser local, delegada o proporcionada por workerd, sin que sea necesario cambiar el runner de contrato.

La fundación consta de tres partes:

| Parte                             | Responsabilidad                                                              |
| -------------------------------- | --------------------------------------------------------------------------- |
| `Feature<ID, API, Case>`         | Identidades inmutables y nombres de casos; se mantiene la forma original de la API.           |
| `FeatureImplementation<Feature>` | Es necesario implementar la API de manera adecuada y garantizar que se cubra explícitamente cada caso posible.             |
| `openFeature` / `runContract`    | Se realiza el restablecimiento del estado anterior, se realiza la limpieza del ámbito de trabajo, se genera un nuevo ámbito de trabajo para cada caso, y se obtienen |

`FeatureImplementation` es una clase abstracta. Sin embargo, el estado de ciclo de vida pertenece al host, y no a la subclase. Las implementaciones realizan la función `create(scope)`; no pueden sobrescribir las funciones de inicialización o limpieza del host. Las clases y métodos que se encuentran dentro de la API devuelta son ilimitados. No existe un protocolo genérico como `execute(name, args)`, ni un registro global, ni un runner separado para las funcionalidades del motor.

## Añade una función

```ts
import {
  defineFeature,
  FeatureImplementation,
  openFeature,
  type FeatureScope,
} from "cf-workers-native/shared/contracts";
import {
  runContract,
  assertContract,
  type ContractSuite,
} from "cf-workers-native/shared/contracts/testing";

interface TextAPI {
  read(key: string): Promise<string | null>;
}
const text = defineFeature<TextAPI>()("example.text", ["missing"]);

class MemoryText extends FeatureImplementation<typeof text> {
  constructor() {
    super(text, { missing: { status: "supported" } });
  }
  create(scope: FeatureScope): TextAPI {
    const values = new Map<string, string>();
    scope.defer(() => values.clear());
    return { read: async (key) => values.get(key) ?? null };
  }
}

const contract: ContractSuite<typeof text> = {
  feature: text,
  cases: {
    async missing(api) {
      if ((await api.read("absent")) !== null) throw new Error("Expected null");
    },
  },
};
assertContract(await runContract(new MemoryText(), contract));

// El mismo host se puede utilizar fuera de las pruebas.
const session = await openFeature(new MemoryText());
try {
  await session.api.read("key");
} finally {
  await session.dispose();
}
```

La implementación determina el tipo de la API. Quien llama a `openFeature` no puede elegir otro tipo de resultado sin relación con ella. El conjunto de pruebas debe utilizar la misma definición de la función. Las pruebas negativas de compilación de `tests/types/features.ts` comprueban operaciones ausentes, argumentos o resultados erróneos, casos omitidos o inventados y una identidad de función diferente. El comando de comprobación de tipos las verifica con `@ts-expect-error`. Si desaparece un error esperado, falla la compilación. En tiempo de ejecución también se rechazan los objetos de función que no coincidan y la cobertura incompleta. Como sucede con otras API de TypeScript, `any` y las conversiones explícitas no seguras pueden eludir las garantías estáticas.

Exporta una definición por perfil e impórtala donde la necesites. Los identificadores deben describir un ámbito estable. Cambia el identificador si introduces cambios incompatibles en el contrato. Los nombres de los casos representan garantías de comportamiento y no tienen por qué coincidir con los nombres de métodos. El perfil debe documentar lo que **no** garantiza. Superar un pequeño subconjunto de pruebas no demuestra la compatibilidad con todo el servicio de Workers.

## Ciclo de vida y requisitos

`create` admite implementaciones síncronas y asíncronas. Registra cada recurso propio de inmediato con `scope.defer`, también antes de esperar a una operación de configuración que pueda fallar. El host revierte la configuración parcial y libera los recursos de las sesiones correctas en orden inverso al registro. Intenta todas las operaciones de limpieza aunque alguna falle. Varias llamadas de cierre comparten la misma promesa. Al cerrar la función, se aborta `scope.signal` antes de la limpieza. Si fallan tanto la inicialización como la limpieza, se conservan ambos errores en un AggregateError.

El ámbito de una función es independiente del de las solicitudes y del ciclo de vida de los datos. Registra para limpieza una conexión de base de datos externa solo si se ha transferido explícitamente su propiedad. Los proveedores de prueba persistentes deben usar un espacio de nombres aislado propio y registrar su limpieza. Crear un ámbito nuevo por sí solo no restablece un servicio externo. La implementación debe preparar una API independiente para cada llamada a `create`.

Los requisitos son verificaciones ejecutables en la función `create`, y no son cadenas de texto en un registro de capacidades no verificado. Se debe lanzar la excepción `FeatureUnavailable` si una herramienta de entorno requerida no está disponible. El ejemplo de motor verifica `WebAssembly.validate`. Esto detecta la disponibilidad de las herramientas y valida un perfil de comportamiento específico. No proporciona ni emuel comportamiento de V8

`openFeature` espera a que se inicie antes de exponer una sesión. No incluye cancelación de operaciones previas a la inicialización, plazos o cancelaciones arbitrarias. Las implementaciones son responsables de manejar el inicio y sus operaciones; los tiempos límite del framework de pruebas siguen siendo relevantes. El desmontaje de una función no revoca genéricamente los objetos API retenidos. La cancelación de solicitudes y la transmisión de datos siguen siendo responsabilidad del transportador de datos.

## Resultados y reglas de CI

`runContract` prepara un nuevo escenario para cada caso admitido, ejecuta su verificación y siempre realiza la limpieza necesaria. Los resultados incluyen el ID de la función, los IDs de los casos estables, el estado y la razón, además de los fallos en la limpieza.

- `passed`: La expectativa declarada se ha cumplido.
- `failed`: falló la preparación o una aserción. Un error de limpieza también hace que falle el informe.
- `unsupported`: el caso queda explícitamente fuera de la cobertura declarada por la implementación y debe indicarse el motivo. No se ejecuta ni se cuenta como superado.
- `unavailable`: falta una capacidad necesaria en el entorno. Si la implementación declara que el caso es compatible, este estado hace que falle la verificación.

`assertContract` rechaza los casos fallidos o no disponibles, los errores de limpieza y los informes sin casos superados. Un perfil parcial puede declarar casos no compatibles. Si CI exige cobertura total, debe comprobar además que todos tengan el estado `passed`, como en la demostración. Cambiar la cobertura modifica el alcance y requiere revisión. No sirve para ocultar una prueba fallida. Vitest y Playwright siguen ejecutando las pruebas. La capa común es independiente de ambos.

## FetchRuntime

`cf-workers-native/capacitor` exporta `FetchRuntime` para los adaptadores de ejecución personalizados. Las subclases implementan `dispatch(request, env, ctx)` y pueden redefinir `ready` y `close(): void | Promise<void>` para el arranque y la liberación de recursos propios. El constructor conserva el fetch global. Llama directamente al método `fetch` enlazado. Conserva los métodos heredados `fetch`, `drain` y `dispose` para que el ámbito de las URL, las interrupciones, la validación de respuestas, la normalización de HEAD y la limpieza se comporten de forma uniforme. `drain` supervisa el trabajo en segundo plano sin esperar al consumo del cuerpo. El cierre directo no puede detener por la fuerza el código arbitrario de un controlador.

Se utiliza `workersCapacitor` para la configuración de la aplicación. Los contratos de tipo Fetch y KV, que pueden ser reutilizados, se exportan desde los directorios `cloudflare/workers/testing` y `cloudflare/bindings/kv/testing`. Los proveedores de prueba KV deben aislar y limpiar su propio espacio de nombres; crear un nuevo scope no borra el almacenamiento persistente.
