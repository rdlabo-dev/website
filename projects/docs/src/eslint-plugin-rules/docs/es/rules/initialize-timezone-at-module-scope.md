---
title: "initialize-timezone-at-module-scope"
sourceRevision: "b33ea72210b779dcc522c975bf0339ca4724f3452e5b925298c75f3fa8ef4404"
---
# @rdlabo/rules/initialize-timezone-at-module-scope

> Centraliza la inicialización de @rdlabo/workers-timezone en un único punto en el nivel del módulo.

La función `initializeTimezone()` configura una instancia del módulo en cuestión. No debe ser utilizada dentro de una solicitud, un inquilino, una llamada de retorno o en el ciclo de vida de una clase. La regla de implementación de estas funciones se basa en las importaciones de nombres, alias y espacio de nombres provenientes de `@rdlabo/workers-timezone`.

## Detalles de la regla

Se permiten las siguientes ubicaciones:

- Una sentencia de expresión directamente en el nivel del módulo
- Un inicializador de variable directamente en el nivel del módulo
- Un inicializador de variable exportada en el nivel del módulo

Se reportan las funciones, los manejadores de solicitudes, los IIFEs, los bloques de control, los bloques estáticos de clases, las expresiones anidadas y las exportaciones por defecto. Un archivo puede omitir completamente la inicialización; la regla solo exige que, cuando existe inicialización, haya como máximo un sitio permitido. Si un archivo contiene múltiples sitios de inicialización que, de otra manera, serían válidos, todos los sitios se reportan.

ESLint analiza un archivo a la vez. La regla garantiza que haya, como máximo, un único sitio claro por archivo, y no uno solo en toda la aplicación.

### Incorrecto

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

export default {
  fetch() {
    initializeTimezone({ timeZone: 'Asia/Tokyo' });
  },
};
```

### Correcto

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

export const timezone = initializeTimezone({ timeZone: 'Asia/Tokyo' });
```

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/initialize-timezone-at-module-scope.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/initialize-timezone-at-module-scope.ts)
