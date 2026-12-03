---
title: "Tema"
sourceRevision: "0840dac462e019ab9b0870fac587dce5e6f3cab7ac331fe90b6e497f182d85e2"
---
Personaliza los colores del editor después de la [instalación](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/readme#installation).

Los colores por defecto están definidos en la hoja de estilo de la biblioteca. Puede anular estos colores utilizando variables CSS.

```scss
:root {
  --ion-photo-editor-background: #2a2a2a;
  --ion-photo-editor-background-tint: #414141;

  --ion-photo-editor-color: #f0f0f0;
  --ion-photo-editor-color-tint: #dbdbdb;

  --ion-photo-editor-primary: #4d8dff;
  --ion-photo-editor-danger: #f24c58;
  --ion-photo-editor-success: #2dd55b;

  --ion-photo-editor-header-button-color-on-light: #222428;
  --ion-photo-editor-header-button-color-on-dark: #f4f5f8;
}
```

Referencia de la fuente: [`core.scss`](https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/photo-editor/src/lib/pages/core.scss).

## Esquema de colores de la barra de herramientas

`PhotoEditorPage` y `PhotoViewerPage` requieren `toolbarColorScheme: 'light' | 'dark'` en `componentProps` del modal. Elige `dark` para una `ion-toolbar` oscura o negra, y `light` para una barra de herramientas clara o blanca. La aplicación debe indicarlo, ya que la biblioteca no puede deducir de forma fiable la apariencia final de la barra a partir del CSS, la translucidez o los cambios de tema en tiempo de ejecución.

Para `@rdlabo/ionic-theme-ios26` v3, importe la hoja de estilos de integración opcional, después de los estilos del tema iOS 26 y los estilos de modo oscuro.

```scss
@import '@rdlabo/ionic-theme-ios26/dist/css/ionic-theme-ios26.css';
@import '@ionic/angular/css/palettes/dark.class.css';
@import '@rdlabo/ionic-theme-ios26/dist/css/ionic-theme-ios26-dark-class.css';
@import '@rdlabo/ionic-angular-photo-editor/css/ios26-header-button-color-scheme.css';
```

Use la opción Always o System Dark Mode cuando sea apropiado. La hoja de estilo de integración con el editor de fotos debe permanecer en último lugar, de modo que su esquema de cabecera local pueda anular el esquema general de la aplicación. Las aplicaciones que no utilizan el tema iOS 26 no deben importar esta hoja de estilo opcional; solo recibirán el cambio de color de fondo de los botones de Ionic.
