---
title: "prefer-modal-launcher"
sourceRevision: "45b82441f56f83eac4ac2ab1424b2b591d51448727383b87d51c2f851fa5c0e1"
---
# @rdlabo/rules/prefer-modal-launcher

> Exige que las llamadas a `presentModal` estén dentro de una función de lanzamiento `launch*`.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Los modales y las hojas de datos deben presentarse a través de una función especializada que se exporta desde la página objetivo. Esto permite que los sitios de llamada estén separados de los detalles de construcción del modal, y también garantiza que la API de modal sea consistente en toda la aplicación. Esta regla asegura que `presentModal` (u otros métodos de presentación configurados) solo se utilicen dentro de funciones cuyos nombres coincidan con un patrón específico.

## Detalles de la regla

La regla verifica si existen nodos de tipo `CallExpression` que realizan llamadas como `presentModal`, `helper.presentModal(...)` o `overlay.presentSheet(...)`. Si dichas llamadas no se encuentran dentro de una función de lanzamiento, se informa al respecto.

Una función de lanzamiento es aquella cuyo nombre coincide con la expresión regular configurada (por defecto: `^launch`). La regla consiste en ver si el nombre de la función de lanzamiento coincide con esa expresión regular.

- `function launchXxx(...)`
- `const launchXxx = (...)`
- `class Foo { launchXxx = (...) }`
- `class Foo { launchXxx() {} }`. También se tienen en cuenta las funciones anidadas. Por ejemplo, se permite una función flecha `run` dentro de `launchExamplePage`.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/prefer-modal-launcher": [
      "error",
      {
        "presentMethodNames": ["presentModal"],
        "launcherNamePattern": "^launch"
      }
    ]
  }
}
```

### `presentMethodNames`

- Tipo: `string[]`
- Valor predeterminado: `["presentModal"]`

Nombres de los métodos de presentación a los que se aplica la restricción.

### `launcherNamePattern`

- Tipo: `string`
- Valor predeterminado: `"^launch"`

Se trata de una cadena de expresiones regulares. Los llamados a métodos deben realizarse dentro de una función cuyo nombre coincida con este patrón.

## Ejemplos

### Incorrecto

```ts
export class ExamplePage {
  readonly helper = inject(HelperService);

  async open() {
    await this.helper.presentModal(OtherPage, {}); // fuera de una función de lanzamiento
  }
}
```

```ts
export class ExamplePage {
  readonly launchOtherPage = this.helper.presentModal(OtherPage, {}); // no es una función
}
```

```ts
export async function openModal(overlay: Helper) {
  await overlay.presentModal(ExamplePage, {}); // el nombre no coincide con ^launch
}
```

### Correcto

```ts
export const launchExamplePage = (overlay: Helper, props: Props) => {
  return overlay.presentModal(ExamplePage, props);
};
```

```ts
export function launchExamplePage(overlay: Helper, props: Props) {
  return overlay.presentModal(ExamplePage, props);
}
```

```ts
export const launchExamplePage = (overlay: Helper, props: Props) => {
  const run = () => overlay.presentModal(ExamplePage, props);
  return run();
};
```

### Configuración personalizada

```ts
export const openSheet = (overlay: Helper) => {
  return overlay.presentSheet(SheetPage, {});
};
```

```json
{
  "rules": {
    "@rdlabo/rules/prefer-modal-launcher": [
      "error",
      {
        "presentMethodNames": ["presentSheet"],
        "launcherNamePattern": "^(launch|open)"
      }
    ]
  }
}
```

## Cuándo habilitar la regla

Haga que esta regla esté activa en proyectos Ionic/Angular que utilizan un patrón de lanzador para modales, hojas y otros elementos de interfaz. Esta regla se combina con [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element) y [`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler).

## Consulta también

- [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)
- [`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/prefer-modal-launcher.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/prefer-modal-launcher.ts)
