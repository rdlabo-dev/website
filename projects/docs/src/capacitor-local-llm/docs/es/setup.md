---
title: "Configuración inicial"
sourceRevision: "84df27a3d072c3eec23420b5dbb09638e9b1554062f3edd1be0c41c520167bfc"
---
# Configuración inicial

Requisitos de la plataforma y configuración del proyecto nativo para iOS y Android. Guías relacionadas: [Modelo de respaldo para Android](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback), [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability), [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images).

## Requisitos de la plataforma

| Plataforma | Versión mínima del sistema operativo              | Notas                                                                                                                                                                  |
| -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS      | **18.4**                | La generación de imágenes requiere iOS 18.4 o posterior. El LLM de texto requiere iOS 26 o posterior. Al compilar con Xcode 27 / Swift 6.4, el análisis de imágenes utiliza `Attachment` de Foundation Models en iOS 27 o posterior. |
| Android  | **API 29 (Android 10)** | Gemini Nano mediante ML Kit requiere un dispositivo físico compatible, por ejemplo un Pixel 9 o posterior.                                                                                          |

## Configuración de iOS

Si utilizas CocoaPods, no necesitas ninguna configuración adicional. Foundation Models e Image Playground son frameworks del sistema y están disponibles automáticamente en dispositivos compatibles con Apple Intelligence activado.

En los proyectos que utilizan el Swift Package Manager, la herramienta de línea de comandos de Capacitor genera el archivo `CapApp-SPM/Package.swift`, con un destino de implementación para iOS 18.0. Sin embargo, esta herramienta no preserva la versión menor necesaria para la implementación. Después de cada ejecución de `npx cap sync ios`, es necesario cambiar la declaración de la plataforma a `platforms: [.iOS("18.4")]`. El ejemplo de aplicación incluido automatiza este proceso mediante `npm run cap:sync`. Para más información, consulte [`example-app/scripts/sync-capacitor.mjs`](https://github.com/rdlabo-dev/capacitor-local-llm/blob/v3.0.0/example-app/scripts/sync-capacitor.mjs).

Llamar a la función [`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) en tiempo de ejecución para verificar si el modelo de texto está listo antes de crear chats o generar texto. También se debe verificar la disponibilidad de la función [`getImageAnalysisAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getimageanalysisavailability) por separado, ya que la disponibilidad de texto y visión puede diferir. Para obtener más detalles sobre el análisis de imágenes, consulte [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images).

En versiones de iOS anteriores a la 26, solo `getAvailability()` devuelve `'device-not-eligible'` para el LLM de texto. Las API de texto y chat, como `createChat()`, `deleteChat()`, `generateText()` y `streamText()`, rechazan las llamadas con `LOCAL_LLM_UNSUPPORTED`. La generación de imágenes mediante `generateImage()` está disponible a partir de iOS 18.4.

En iOS, [`downloadModel()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#downloadmodel) no está disponible: el sistema operativo gestiona el modelo. Usa `getAvailability()` o el evento `availabilityChange` para saber cuándo está listo.

## Configuración de Android

La versión mínima del SDK de Android que admite el plugin es la **29**, superior a la que usa Capacitor de forma predeterminada (24). Actualiza `android/variables.gradle` en tu aplicación:

```gradle
ext {
    minSdkVersion = 29
}
```

Gemini Nano se distribuye a través de Google Play Services. Es necesario descargarlo en el dispositivo antes de utilizarlo. Este modelo no se incluye junto con tu aplicación.

Cuando Gemini Nano no está disponible, las aplicaciones pueden configurar un fallback explícito a LiteRT-LM. Consulte [Modelo de fallback para Android](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback).

### Comprueba la disponibilidad y descarga el modelo

Llama a [`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) para consultar el estado actual. Si es `downloadable`, inicia la descarga con [`downloadModel()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#downloadmodel) y escucha `downloadProgress`, `availabilityChange` o ambos eventos hasta que el estado sea `available`.

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

const availabilityListener = await LocalLLM.addListener('availabilityChange', ({ status }) => {
  console.log('availability:', status);
});

const progressListener = await LocalLLM.addListener('downloadProgress', (event) => {
  if (event.progress != null) {
    console.log('download progress:', event.progress);
  } else if (event.downloadedBytes != null) {
    console.log('downloaded bytes:', event.downloadedBytes);
  }
});

const { status } = await LocalLLM.getAvailability();

if (status === 'downloadable') {
  await LocalLLM.downloadModel();
}

await availabilityListener.remove();
await progressListener.remove();
```

## Configuración web

Los navegadores de escritorio compatibles con Chrome permiten la generación de texto mediante la API Prompt incorporada. Para más información, vea [Configuración web y limitaciones](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/web). Ejecute `npm run dev` en `example-app` para probar en localhost.
