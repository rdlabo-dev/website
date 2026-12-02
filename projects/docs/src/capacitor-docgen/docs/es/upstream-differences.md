---
title: "Diferencias respecto al proyecto original"
sourceRevision: "4e8f949ba40ff9226107e041163402b220c811ad21843f708ed02745f61551c4"
---
Esta comparación abarca los paquetes de npm publicados `@rdlabo/capacitor-docgen@0.4.1` y `@capacitor/docgen@0.3.1`. El proyecto que sirve de base para esta versión es el proyecto Ionic, pero está publicado y mantenido por rdlabo de forma independiente.

## Resumen de compatibilidad

| Superficie                             | Proyecto original 0.3.1                                                                                          | Bifurcación de rdlabo 0.4.1                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Paquete                             | `@capacitor/docgen`                                                                                     | `@rdlabo/capacitor-docgen`                            |
| Ejecutable                              | `docgen`                                                                                                | `docgen`                                              |
| Opciones de la CLI                           | `--api` (`-a`), `--output-readme` (`-r`), `--output-json` (`-j`), `--project` (`-p`), `--silent` (`-s`) | Igual                                                  |
| Marcadores del README                 | `<docgen-index>`, `<docgen-api>`                                                                        | Igual                                                  |
| Exportaciones principales                        | `generate`, `parse`, utilidades de salida, `run` y tipos públicos                                                | Igual                                                  |
| Metadatos de herencia de interfaces         | No se exponen                                                                                             | `DocsInterface.extends: string[]`                     |
| Métodos y propiedades heredados    | No se expanden                                                                                            | Se añaden a partir de los objetos de las interfaces base resueltas         |
| Herencia de la API principal             | Solo los miembros de la API declarados directamente                                                                      | Se añaden a la API los miembros resueltos del objeto base  |
| Interfaz base a través de un alias de tipo | No se resuelve para determinar la herencia                                                                            | Se utilizan los `complexTypes` del alias para encontrar las interfaces base |

Los archivos tarball publicados contienen módulos compilados con código idéntico en términos de funcionalidad, para las tareas de análisis de comandos, generación de contenido, manejo de formatos Markdown, formateo de resultados y creación de programas en TypeScript. Los cambios en la implementación del código se limitan a `dist/parse.js`; el cambio en las declaraciones públicas se encuentra en `dist/types.d.ts`. El contenido de los metadatos del paquete y el archivo README también difieren.

## Qué aporta el analizador

Para cada interfaz de nivel superior, el fork almacena el texto de sus expresiones heredadas en TypeScript en `DocsInterface.extends`. Cuando docgen recopila esa interfaz, lo hace de la siguiente manera:

1. conserva el nombre base si coincide directamente con una interfaz procesada,
2. resuelve los alias de tipos coincidentes a los `complexTypes` que referencian,
3. localiza las interfaces base resultantes y
4. Añade los métodos y propiedades que actualmente poseen esos objetos de interfaz base, al interfaz derivado.

Desde la versión 0.4.1, el mismo proceso de recopilación se aplica a la interfaz principal de la API. Así, la API de un plugin puede heredar métodos de una interfaz base. En la versión 0.4.0 solo se expandía la herencia de las interfaces auxiliares.

## Salida observable

Dado que se trata de una interfaz de opciones derivada, el upstream solo emite los miembros que están declarados directamente en esa interfaz. La bifurcación, por su parte, emite esos miembros, además de los miembros que actualmente están presentes en el objeto de la interfaz base resuelta. Por lo tanto, el JSON raw y la tabla generada en formato Markdown contienen los miembros heredados. El resultado programático incluye además el array `extends`.

La colección modifica los objetos de interfaz compartidos de forma inmediata. Si otro miembro de la API hace que una interfaz base sea recopilada y expandida primero, ese objeto base ya contiene los miembros ancestrales copiados cuando una interfaz derivada lo utiliza posteriormente. Esos miembros indirectos se propagan a la interfaz derivada. Por lo tanto, el resultado puede depender del orden en el que se recopilan los miembros, aunque el código no recorre recursivamente toda la cadena de herencia en una sola operación.

Las flag de CLI existentes, la sustitución de los espacios en blanco, la generación de encabezados, el generador de JSON y las funciones exportadas mantienen el comportamiento del código original.

## Límites actuales

Esta mejora es, intencionalmente, una pequeña extensión del analizador, y no constituye una transformación completa del tipo de datos en TypeScript.

- No se trata de una operación que altere recursivamente toda una cadena de herencia de múltiples niveles en una sola operación de recopilación. Sin embargo, la mutación in place significa que los miembros de la base que ya han sido copiados pueden pasar a los miembros derivados posteriores. Sin esa recopilación anterior, el mismo interfaz derivado recibirá únicamente los miembros originales de la base.
- Un miembro infantil que sobrepasa a un miembro base no se reconcilia por su nombre. Ambas entradas pueden aparecer, ya que la deduplicación se basa en la identidad del objeto.
- La asignación de patrimonio se realiza en función del nombre, basándose en las interfaces de nivel superior que han sido analizadas. La fusión de expresiones calificadas y declaraciones no se normaliza mediante esta mejora.
- El paquete sigue utilizando la misma dependencia del analizador TypeScript `~4.2.4` y la declaración del motor Node.js `>=18`, tal como se hace en la versión 0.3.1 de la fuente original.
- Ambos paquetes utilizan el mismo binario `docgen`. Por lo tanto, deberían considerarse como alternativas, y no como dependencias directas entre sí.

Estos límites, incluyendo tanto los ordenes de recopilación como los demás aspectos relacionados, se prueban en este repositorio de documentación. Por lo tanto, las comparaciones pueden cambiar cuando se realiza una nueva versión del software, lo que afecta el comportamiento del mismo.

## Historial de versiones

- La versión v0.3.x introdujo el paquete `@rdlabo/capacitor-docgen`, que se publicó por separado, así como un sistema de manejo de herencia.
- La versión v0.4.0 cambió el método de descubrimiento de herencia a las cláusulas de herencia en TypeScript. También se agregó el comando `DocsInterface.extends`, se resolvieron los alias de interfaces, y se ampliaron los métodos y propiedades heredados.
- La versión 0.4.1 de la bifurcación también amplía la herencia de la interfaz principal de la API.

Consulte el código fuente de la versión [fork v0.4.1](https://github.com/rdlabo-dev/capacitor-docgen/tree/v0.4.1) y el código fuente de la versión [upstream v0.3.1](https://github.com/ionic-team/capacitor-docgen/tree/v0.3.1) cuando evalúe las versiones posteriores.
