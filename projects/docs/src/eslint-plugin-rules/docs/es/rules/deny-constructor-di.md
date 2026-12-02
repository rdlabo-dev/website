---
title: "deny-constructor-di"
sourceRevision: "3db08264732b6b6f7a67fca04efadb35644ae11b7bce434bb820c92d466c20af"
---
# @rdlabo/rules/deny-constructor-di

> Este plugin prohíbe la inyección de dependencias mediante el constructor.

Esta regla señala las propiedades declaradas en los parámetros del constructor que se usan para inyectar dependencias, por ejemplo `constructor(private readonly auth: AuthService)`. La función `inject()` de Angular permite solicitar dependencias en componentes standalone y servicios. Evita el código repetitivo de los constructores y hace explícita la inyección de dependencias (DI).

## Detalles de la regla

La regla verifica el constructor de las clases y reporta cualquier parámetro que sea de tipo `TSParameterProperty` (es decir, un parámetro con un modificador como `public`, `private` o `readonly`). Estos son los parámetros que se convierten en campos de la clase y se utilizan para el DI.

- Se permiten parámetros ordinarios del constructor sin modificadores.
- Esta regla no ofrece correcciones automáticas. Debes sustituir manualmente la inyección de dependencias (DI) en el constructor por `inject()`.

## Ejemplos

### Incorrecto

```ts
@Component({
  selector: 'app-signin',
  templateUrl: './signin.page.html',
})
export class SigninPage {
  constructor(
    private store: Store<IApp>,
    public readonly navCtrl: NavController,
  ) {}
}
```

### Correcto

```ts
import { inject } from '@angular/core';

@Component({
  selector: 'app-signin',
  templateUrl: './signin.page.html',
})
export class SigninPage {
  private readonly store = inject(Store<IApp>);
  private readonly navCtrl = inject(NavController);
}
```

```ts
// Se permiten parámetros de constructor ajenos a la inyección de dependencias
export class LogManager {
  constructor(logDomain: string) {
    this.logDomain = logDomain;
  }
}
```

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Haga que esta regla esté activa cuando un proyecto requiera que las dependencias de Angular se obtengan mediante `inject()`, en lugar de a través de las propiedades del constructor. Los parámetros simples del constructor siguen siendo permitidos, ya que la regla solo reporta nodos de tipo `TSParameterProperty`.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-constructor-di.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-constructor-di.ts)
