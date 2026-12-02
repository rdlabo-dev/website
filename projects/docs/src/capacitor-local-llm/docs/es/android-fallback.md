---
title: "Modelo alternativo en Android"
sourceRevision: "4d49ca639190d946aa4120301eb35e5668bbfb7a857df355f0efc0ca2e597d79"
---
# Modelo alternativo en Android

Cuando el ML Kit indica que el Gemini Nano no está disponible, es necesario configurar un recurso alternativo llamado LiteRT-LM. Guías relacionadas: [Configuración](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup), [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability), [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images).

## Cuando Gemini Nano no está disponible

Si ML Kit indica que Gemini Nano no está disponible (incluidos los dispositivos sin la función de AICore necesaria), la aplicación puede configurar explícitamente un modelo local de [LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM) en formato `.litertlm`. Cuando está disponible, Gemini Nano sigue siendo la primera opción para la generación de texto convencional. El plugin no incluye ni descarga los pesos del modelo por su cuenta. La aplicación gestiona el archivo del modelo, la interfaz de descarga, el almacenamiento, las actualizaciones y el cumplimiento de la licencia.

La configuración del modelo alternativo da prioridad a las imágenes y asigna `true` a `supportsImages` de forma predeterminada, ya que LiteRT-LM 0.16.1 no dispone de una API estable para consultar las modalidades. Usa un modelo multimodal o indica `supportsImages: false` para un modelo que solo admita texto. Para aplicaciones que admitan imágenes, se recomienda empezar con un modelo de la [colección oficial de modelos multimodales LiteRT](https://huggingface.co/collections/litert-community/multi-modality-models), como Gemma 4 E2B. Este modelo ocupa unos 2,6 GB. Evalúa el tamaño del modelo y el uso de memoria en todos los dispositivos compatibles. Hay una conversión más pequeña de LFM2.5-VL-450M, pero su ficha documenta un defecto en la posición de las entradas visuales, por lo que no se recomienda de forma predeterminada.

```typescript
// Renombra el modelo descargado como prefieras y empaquétalo en android/app/src/main/assets
// o proporciona la ruta absoluta de un archivo legible gestionado por la aplicación.
await LocalLLM.configureFallbackModel({
  path: '/android_asset/gemma-4-E2B-it.litertlm',
  maxTokens: 4096,
  maxImages: 1,
  // supportsImages tiene el valor predeterminado true
});

const { id: chatId } = await LocalLLM.createChat({
  instructions: 'Answer questions about the supplied image.',
});

const result = await LocalLLM.generateText({
  chatId,
  prompt: 'Describe this image concisely.',
  images: [{ uri: 'content://com.example.files/photo.jpg' }],
});
```

Cada elemento de `images[]` debe especificar exactamente uno de `uri` o `base64`. En Android, la entrada URI admite rutas absolutas legibles, URL `file://` decodificadas sin componente de autoridad y URI `content://`. La entrada Base64 admite bytes codificados sin prefijo o una URL `data:image/...;base64,...`. La opción obsoleta `imagePaths` se conserva por compatibilidad y mantiene el comportamiento de la versión 2.0: solo utiliza el modelo alternativo LiteRT-LM configurado, aunque ML Kit esté disponible. No pases ambas opciones. El límite por imagen decodificada es de 32 MiB. Las URI de contenido y las entradas Base64 se convierten en archivos temporales de tamaño limitado en la caché de la aplicación mediante un despachador de E/S. Los archivos se eliminan tras la generación. Las imágenes se aplican solo al turno actual y no permanecen en el historial.

Llama a `getImageAnalysisAvailability()` antes de utilizar imágenes. En Android, si ML Kit Prompt devuelve su estado general `available`, se considera disponible la API de entrada de imágenes documentada y se da prioridad a ese backend. De lo contrario, se utiliza un modelo alternativo LiteRT-LM configurado que admita imágenes. ML Kit decodifica las imágenes con las API de Android y limita su preprocesamiento a 2048 píxeles en el lado más largo y unos 4 megapíxeles por imagen. Cada solicitud admite hasta 4 imágenes y aproximadamente 8 megapíxeles en total. Por tanto, `maxImages: 4` limita solo la cantidad: cuatro imágenes grandes pueden exceder el límite total de píxeles. LiteRT-LM recibe directamente el archivo resuelto. Un modelo alternativo que solo admita texto rechaza las imágenes con `LOCAL_LLM_UNSUPPORTED`.

La función de análisis de múltiples imágenes del ML Kit sigue siendo experimental, hasta que se complete el proceso de pruebas de aceptación en dispositivos compatibles con el Gemini Nano. No considerar el análisis de imágenes del ML Kit como algo listo para uso en producción, únicamente basándose en la función `getImageAnalysisAvailability()`. Es necesario validar las funciones de generación de imágenes, cancelación de análisis, manejo de múltiples imágenes, limpieza de los URI de contenido y manejo de errores relacionados con imágenes de gran tamaño, en todos los dispositivos compatibles.

Para modelos grandes, utiliza preferentemente una ruta absoluta gestionada por la aplicación. Se admite `/android_asset/...` por comodidad, pero el plugin debe copiar ese recurso al almacenamiento privado de la aplicación porque el motor nativo necesita una ruta de archivo real. La copia privada con versión se reutiliza dentro de la misma versión de la aplicación. Al reconfigurar se cierra el motor anterior y, tras inicializar correctamente la nueva versión, se eliminan las copias antiguas del mismo recurso. Durante una actualización pueden coexistir temporalmente el recurso empaquetado, la copia privada anterior y la nueva copia temporal. El motor activo se mantiene cargado mientras exista el plugin. No sustituyas ni elimines los archivos gestionados por la aplicación hasta que se destruya el plugin o se haya configurado correctamente otro modelo.

El método de respaldo utiliza los mensajes estructurados de LiteRT-LM, el flujo de transmisión nativo y la API de cancelación. Actualmente, los procesos de generación de texto y visión se ejecutan en la CPU, lo que garantiza una gran compatibilidad. Además, la serialización de datos relacionados con la generación, configuración, calentamiento, descarga y desmontaje de los componentes se realiza a través del mismo mecanismo de mutex. La función `downloadModel()` sigue gestionando únicamente el modelo del sistema ML Kit. LiteRT-LM está evolucionando rápidamente; por lo tanto, se debe considerar este método como una opción opcional. Antes de la publicación del producto, es recomendable realizar pruebas de rendimiento en dispositivos físicos.

La dependencia de Android fija `kotlinx-coroutines` en la versión 1.11.0 porque el binario de LiteRT-LM 0.16.1 utiliza una ABI más reciente para los métodos predeterminados de `SendChannel`, aunque el POM publicado aún declara la versión 1.9.0. Eliminar ese pin o fijar una versión anterior provoca un `NoSuchMethodError` cuando termina el streaming nativo. Consulta la [incidencia 2812 de LiteRT-LM](https://github.com/google-ai-edge/LiteRT-LM/issues/2812).

El modelo es opcional, pero todas las aplicaciones Android que usan el plugin incluyen la dependencia del entorno de ejecución de LiteRT-LM. La versión 0.16.1 añade un AAR de unos 20 MB comprimidos y bibliotecas nativas de unos 22 MB por compilación arm64. Los APK universales de depuración son mayores. Android App Bundles normalmente separa los archivos por ABI. Revisa el tamaño final del APK/AAB y las ABI de 64 bits compatibles. LiteRT-LM usa Apache-2.0. Los pesos del modelo tienen licencias y condiciones de uso independientes. Conserva `LICENSE` y `THIRD_PARTY_NOTICE.txt` del entorno de ejecución en los avisos de software de código abierto de la aplicación y revisa por separado las condiciones del modelo seleccionado.
