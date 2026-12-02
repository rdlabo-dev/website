---
title: "Formularios"
sourceRevision: "807e4b68621a2244e9d6aa7e1eda623ab54d72a01989b384ccf0269476498a9a"
---
# Ionic Signal Forms

Este punto de acceso se dirige a Angular 22 Signal Forms.

Regístrelo una vez en el módulo bootstrap. Luego, asocie los formularios de Signal Forms con los controles de Ionic, utilizando `FormField` y `KitIonicFormField` de Angular.

```ts
import { Component, signal } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { FormField, form, required, email, maxLength } from '@angular/forms/signals';
import { IonInput } from '@ionic/angular';
import { KitIonicFormField, provideKitIonicSignalForms } from '@rdlabo/ionic-angular-kit/forms';

export const appConfig: ApplicationConfig = {
  providers: [provideKitIonicSignalForms()],
};

@Component({
  selector: 'app-profile',
  imports: [FormField, KitIonicFormField, IonInput],
  template: `
    <ion-input label="Name" [formField]="profileForm.name"></ion-input>
    <ion-input label="Email" type="email" [formField]="profileForm.email"></ion-input>
  `,
})
export class ProfilePage {
  readonly profile = signal({ name: '', email: '' });
  readonly profileForm = form(this.profile, (path) => {
    required(path.name);
    email(path.email);
    maxLength(path.name, 200);
  });
}
```

Deja vacío un campo obligatorio y quítale el foco: Ionic muestra `errorText` y el control queda marcado como no válido y como visitado. Para `ion-input`, `ion-textarea`, `ion-select`, `ion-checkbox`, `ion-radio-group` y `ion-toggle`, el adaptador copia el primer mensaje de validación explícito no vacío en `errorText`. Si el validador de Angular no proporciona un mensaje, el adaptador genera un mensaje genérico en inglés a partir del `kind` del error y los metadatos de la restricción. Por ello, los validadores integrados no requieren configurar mensajes.

Para los tipos de error personalizados desconocidos se usa `Enter a valid value.`. Gestiona los incumplimientos de reglas de negocio fuera de la validación de campos. Un mensaje de validación explícito sigue teniendo prioridad por compatibilidad. Si especificas el atributo `errorText` o un enlace `[errorText]`, el adaptador no se instancia.

Las aplicaciones pueden reemplazar al resolutor de localización predeterminado, sin necesidad de modificar las definiciones del validador.

```ts
import type { ValidationError } from '@angular/forms/signals';
import { KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER } from '@rdlabo/ionic-angular-kit/forms';

export const appConfig: ApplicationConfig = {
  providers: [
    provideKitIonicSignalForms(),
    {
      provide: KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER,
      useValue: (error: ValidationError) => localizedMessageFor(error),
    },
  ],
};
```

Angular no combina múltiples configuraciones de la clase `provideSignalFormsConfig`. Si la aplicación proporciona su propia configuración, es necesario combinar todas las asignaciones de clases necesarias en un único proveedor, en lugar de registrar ambos proveedores y depender de su orden de registro.

Para obtener información sobre la configuración adecuada de los datos de referencia, consulte [Compruebe la integración de su kit con ESLint](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/eslint).
