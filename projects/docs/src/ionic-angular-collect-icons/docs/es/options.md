---
title: "Opciones de la CLI"
sourceRevision: "0c0e667cecb8e0467b291af34c978f30c68aa4b4087ef9de80a100788cb54a13"
---
Opciones de `npx @rdlabo/ionic-angular-collect-icons`. La página [CLI API](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/api) contiene la tabla resumida.

### --dry-run [boolean]

Para ver los cambios sin escribir archivos, establece `true`. El valor predeterminado es `false`.

```bash
npx @rdlabo/ionic-angular-collect-icons --dry-run true
```

### --interactive [boolean]

Para configurar todas las opciones de la CLI mediante preguntas, establece `true`. Puedes combinarlo con una simulación para inspeccionar el resultado. El valor predeterminado es `false`.

```bash
npx @rdlabo/ionic-angular-collect-icons --interactive true
```

### --initialize [boolean]

Si deseas inicializar el registro de iconos de forma automática, puedes utilizar la opción `--initialize`. El valor por defecto es `false`. La interfaz de línea de comandos añade estas líneas:

```diff
+ import { initializeIonicons } from '@rdlabo/ionic-angular-collect-icons/runtime';
+ import * as useIcons from './use-icons';

  if (environment.production) {
    enableProdMode();
  }

+  void initializeIonicons(useIcons);
```

La interfaz de línea de comandos agregará líneas al archivo que contenga `enableProdMode()`. Por supuesto, también se puede configurar manualmente.

La opción `--initialize` solo es necesaria cuando se agrega un inicializador a un proyecto que aún no cuenta con uno. La migración de un inicializador existente requiere una confirmación separada.

Elimina las demás llamadas a `addIcons` de los constructores de las clases.

```diff
  @Component(/* ... */)
  export class ExampleComponent {
    constructor() {
-     addIcons(useIcons);
    }
  }
```

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

### --migrate [boolean]

En un terminal interactivo, el recolector pide confirmación antes de aplicar cada migración de código fuente que reconoce. La opción predeterminada es **Yes**. Si eliges **No**, el archivo correspondiente a esa migración no se modifica.

Utiliza esta opción para responder explícitamente, por ejemplo en CI o en otro entorno no interactivo:

```bash
npx @rdlabo/ionic-angular-collect-icons --migrate true
```

Previsualiza los cambios sin escribir archivos:

```bash
npx @rdlabo/ionic-angular-collect-icons --migrate true --dry-run true
```

La opción no tiene valor predeterminado para que se pueda pedir confirmación en modo interactivo.

### --project-path [string]

Usa la opción `--project-path` para indicar la ruta del proyecto. El valor predeterminado es el directorio actual.

```bash
npx @rdlabo/ionic-angular-collect-icons --project-path /path/to/project
```

Los archivos de destino se encuentran en la carpeta `src`, en la ruta especificada.

- path/to/project + `src/**/*.ts`
- path/to/project + `src/**/*.html`

### --icon-path [string]

El archivo de creación predeterminado es `src/use-icons.ts`, donde “path/to/project” es la ruta del proyecto. Si deseas especificar el nombre del archivo, puedes utilizar la opción `--icon-path`.

```bash
npx @rdlabo/ionic-angular-collect-icons  --icon-path src/other-use-icons.ts
```
