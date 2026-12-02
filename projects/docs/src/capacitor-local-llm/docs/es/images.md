---
title: "Imágenes"
sourceRevision: "5d7d548716c09c9a6cae9e5346d3f8c29762b522303fd28486d50bf1e0d7babb"
---
# Imágenes

Análisis de imágenes (entrada de visuales) y generación de imágenes. Guías relacionadas: [Configuración](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup), [Modelo de respaldo para Android](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback), [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability), [Chat](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat).

Se debe verificar la disponibilidad de la función [`getImageAnalysisAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getimageanalysisavailability), por separado, en comparación con la función [`getAvailability()`](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api#getavailability) del modelo de texto. Esto es importante, ya que la disponibilidad de los recursos relacionados con el texto y la visión puede diferir.

## Análisis de imágenes

La entrada `images` y la función `getImageAnalysisAvailability()` pertenecen a la API `2.1.0`. Es necesario que la versión del paquete instalado coincida con la información de la [referencia de la API](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/api). La guía de código fuente no garantiza que estas métodos estén disponibles en versiones anteriores de npm.

### iOS

En iOS 27 o posterior, el análisis de imágenes usa `Attachment` de Foundation Models cuando el plugin se compila con Xcode 27 y Swift 6.4. Cada elemento de `images[]` admite una `uri` local legible (`content://` es exclusivo de Android), Base64 sin procesar o una URL de datos Base64. Se admiten hasta cuatro imágenes, con un límite de 32 MiB por imagen decodificada. Las entradas Base64 se convierten en archivos nativos temporales de tamaño limitado y se eliminan tras la generación. En las compilaciones con el SDK de iOS 27, `getImageAnalysisAvailability()` devuelve el `status` del modelo de texto junto con `backend: 'foundation-models'` y `maxImages: 4`. Las compilaciones con Xcode anterior devuelven `unavailable` y no pueden incluir la función de visión de iOS 27. Comprueba por separado su disponibilidad antes de adjuntar imágenes. Tras una generación correcta, se eliminan del historial las imágenes adjuntas y se conservan el prompt de texto y la respuesta.

### Android

El análisis de imágenes selecciona un backend nativo de forma explícita. `getImageAnalysisAvailability()` devuelve `ml-kit-prompt` cuando el estado común de las funciones de ML Kit Prompt es `available`, porque ese estado del SDK no incluye un indicador independiente de compatibilidad con imágenes. Devuelve `litert-lm` si se ha configurado un modelo alternativo con visión y está listo.

Los formatos de entrada de imágenes en Android, los presupuestos de píxeles del ML Kit, el método experimental de manejo de múltiples imágenes, la compatibilidad con `imagePaths`, y la configuración de fallback de visión para LiteRT-LM están documentados en [Android fallback model](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/android-fallback).

## Generación de imágenes (solo iOS)

En iOS 18.4 o posterior se pueden generar imágenes con `generateImage()`.

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

const { pngBase64Images } = await LocalLLM.generateImage({
  prompt: 'A serene mountain lake at sunrise, photorealistic',
  count: 2,
});

const src = `data:image/png;base64,${pngBase64Images[0]}`;
```
