---
title: "Prueba cómo una regla de lint detecta y corrige un error"
sourceRevision: "41b1275a9e1206c3c0eb017e15b8627acc0f4c471d3c0a4e186d79b095b03aa4"
---
Aplica una convención al código: examina un miembro privado de TypeScript, lee los diagnósticos y deja que ESLint lo convierta en un campo privado de JavaScript. El ejercicio utiliza una regla independiente del framework. Puedes probarla sin crear una aplicación Angular o Ionic.

## 1. Crea un proyecto pequeño para probar la regla

Se debe utilizar Node.js 24 y npm. Esta práctica está diseñada para ESLint 10. Consulte [requisitos](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/getting-started) antes de modificar una aplicación ya existente.

```sh
mkdir eslint-rules-demo
cd eslint-rules-demo
npm init -y
npm pkg set type=module
npm install --save-dev @rdlabo/eslint-plugin-rules@22.1.0 eslint@10 typescript@6 typescript-eslint@8
```

Guarde este archivo como `eslint.config.mjs`. Esta regla, que solo utiliza sintaxis, no requiere un proyecto TypeScript ni validación de tipos.

```js
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

export default tseslint.config({
  files: ['**/*.ts'],
  languageOptions: { parser: tseslint.parser },
  plugins: { '@rdlabo/rules': rdlabo },
  rules: { '@rdlabo/rules/deny-soft-private-modifier': 'error' },
});
```

## 2. Observa la regla en acción

Guarda el siguiente contenido en `demo.ts`:

```ts
class Counter {
  private value = 0;

  increment() {
    return ++this.value;
  }
}

console.log(new Counter().increment());
```

```sh
npx eslint demo.ts
```

Espere un estado de salida distinto de cero y dos diagnósticos de `@rdlabo/rules/deny-soft-private-modifier`: uno para la declaración y otro para el acceso a los miembros.

## 3. Aplica y revisa la corrección

```sh
npx eslint demo.ts --fix
npx eslint demo.ts
```

La segunda orden debería funcionar. Verifique `demo.ts`; la declaración y el acceso ahora deberían utilizar un campo privado de JavaScript.

```ts
class Counter {
  #value = 0;

  increment() {
    return ++this.#value;
  }
}

console.log(new Counter().increment());
```

Se trata de una demostración de una sola regla, no de un proyecto completo preparado de antemano. No todas las reglas tienen soluciones automáticas. Revisa los cambios automáticos antes de cometerlos.

## 4. Elige la configuración predefinida adecuada

| Necesidad del proyecto                           | Punto de entrada y configuración predefinida                        |
| -------------------------------------- | --------------------------------------------- |
| Componentes y plantillas de Angular e Ionic | Raíz del paquete, `recommended`                   |
| Límites de gestión de errores de Workers               | `/typescript`, `workers/recommended`          |
| Comprobaciones de regresiones de zona horaria             | `/typescript`, `workers-timezone/recommended` |

Los dos ajustes predefinidos de Workers son opciones independientes. Para trabajos relacionados con zonas horarias, comience con [la biblioteca asociada y el ejercicio de validación de código](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart). El plugin reporta patrones de código; no implementa conversiones en tiempo de ejecución ni reemplaza los tests de la aplicación.

Abra [Configuration](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) para la configuración de Angular/Ionic o Workers. Preserve los selectores de TypeScript y HTML al utilizar el preset de Angular. Habilita el control de calidad de código basado en tipos para las reglas que verifican los tipos de los códigos. Ejecute la orden de control de calidad de su proyecto durante el proceso de prueba continua, e incluya esa información en las instrucciones de codificación para los colaboradores y la IA.

Utilice el [catálogo de reglas](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules) para agregar una política a la vez. Verifique [Migración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration) antes de habilitar una nueva política recomendada en una aplicación existente.
