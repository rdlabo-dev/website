---
title: "Primeros pasos"
sourceRevision: "4c7e4b85ed47b18b4f44ba797b12c033c3350b58e52e000b9b0575a0660d9973"
---
# @rdlabo/capacitor-docgen

Generar documentación para el complemento Capacitor, que incluya los miembros heredados a través de la cláusula `extends` en TypeScript. Se trata de una versión independiente y mantenida del complemento [`@capacitor/docgen`](https://github.com/ionic-team/capacitor-docgen) de Ionic.

## Pruébalo en un proyecto de ejemplo pequeño

```sh
mkdir docgen-demo
cd docgen-demo
npm init -y
npm install --save-dev @rdlabo/capacitor-docgen@0.4.1
```

No instale el paquete `@capacitor/docgen` en el mismo proyecto; ambos paquetes publican el binario `docgen`.

Crea `src/definitions.ts`:

```ts
export interface SharedOptions {
  requestId?: string;
}

export interface CreateOptions extends SharedOptions {
  value: string;
}

export interface MyPlugin {
  create(options: CreateOptions): Promise<void>;
}
```

Crea `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "strict": true
  },
  "files": ["src/definitions.ts"]
}
```

Crea `README.md` con los marcadores que actualiza docgen:

```md
<docgen-index></docgen-index>

<docgen-api></docgen-api>
```

Ejecuta:

```sh
npx docgen --project tsconfig.json --api MyPlugin --output-readme README.md --output-json dist/docs.json
```

La documentación generada para `CreateOptions` incluye tanto el campo `value` como el campo `requestId`. Puede editar las interfaces de TypeScript o las descripciones JSDoc para cambiar el contenido generado; el resto del texto, que se encuentra fuera de los marcadores, permanecerá igual. Vuelva a ejecutar la misma orden después de realizar las ediciones.

En el caso de un flujo de trabajo de plugin ya existente, se puede agregar un script en el archivo `package.json`, de la siguiente manera: `"docgen": "docgen --api MyPlugin --output-readme README.md"`. Esto es opcional para este entorno de prueba.

## Documentación

- [Diferencias respecto al proyecto original](https://docs.rdlabo.dev/projects/capacitor-docgen/docs/upstream-differences)

<!-- rdlabo-docs-omit -->
**Documentación completa:** [https://docs.rdlabo.dev/projects/capacitor-docgen](https://docs.rdlabo.dev/projects/capacitor-docgen)

## CLI

La forma más sencilla de ejecutar `docgen` es instalar `@rdlabo/capacitor-docgen` como una dependencia de desarrollo, y añadir la orden de comando a los scripts de `package.json`. En el ejemplo de abajo, `HapticsPlugin` es la interfaz principal.

```bash
docgen --api HapticsPlugin --output-readme README.md
```

| Opción              | Alias | Descripción                                                                              |
|-------------------|-------|------------------------------------------------------------------------------------------|
| `--api`           | `-a`  | Nombre de la interfaz principal de la API. **Obligatorio**                  |
| `--output-readme` | `-r`  | Ruta hacia el archivo en el que se realizará la actualización. Tenga en cuenta que el archivo debe ya existir. **Requerido** |
| `--output-json`   | `-j`  | Ruta donde guardar los datos sin procesar de la documentación en formato JSON.                                          |
| `--project`       | `-p`  | El camino hacia el archivo `tsconfig.json` del proyecto es el mismo que el indicado en la etiqueta [project](https://www.typescriptlang.org/docs/handbook/compiler-options.html) del CLI de TypeScript. De forma predeterminada, el sistema intentará encontrar este archivo. |


#### Script de package.json

```json
{
  "scripts": {
    "docgen": "docgen --api HapticsPlugin --output-readme README.md"
  }
}
```

## API

La misma API que está disponible para la interfaz de línea de comandos también puede ser importada desde `@rdlabo/capacitor-docgen`.


## Recursos relacionados

- [Capacitor](https://capacitorjs.com/)
- [Plugins de la comunidad de Capacitor](https://github.com/capacitor-community)
<!-- /rdlabo-docs-omit -->

<!-- rdlabo-docs-omit -->
## Canales de versiones preliminares

Una pull request abierta que ya no sea un borrador se puede publicar en npm con el dist-tag `beta` una vez que pasen los flujos de trabajo `Validation` y `Package Candidate`. El propietario del repositorio o un responsable de mantenimiento debe añadir un comentario que contenga únicamente lo siguiente:

```text
/beta
```

La solicitud autoriza únicamente la versión de SHA de la cabecera del request de pull que existía en el momento en que se agregó el comentario. El flujo de trabajo vuelve a validar el permiso del propietario o mantenedor y la versión de SHA de la cabecera inmediatamente antes de la publicación. Cualquier nuevo commit requiere que el proceso de CI sea aprobado nuevamente, y que haya un nuevo propietario o mantenedor que haga un comentario en `/beta`. Se admiten request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento. Los request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento no pueden ser publicados en beta hasta que esos cambios se hayan implementado en `main`.

Las versiones beta usan `<base>-beta.pr<PR number>.sha<12-character SHA>`. El candidato se compila en un flujo de solo lectura que carece de credenciales de publicación en npm. El flujo de publicación con privilegios publica únicamente el artefacto de paquete inmutable que se ha validado y desactiva los scripts del ciclo de vida. Un fallo de notificación no invalida una publicación correcta en npm.

Cuando una solicitud de pull se fusiona en `main`, se publica automáticamente en `beta` solo después de que se logre el proceso de CI y el `Package Candidate` sea aceptado para esa commit específica. Las actualizaciones directas a `main` no publican un candidato.

Solo `npm run release` crea una etiqueta de lanzamiento. Las etiquetas estables `vX.Y.Z` se publican en npm `latest`; las etiquetas de revisión/prerelease se publican en `next`. Ni `beta` ni `next` cambian la etiqueta de distribución `latest` de npm.

## Responsables del mantenimiento

- [rdlabo](https://rdlabo.dev/)
<!-- /rdlabo-docs-omit -->
