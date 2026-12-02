---
title: "deny-overlay-create"
sourceRevision: "01a7e4e54c7be8dccd3c476e7d60d06d23fc0c84b07f196421479f9821e7fe5a"
---
# @rdlabo/rules/deny-overlay-create

> Prohíbe `.create()` en ModalController y PopoverController. Abre los elementos superpuestos mediante funciones de lanzamiento.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Esta regla evita la creación directa de superposiciones de tipo Ionic, a través de llamadas al método `.create()` del controlador. En la arquitectura rdlabo, las superposiciones deben abrirse mediante funciones de lanzamiento y utilizando herramientas compartidas como `presentModal` y `presentPopover`. Esto permite centralizar la lógica de las superposiciones, y separar el lugar donde se realizan dichas operaciones de la API del controlador.

## Detalles de la regla

La regla detecta las llamadas a `.create()`, donde el receptor es un `ModalController` o `PopoverController` (o cualquier otro controlador configurado). Resuelve el controlador utilizando varios patrones.

- `this.modalCtrl.create()`
- `modalCtrl.create()` (donde `modalCtrl` es `inject(ModalController)`)
- `inject(ModalController).create()`
- Parámetro de constructor `constructor(private modalCtrl: ModalController)`
- Propiedad de clase de tipo `ModalController`

Otros controladores que se superponen, como `LoadingController`, `AlertController`, `ToastController` y `ActionSheetController`, no se rechazan por defecto. Esto se debe a que es posible que se utilicen directamente, de forma intencional.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/deny-overlay-create": [
      "error",
      {
        "deny": ["ModalController", "PopoverController"]
      }
    ]
  }
}
```

### `deny`

- Tipo: `string[]`
- Valor predeterminado: `["ModalController", "PopoverController"]`

Los nombres de las clases de controlador cuyas llamadas a `.create()` deben quedar deshabilitadas. Utilice un array vacío para deshabilitar esta regla.

## Ejemplos

### Incorrecto

```ts
export class ExamplePage {
  readonly #modalCtrl = inject(ModalController);

  async open() {
    await this.#modalCtrl.create({ component: OtherPage });
  }
}
```

```ts
export async function open(modalCtrl: ModalController) {
  await modalCtrl.create({ component: OtherPage });
}
```

```ts
export class ExamplePage {
  constructor(private modalCtrl: ModalController) {}

  async open() {
    await this.modalCtrl.create({ component: OtherPage });
  }
}
```

### Correcto

```ts
export const launchOtherPage = (overlay: Helper, props: Props) => {
  return overlay.presentModal(OtherPage, props);
};
```

```ts
export class ExamplePage {
  readonly #loadingCtrl = inject(LoadingController);

  async showLoading() {
    await this.#loadingCtrl.create({ message: '...' });
  }
}
```

```ts
export class ExamplePage {
  readonly #modalCtrl = inject(ModalController);

  dismiss(data?: unknown) {
    this.#modalCtrl.dismiss(data);
  }
}
```

## Cuándo habilitar la regla

Haga que esta regla esté activa en los proyectos Ionic que sigan el patrón de lanzador y que utilicen un helper compartido. Esta regla se combina con [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher) y [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element).

## Consulta también

- [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)
- [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-overlay-create.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-overlay-create.ts)
