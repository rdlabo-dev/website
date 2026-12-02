---
title: "Imprime archivos PDF y otros archivos"
sourceRevision: "ed04f0427cf8701ea5a516aabbed9028a0e53f44648eec7996e39a89d336e7c3"
---
# Imprime archivos PDF y otros archivos

Abre la interfaz de impresión del sistema para imprimir un PDF u otro archivo. Solo está disponible en Android e iOS. Completa primero la [instalación](/docs/readme#installation). Para imprimir la WebView actual, consulta [Imprimir la WebView](/docs/web).

Se debe proporcionar una ruta a un archivo local que la aplicación ya haya creado (no una cadena de texto de lugar). Android admite rutas de archivos, URL de tipo `file://` y URL de tipo `content://`. iOS también admite rutas de archivos y URL de tipo `file://` locales. El atributo `mimeType` es exclusivo de Android.

```ts
import { Printer } from '@rdlabo/capacitor-printer';

// filePath debe apuntar a un archivo existente en el dispositivo.
await Printer.printFile({ path: filePath });
// Cuando termine await, el sistema operativo ya no necesitará el archivo de origen. Elimínalo si ya no lo necesitas.
```

Puedes consultar las firmas en la página de la [API](/docs/api#printfile).
