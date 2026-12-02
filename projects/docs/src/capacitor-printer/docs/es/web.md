---
title: "Imprime el contenido del WebView"
sourceRevision: "145f2af17ecb0168492978f5495d7f1cdfe1647f0a4c589e5180a0730c1813aa"
---
# Imprime el contenido del WebView

Presente la interfaz de usuario de impresión del sistema para el contenido actual de WebView. Solo aplica en Android e iOS. Se puede llamar esto después de [Installation](/docs/readme#installation). A través de un botón, esta es la forma más rápida de confirmar la interfaz de usuario de impresión del sistema, sin necesidad de utilizar archivos externos. Imprima un PDF o cualquier otro archivo mediante [Imprimir PDF y otros archivos](/docs/pdf).

```ts
import { Printer } from '@rdlabo/capacitor-printer';

await Printer.printWebView({ name: 'Document' });
```

`name` es el nombre del trabajo de impresión. Su valor predeterminado es `'Document'`.

<!-- !::printWebView:: -->

<!-- !::PrintWebViewOptions:: -->
