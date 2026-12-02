---
title: "implements-ionic-lifecycle"
sourceRevision: "4c1fb062c585d8c159cda16294cfe2ae245bcfa09ac55cc7bc30841ad42f6d2f"
---
# @rdlabo/rules/implements-ionic-lifecycle

> Este plugin recomienda implementar las interfaces del ciclo de vida de Ionic.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

Ionic proporciona métodos de ciclo de vida a nivel del framework, como `ionViewWillEnter` y `ionViewDidLeave`. Cuando un componente declara estos métodos, también debe implementar las interfaces correspondientes (`ViewWillEnter`, `ViewDidEnter`, `ViewWillLeave`, `ViewDidLeave`). De esta manera, TypeScript puede verificar el cumplimiento de dichos requisitos. Esta regla asegura que los componentes cumplan con los requisitos establecidos y que la cláusula `implements` se corrija automáticamente.

## Detalles de la regla

Esta regla verifica las clases decoradas con `@Component`. Busca definiciones de métodos cuyos nombres corresponden a los nombres de los métodos del ciclo de vida de Ionic.

- `ionViewWillEnter` -> `ViewWillEnter`
- `ionViewDidEnter` -> `ViewDidEnter`
- `ionViewWillLeave` -> `ViewWillLeave`
- `ionViewDidLeave` -> `ViewDidLeave`

Si existe un método, pero falta su interfaz correspondiente, la regla lo reporta. Al corregir la falta de una interfaz, la regla reemplaza toda la cláusula `implements` por las interfaces del ciclo de vida de Ionic que corresponden a los métodos utilizados. Esto permite eliminar las interfaces no relevantes, como `OnInit`. Por lo tanto, es necesario revisar la solución propuesta y restaurar las interfaces que la clase todavía necesita. Si todas las interfaces requeridas ya están presentes, no se reportarán ni se eliminarán las interfaces adicionales del ciclo de vida.

- La regla omite las clases que no sean componentes.
- Si el cuerpo de la clase está vacío, pero esta implementa interfaces de ciclo de vida, la regla elimina la cláusula `implements` innecesaria.
- La regla emite un solo diagnóstico por grupo corregible para evitar correcciones superpuestas.

## Ejemplos

### Incorrecto

```ts
@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage {
  ionViewWillEnter() {}
  ionViewWillLeave() {}
}
```

```ts
@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage implements ViewDidEnter, ViewDidLeave {
  ionViewWillEnter() {}
  ionViewWillLeave() {}
}
```

### Correcto

```ts
import { ViewWillEnter, ViewWillLeave } from '@ionic/angular';

@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage implements ViewWillEnter, ViewWillLeave {
  ionViewWillEnter() {}
  ionViewWillLeave() {}
}
```

```ts
@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage implements ViewDidEnter, ViewDidLeave {
  ionViewDidEnter() {}
  ionViewDidLeave() {}
}
```

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Haga que esta regla esté activa en cualquier proyecto Ionic Angular. Ayuda a mantener la cláusula `implements` precisa, especialmente cuando se agregan, renombran o eliminan métodos del ciclo de vida del componente. También funciona bien con la opción `--fix`.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/implements-ionic-lifecycle.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/implements-ionic-lifecycle.ts)
