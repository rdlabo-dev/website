---
title: "ionic-attr-type-check"
sourceRevision: "0a73d73e966fd70ce8bcb54735698b8809c69eee70519df10d9f0b4a6587645d"
---
# @rdlabo/rules/ionic-attr-type-check

> Se requiere que los atributos no de tipo cadena que se utilicen en Ionic estén vinculados a propiedades específicas. Además, los atributos de tipo cadena deben ser validados adecuadamente.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

Los atributos de los componentes de Ionic pueden ser booleanos, números, objetos o cadenas. Pasar una cadena como `button="true"` a una propiedad booleana es un error frecuente que puede producir resultados inesperados. Esta regla lee las definiciones de tipos de Ionic en `@ionic/core` y señala las discrepancias.

## Detalles de la regla

La regla se aplica a los templates de Angular. Para cada elemento de Ionic, se analizan las definiciones de tipos de `@ionic/core` y se clasifica cada atributo como uno de los siguientes:

- `string`: se permiten literales de cadena
- `string literal`: solo se permite un conjunto específico de valores
- `boolean`: usa `[attr]="true"` o `[attr]="false"`
- `number`: usa `[attr]="50"`
- `object`: usa `[attr]="..."`
- `skip` o `unknown`: no se comprueba

Para los atributos booleanos, la regla reconoce los valores de cadena como `true`, `false`, `1`, `0`, `yes`, `no`, `on` y `off`. Otras cadenas no son reconocidas por el control booleano. Los errores relacionados con valores booleanos, numéricos u objetos son corregidos automáticamente en los ajustes de propiedades.

- `button="true"` -> `[button]="true"`
- `value="50"` -> `[value]="50"`
- `autocorrect="off"` pasa a `[autocorrect]="false"` en Ionic 9

Cuando un valor de cadena no es válido para un atributo de tipo string, la regla indica los valores aceptables.

## Ejemplos

### Incorrecto

```html
<ion-item button="true"></ion-item>
```

```html
<ion-progress-bar value="50"></ion-progress-bar>
```

```html
<ion-modal isOpen="true" backdropDismiss="false"></ion-modal>
```

### Correcto

```html
<ion-item [button]="true"></ion-item>
```

```html
<ion-progress-bar [value]="50"></ion-progress-bar>
```

```html
<ion-modal [isOpen]="true" [backdropDismiss]="false"></ion-modal>
```

```html
<!-- se siguen permitiendo los atributos de tipo cadena -->
<ion-item lines="full"></ion-item>
<ion-button color="primary">Click me</ion-button>
```

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Haga que esta regla esté activa en cualquier proyecto Ionic Angular. Es especialmente útil cuando se trata de migrar desde una sintaxis Ionic más antigua, o cuando se necesita ayudar a desarrolladores que están acostumbrados a utilizar atributos HTML simples.

## Requisitos

La regla necesita que `@ionic/core` esté instalado en el mismo proyecto para poder leer `node_modules/@ionic/core/dist/types/components.d.ts`. Si el paquete no está instalado, devuelve un resultado vacío y no señala ningún problema.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/ionic-attr-type-check.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/ionic-attr-type-check.ts)
