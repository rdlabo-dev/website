---
title: "Almacenamiento y elementos superpuestos"
sourceRevision: "85f32ffe2725385a47b97cde37216eb654bd283d4e8c7c5466ce73cdd18ed3bb"
---
## Almacenamiento tipado

Configura Ionic Storage una sola vez. `KitStorageService` lo inicializa cuando se necesita por primera vez y cada operación pública espera a que termine esa inicialización. Así no se pierden las escrituras realizadas inmediatamente después de crear el servicio.

```ts
import { importProvidersFrom, type ApplicationConfig } from '@angular/core';
import { IonicStorageModule } from '@ionic/storage-angular';

export const appConfig: ApplicationConfig = {
  providers: [importProvidersFrom(IonicStorageModule.forRoot({ name: '__mydb' }))],
};
```

```ts
import { inject, Injectable } from '@angular/core';
import { KitStorageService } from '@rdlabo/ionic-angular-kit';

@Injectable({ providedIn: 'root' })
export class TokenStore {
  readonly #storage = inject(KitStorageService);

  async save(token: string): Promise<void> {
    await this.#storage.set('token', token);
  }

  get(): Promise<string | null> {
    return this.#storage.get<string>('token');
  }

  remove(): Promise<void> {
    return this.#storage.remove('token');
  }
}
```

`get<T>()` devuelve `null` cuando la clave no está disponible. `kitClearStoragePreservingKeys()` limpia los datos de la aplicación, al mismo tiempo que restaura los valores seleccionados, como el último correo electrónico de autenticación o el tema utilizado.

## Elementos superpuestos tipados

Configura las etiquetas de la aplicación con `provideKitOverlay()` e inyecta `KitOverlayController`. El kit deja los textos localizados a cargo de la aplicación.

```ts
provideKitOverlay({
  labels: {
    close: $localize`Close`,
    cancel: $localize`Cancel`,
  },
});
```

```ts
export class DetailPage {
  declare static readonly modalReturn: DetailResult;
  readonly item = input.required<Item>();
}

export const launchDetailPage = (overlay: KitOverlayController, props: { item: Item }): Promise<DetailResult | undefined> =>
  overlay.presentModal(DetailPage, props, { backdropDismiss: false });
```

Las propiedades del componente se infieren a partir de los campos `input()` de Angular. El tipo de los datos que se devuelven al cerrar se obtiene de la declaración estática `modalReturn` del componente. Coloca una función de lanzamiento tipada junto a cada modal o popover para evitar llamar directamente al controlador de Ionic desde el código de la vista.

El mismo controlador proporciona `presentPopover()`, `presentToast()`, `alertClose()` y `alertConfirm()`. La opción `watchKeyboard: true` del modal expande el panel inferior mientras está visible el teclado nativo.
