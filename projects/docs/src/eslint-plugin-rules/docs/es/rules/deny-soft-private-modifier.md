---
title: "deny-soft-private-modifier"
sourceRevision: "7157fca56da588fc0c845a939d3aa524d4a027d2db0cb9c75ec95cae819a128e"
---
# @rdlabo/rules/deny-soft-private-modifier

> Este plugin prohíbe el modificador de privacidad de TypeScript.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

TypeScript solo comprueba el modificador `private` durante la compilación. En tiempo de ejecución aún se puede acceder al miembro con la notación de corchetes o mediante una aserción de tipo a `any`. JavaScript sí impone la privacidad de los campos `#` en tiempo de ejecución e impide el acceso desde fuera de la clase. Esta regla sustituye las propiedades y los métodos `private` por miembros `#` y actualiza las referencias de `this.x` a `this.#x`.

## Detalles de la regla

La regla busca los siguientes patrones en las clases:

- Definición de una propiedad `private` (`private field = ...`)
- Definición de un método `private` (`private method() { ... }`)
- Referencia `this.field` a un campo `field` declarado como `private`

Esta regla **no** señala los constructores, ya que `private constructor()` impide que se creen instancias desde fuera de la clase. Sí señala las propiedades `private readonly`. La corrección elimina `private`, añade `#` y conserva `readonly`.

La corrección automática de la regla consiste en:

1. Eliminar la palabra clave `private`.
2. Insertar `#` delante del nombre de la propiedad o del método.
3. Se está actualizando todas las referencias a `this.field` o `this.method()`, en la clase, a `this.#field` o `this.#method()`.

## Ejemplos

### Incorrecto

```ts
class TokenStore {
  private token = '';

  private refresh() {
    this.token = 'new-token';
  }
}
```

### Correcto

```ts
class TokenStore {
  #token = '';

  #refresh() {
    this.#token = 'new-token';
  }
}
```

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Activa esta regla si el proyecto necesita encapsular los miembros internos de las clases también en tiempo de ejecución. Puedes aplicar `--fix` al código existente, pero la API pública cambia. Dejará de funcionar cualquier código que accediera en tiempo de ejecución a miembros marcados como `private` por TypeScript.

## Consulta también

- [`@rdlabo/rules/restrict-try-block`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/restrict-try-block)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-soft-private-modifier.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-soft-private-modifier.ts)
