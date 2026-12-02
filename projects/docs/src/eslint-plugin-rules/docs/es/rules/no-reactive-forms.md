---
title: "no-reactive-forms"
sourceRevision: "cfcf373aa24fcbb427525bd1e3ee2e765ce568a77b0577dddff91eb9df8d6b75"
---
# @rdlabo/rules/no-reactive-forms

> Prohíbe Reactive Forms de Angular y exige Signal Forms.

Esta regla facilita la migración de Angular Reactive Forms a `@angular/forms/signals`. Reactive Forms requiere que `FormControl` y `FormGroup` mantengan un estado mutable, que a menudo se comparte entre componentes y servicios. Esto dificulta identificar dónde se origina un cambio. Signal Forms conserva el estado del formulario en Signals, de modo que el grafo de dependencias es explícito y reactivo por defecto.

Utilice esta regla cuando quiera evitar que se introduzca nuevo código de formularios reactivos mientras el proyecto está adoptando Signal Forms.

## Detalles de la regla

La regla señala tres patrones:

1. **Importaciones con nombre de las API de Reactive Forms desde `@angular/forms`**. La regla señala las importaciones de cualquiera de los siguientes nombres:

   `AbstractControl`, `FormArray`, `FormArrayName`, `FormBuilder`, `FormControl`, `FormControlDirective`, `FormControlName`, `FormGroup`, `FormGroupDirective`, `FormGroupName`, `FormRecord`, `NonNullableFormBuilder`, `ReactiveFormsModule`, `UntypedFormArray`, `UntypedFormBuilder`, `UntypedFormControl`, `UntypedFormGroup`, `Validators`.

2. **Importaciones de espacio de nombres o predeterminadas desde `@angular/forms`**. La regla señala `import * as forms from '@angular/forms'` y `import forms from '@angular/forms'` porque pueden eludir la comprobación de API con nombre.

3. **Enlaces de Reactive Forms en las plantillas**. La regla señala los siguientes enlaces en las plantillas de Angular: `formControl`, `formControlName`, `formGroup`, `formGroupName` y `formArrayName`.

`FormsModule` y `ngModel` están diseñados para estar fuera del alcance de esta regla. Utilice [`@rdlabo/rules/no-template-driven-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-template-driven-forms) para restringir su uso.

## Ejemplos

### Incorrecto

```ts
// TypeScript: importación de las API de Reactive Forms
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import * as forms from '@angular/forms';
const control = new forms.FormControl('');
```

```html
<!-- Plantilla: enlaces de Reactive Forms -->
<form [formGroup]="userForm">
  <input formControlName="name" />
</form>
```

### Correcto

```ts
import { signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';

const userModel = signal({ name: '' });
const userForm = form(userModel, (path) => {
  required(path.name);
});
```

```html
<!-- Plantilla: enlace de campo de Signal Forms -->
<input [formField]="userForm.name" />
```

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Se puede habilitar esta regla en proyectos Angular que hayan adoptado Signal Forms, o en proyectos que están migrando de los formularios reactivos. Es seguro habilitarla junto con `@rdlabo/rules/no-template-driven-forms`, para abarcar ambos estilos de formularios.

## Consulta también

- [`@rdlabo/rules/no-template-driven-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-template-driven-forms)
- [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-reactive-forms.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-reactive-forms.ts)
