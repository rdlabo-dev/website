---
title: "Comprueba la integración del kit con ESLint"
sourceRevision: "9c53bb3945b16d41d6a229b13c9ebd026478c74e33cf090409f9b1771b91adbf"
---
Mantenga los lanzadores de modal, los manejadores de acciones asincrónicas y los errores de formulario consistentes, a medida que su aplicación Ionic Angular crece. `@rdlabo/eslint-plugin-rules` verifica los patrones de llamadas que son compatibles con `@rdlabo/ionic-angular-kit`.

## Habilita las comprobaciones que necesites

En una aplicación de tipo Ionic Angular 9, con Angular / Angular ESLint configurado en las versiones 21–22:

```sh
npm install --save-dev @rdlabo/eslint-plugin-rules@22
```

Combine estas entradas en el archivo `eslint.config.mjs`. Deje intactas las comprobaciones que ya tiene. Estas comprobaciones activan cuatro reglas específicas; elija aquellas que se ajusten a las características de Kit en su aplicación.

```js
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules';

export default tseslint.config(
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    processor: angular.processInlineTemplates,
    plugins: { '@rdlabo/rules': rdlabo },
    rules: {
      '@rdlabo/rules/deny-overlay-create': 'error',
      '@rdlabo/rules/prefer-modal-launcher': 'error',
    },
  },
  {
    files: ['**/*.html'],
    languageOptions: { parser: angular.templateParser },
    plugins: { '@rdlabo/rules': rdlabo },
    rules: {
      '@rdlabo/rules/prefer-disable-handler': 'error',
      '@rdlabo/rules/require-ion-error-text': 'error',
    },
  },
);
```

Estas reglas también están incluidas en `rdlabo.configs.recommended`.

## Centraliza la creación de modales en una función de lanzamiento

La función `deny-overlay-create` informa sobre las llamadas a la función `.create()` en los controladores `ModalController` y `PopoverController`. La función `prefer-modal-launcher` se encarga de verificar que las llamadas a `presentModal` se encuentren dentro de las funciones de tipo `launch*`.

Con las funciones `overlay` y `DetailPage`, provenientes de tu [configuración de overlay](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/storage-overlays), se informa lo siguiente:

```ts
export const openDetail = () => overlay.presentModal(DetailPage);
```

Utilice un lanzador:

```ts
export const launchDetail = () => overlay.presentModal(DetailPage);
```

## Mantén las acciones asíncronas dentro de sus envoltorios

`prefer-disable-handler` indica que se trata de una acción que no debe ser ejecutada.

```html
<ion-button type="button" (click)="vm.refresh()">Refresh</ion-button>
```

Exhiba el helper `disableHandler` del kit en tu componente o ViewModel. Luego, pasa el evento y el trabajo asincrónico a ese helper.

```ts
import { disableHandler } from '@rdlabo/ionic-angular-kit';

// Dentro del componente o del ViewModel:
readonly disableHandler = disableHandler;
```

```html
<ion-button type="button" (click)="vm.disableHandler($event, vm.refresh())">Refresh</ion-button>
```

La regla comprueba la llamada al envoltorio. El comportamiento de la tarea asíncrona queda fuera de esta comprobación. Gestiona el envío en `(submit)` del formulario y utiliza un `ion-button type="submit"`.

## Usa el adaptador correspondiente de Signal Forms

Por defecto, `require-ion-error-text` requiere que haya un texto de error asignado a los controles de Ionic que contengan `[formField]`.

En las aplicaciones de Angular 22 que utilizan [Kit Signal Forms](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms), importa `FormField` y `KitIonicFormField` en cada componente relevante. Además, instala la función `provideKitIonicSignalForms()`. Luego, sobreescribe esta entrada en los `rules` de la configuración HTML.

```js
'@rdlabo/rules/require-ion-error-text': [
  'error',
  { formFieldProvidesErrorText: true },
],
```

Esta opción indica que el adaptador proporciona el texto de error correspondiente. ESLint no verifica las importaciones o proveedores utilizados por el adaptador.

## Añade las reglas de ViewModel si utilizas ese patrón

Si su aplicación utiliza una arquitectura `ViewModelStore`, agregue [require-viewmodel](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel) y [no-component-writable-signal](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal). Configure estos componentes en torno a la base de datos ViewModel de su aplicación. `ViewModelStore` no es un componente que puede ser exportado desde el Kit.

## Ejecuta las comprobaciones en CI

Después de instalar las dependencias, ejecuta lo siguiente tanto en local como en CI:

```sh
npx eslint 'src/**/*.{ts,html}' --max-warnings 0
```

Ajuste la ruta de origen de su aplicación. Para obtener la lista completa de las políticas recomendadas, consulte [ESLint configuration](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration). Para conocer las opciones de reglas disponibles, vea [rule options](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules).
