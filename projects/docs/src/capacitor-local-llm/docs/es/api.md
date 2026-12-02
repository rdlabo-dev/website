---
title: "API"
sourceRevision: "66deceaae39427a7fcd43939bf55936aa204fc9db9aa1f442c30f26e5897ce4d"
---
* [`getAvailability()`](#getavailability)
* [`getImageAnalysisAvailability()`](#getimageanalysisavailability)
* [`downloadModel()`](#downloadmodel)
* [`configureFallbackModel(...)`](#configurefallbackmodel)
* [`warmup(...)`](#warmup)
* [`createChat(...)`](#createchat)
* [`deleteChat(...)`](#deletechat)
* [`generateText(...)`](#generatetext)
* [`streamText(...)`](#streamtext)
* [`cancelGeneration(...)`](#cancelgeneration)
* [`addListener('availabilityChange', ...)`](#addlisteneravailabilitychange-)
* [`addListener('systemAvailabilityChange', ...)`](#addlistenersystemavailabilitychange-)
* [`addListener('downloadProgress', ...)`](#addlistenerdownloadprogress-)
* [`addListener('textChunk', ...)`](#addlistenertextchunk-)
* [`addListener('generationStateChange', ...)`](#addlistenergenerationstatechange-)
* [`removeAllListeners()`](#removealllisteners)
* [`generateImage(...)`](#generateimage)
* [`systemAvailability()`](#systemavailability)
* [`download()`](#download)
* [`prompt(...)`](#prompt)
* [`endSession(...)`](#endsession)
* [Interfaces](#interfaces)
* [Alias de tipos](#type-aliases)

<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

Contrato público del plugin de LLM en el dispositivo.

### getAvailability()

```typescript
getAvailability() => Promise<GetAvailabilityResult>
```

Devuelve información detallada sobre la disponibilidad del modelo de texto. En la web comprueba si el navegador ofrece la Prompt API de Chrome. Los navegadores que no la admiten devuelven `unavailable`.

**Devuelve:** <code>Promise&lt;<a href="#getavailabilityresult">GetAvailabilityResult</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### getImageAnalysisAvailability()

```typescript
getImageAnalysisAvailability() => Promise<GetImageAnalysisAvailabilityResult>
```

Devuelve la disponibilidad del análisis de imágenes y el backend nativo que procesaría las entradas visuales. En iOS 27, las compilaciones hechas con Xcode 27 y Swift 6.4 devuelven el `status` del modelo de texto junto con `backend: 'foundation-models'` y `maxImages: 4`. Las compilaciones hechas con versiones anteriores de Xcode devuelven `unavailable` y no pueden incluir soporte de visión de iOS 27. Android indica las API de prompts de Gemini Nano o el modelo alternativo de LiteRT-LM configurado. La web devuelve actualmente `unavailable` para el análisis de imágenes.

**Devuelve:** <code>Promise&lt;<a href="#getimageanalysisavailabilityresult">GetImageAnalysisAvailabilityResult</a>&gt;</code>

**Desde:** 2.1.0

--------------------

### downloadModel()

```typescript
downloadModel() => Promise<void>
```

Inicia la descarga de un modelo en Android o Chrome para la web. En la web, llama a este método desde una interacción del usuario. Chrome gestiona el modelo.

**Desde:** 2.0.0

--------------------

### configureFallbackModel(...)

```typescript
configureFallbackModel(options: ConfigureFallbackModelOptions) => Promise<void>
```

Inicializa explícitamente un modelo alternativo LiteRT-LM en Android. Se sigue dando prioridad a Gemini Nano cuando está disponible. Configurar el modelo requiere E/S de archivos locales y puede llevar tiempo. iOS y la web rechazan esta API.

| Parámetro         | Tipo                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#configurefallbackmodeloptions">ConfigureFallbackModelOptions</a></code> |

**Desde:** 2.0.0

--------------------

### warmup(...)

```typescript
warmup(options?: WarmupOptions | undefined) => Promise<void>
```

Precalienta los recursos del modelo. En la web crea y destruye una sesión de texto temporal. `promptPrefix` solo está disponible en iOS.

| Parámetro         | Tipo                                                    |
| ------------- | ------------------------------------------------------- |
| **`options`** | <code><a href="#warmupoptions">WarmupOptions</a></code> |

**Desde:** 1.0.0

--------------------

### createChat(...)

```typescript
createChat(options?: CreateChatOptions | undefined) => Promise<CreateChatResult>
```

Crea un chat cuya gestión corresponde al complemento hasta que se elimina.

| Parámetro         | Tipo                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#createchatoptions">CreateChatOptions</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#createchatresult">CreateChatResult</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### deleteChat(...)

```typescript
deleteChat(options: DeleteChatOptions) => Promise<void>
```

Elimina un chat y cancela su generación en curso.

| Parámetro         | Tipo                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#deletechatoptions">DeleteChatOptions</a></code> |

**Desde:** 2.0.0

--------------------

### generateText(...)

```typescript
generateText(options: GenerateTextOptions) => Promise<GenerateTextResult>
```

Genera el texto completo.

| Parámetro         | Tipo                                                                |
| ------------- | ------------------------------------------------------------------- |
| **`options`** | <code><a href="#generatetextoptions">GenerateTextOptions</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#generatetextresult">GenerateTextResult</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### streamText(...)

```typescript
streamText(options: StreamTextOptions) => Promise<StreamTextResult>
```

Transmite fragmentos desde la implementación nativa y devuelve el texto completo.

| Parámetro         | Tipo                                                                |
| ------------- | ------------------------------------------------------------------- |
| **`options`** | <code><a href="#generatetextoptions">GenerateTextOptions</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#generatetextresult">GenerateTextResult</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### cancelGeneration(...)

```typescript
cancelGeneration(options: CancelGenerationOptions) => Promise<void>
```

Cancela la generación en curso.

| Parámetro         | Tipo                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| **`options`** | <code><a href="#cancelgenerationoptions">CancelGenerationOptions</a></code> |

**Desde:** 2.0.0

--------------------

### addListener('availabilityChange', ...)

```typescript
addListener(eventName: 'availabilityChange', listenerFunc: AvailabilityChangeListener) => Promise<PluginListenerHandle>
```

Escucha los cambios de disponibilidad. En la web se emiten los cambios observados al comprobar la disponibilidad y durante la creación de sesiones o la descarga.

| Parámetro              | Tipo                                                                              |
| ------------------ | --------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'availabilityChange'</code>                                                 |
| **`listenerFunc`** | <code><a href="#availabilitychangelistener">AvailabilityChangeListener</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### addListener('systemAvailabilityChange', ...)

```typescript
addListener(eventName: 'systemAvailabilityChange', listenerFunc: SystemAvailabilityChangeListener) => Promise<PluginListenerHandle>
```

| Parámetro              | Tipo                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'systemAvailabilityChange'</code>                                                       |
| **`listenerFunc`** | <code><a href="#systemavailabilitychangelistener">SystemAvailabilityChangeListener</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 1.0.0

--------------------

### addListener('downloadProgress', ...)

```typescript
addListener(eventName: 'downloadProgress', listenerFunc: DownloadProgressListener) => Promise<PluginListenerHandle>
```

Escucha el progreso de descargas en Android o Chrome para la web.

| Parámetro              | Tipo                                                                          |
| ------------------ | ----------------------------------------------------------------------------- |
| **`eventName`**    | <code>'downloadProgress'</code>                                               |
| **`listenerFunc`** | <code><a href="#downloadprogresslistener">DownloadProgressListener</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### addListener('textChunk', ...)

```typescript
addListener(eventName: 'textChunk', listenerFunc: TextChunkListener) => Promise<PluginListenerHandle>
```

Escucha los fragmentos de texto que emite la implementación nativa.

| Parámetro              | Tipo                                                            |
| ------------------ | --------------------------------------------------------------- |
| **`eventName`**    | <code>'textChunk'</code>                                        |
| **`listenerFunc`** | <code><a href="#textchunklistener">TextChunkListener</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 2.0.0

--------------------

### addListener('generationStateChange', ...)

```typescript
addListener(eventName: 'generationStateChange', listenerFunc: GenerationStateChangeListener) => Promise<PluginListenerHandle>
```

Escucha el inicio, la finalización, la cancelación y el fallo de la generación.

| Parámetro              | Tipo                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------- |
| **`eventName`**    | <code>'generationStateChange'</code>                                                    |
| **`listenerFunc`** | <code><a href="#generationstatechangelistener">GenerationStateChangeListener</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 2.1.0

--------------------

### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

Elimina todos los listeners del complemento.

**Desde:** 1.0.0

--------------------

### generateImage(...)

```typescript
generateImage(options: GenerateImageOptions) => Promise<GenerateImageResponse>
```

Genera imágenes PNG en iOS.

| Parámetro         | Tipo                                                                  |
| ------------- | --------------------------------------------------------------------- |
| **`options`** | <code><a href="#generateimageoptions">GenerateImageOptions</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#generateimageresponse">GenerateImageResponse</a>&gt;</code>

**Desde:** 1.0.0

--------------------

### systemAvailability()

```typescript
systemAvailability() => Promise<SystemAvailabilityResponse>
```

**Devuelve:** <code>Promise&lt;<a href="#systemavailabilityresponse">SystemAvailabilityResponse</a>&gt;</code>

**Desde:** 1.0.0

--------------------

### download()

```typescript
download() => Promise<void>
```

**Desde:** 1.0.0

--------------------

### prompt(...)

```typescript
prompt(options: PromptOptions) => Promise<PromptResponse>
```

| Parámetro         | Tipo                                                    |
| ------------- | ------------------------------------------------------- |
| **`options`** | <code><a href="#promptoptions">PromptOptions</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#promptresponse">PromptResponse</a>&gt;</code>

**Desde:** 1.0.0

--------------------

### endSession(...)

```typescript
endSession(options: EndSessionOptions) => Promise<void>
```

Finaliza una sesión antigua. Si el identificador es desconocido o la sesión ya ha terminado, la llamada se completa sin realizar cambios.

| Parámetro         | Tipo                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#endsessionoptions">EndSessionOptions</a></code> |

**Desde:** 1.0.0

--------------------

### Interfaces

#### GetAvailabilityResult

Resultado de la comprobación de disponibilidad.

| Propiedad         | Tipo                                                  | Descripción                      | Desde la versión |
| ------------ | ----------------------------------------------------- | -------------------------------- | ----- |
| **`status`** | <code><a href="#availability">Availability</a></code> | Disponibilidad actual del modelo de texto. | 2.0.0 |

#### GetImageAnalysisAvailabilityResult

Resultado de la comprobación de disponibilidad del análisis de imágenes.

| Propiedad            | Tipo                                                                  | Descripción                                                       | Desde la versión |
| --------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------- | ----- |
| **`status`**    | <code><a href="#availability">Availability</a></code>                 | Disponibilidad actual del análisis de imágenes.                              | 2.1.0 |
| **`backend`**   | <code><a href="#imageanalysisbackend">ImageAnalysisBackend</a></code> | Backend nativo que procesaría el análisis de imágenes si estuviera disponible.   | 2.1.0 |
| **`maxImages`** | <code>number</code>                                                   | Número máximo de imágenes que admite el backend activo en una generación. | 2.1.0 |

#### ConfigureFallbackModelOptions

Configura en Android un modelo alternativo LiteRT-LM opcional para utilizarlo cuando Gemini Nano no esté disponible. El modelo debe existir como recurso de la aplicación o como archivo legible gestionado por ella. iOS y la web rechazan esta API.

| Propiedad                 | Tipo                 | Descripción                                                                                               | Desde la versión |
| -------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- | ----- |
| **`path`**           | <code>string</code>  | Ruta del modelo `.litertlm`. Usa `/android_asset/...` para los recursos incluidos en la aplicación o una ruta absoluta a un archivo gestionado por ella. | 2.0.0 |
| **`maxTokens`**      | <code>number</code>  | Capacidad total de contexto que se pasa a LiteRT-LM. El valor predeterminado es 4096.                                          | 2.0.0 |
| **`maxImages`**      | <code>number</code>  | Número máximo de imágenes por generación en un modelo con visión. Valor predeterminado: 1.                      | 2.0.0 |
| **`supportsImages`** | <code>boolean</code> | Inicializa el procesamiento de imágenes de LiteRT-LM. El valor predeterminado es `true`. Usa `false` solo para un modelo de texto sin visión.   | 2.0.0 |

#### WarmupOptions

Opciones de precalentamiento. Android precalienta el modelo de forma global. iOS puede precalentar un chat. La web crea y libera una sesión temporal y puede usar como contexto el de un chat.

| Propiedad               | Tipo                | Descripción                                                                  | Desde la versión |
| ------------------ | ------------------- | ---------------------------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code> | Identificador explícito del chat que se precalentará en iOS o servirá como contexto para el precalentamiento en la web. | 2.0.0 |
| **`sessionId`**    | <code>string</code> |                                                                              | 1.0.0 |
| **`promptPrefix`** | <code>string</code> | Prefijo de prompt opcional que utiliza Foundation Models.                            | 1.0.0 |

#### CreateChatResult

Resultado con el identificador del chat gestionado por el complemento.

| Propiedad     | Tipo                | Descripción                                           | Desde la versión |
| -------- | ------------------- | ----------------------------------------------------- | ----- |
| **`id`** | <code>string</code> | Identificador obligatorio en las llamadas de generación y eliminación. | 2.0.0 |

#### CreateChatOptions

Opciones para crear un chat gestionado por el complemento.

| Propiedad               | Tipo                                                              | Descripción                                      | Desde la versión |
| ------------------ | ----------------------------------------------------------------- | ------------------------------------------------ | ----- |
| **`instructions`** | <code>string</code>                                               | Instrucciones de sistema persistentes para este chat.    | 2.0.0 |
| **`history`**      | <code><a href="#chathistoryoptions">ChatHistoryOptions</a></code> | Límites del historial aplicados en iOS, Android y la web. | 2.0.0 |

#### ChatHistoryOptions

Límites del historial de chat. Todas las implementaciones conservan las instrucciones y descartan turnos completos, empezando por el más antiguo.

| Propiedad                | Tipo                | Descripción                                             | Desde la versión |
| ------------------- | ------------------- | ------------------------------------------------------- | ----- |
| **`maxMessages`**   | <code>number</code> | Número máximo de mensajes que se conservan. Valor predeterminado: 20.              | 2.0.0 |
| **`maxCharacters`** | <code>number</code> | Número máximo de caracteres que se conservan en los mensajes. El valor predeterminado es 12000. | 2.0.0 |

#### DeleteChatOptions

Opciones para eliminar un chat.

| Propiedad     | Tipo                | Descripción                                 | Desde la versión |
| -------- | ------------------- | ------------------------------------------- | ----- |
| **`id`** | <code>string</code> | Identificador del chat que devuelve `createChat()`. | 2.0.0 |

#### GenerateTextResult

Resultado de una generación de texto.

| Propiedad               | Tipo                | Descripción                                                  | Desde la versión |
| ------------------ | ------------------- | ------------------------------------------------------------ | ----- |
| **`text`**         | <code>string</code> | Texto generado completo.                                     | 2.0.0 |
| **`generationId`** | <code>string</code> | Identificador para asociar los diagnósticos con una generación. | 2.0.0 |

#### GenerateTextOptions

Opciones de generación sin streaming.

| Propiedad             | Tipo                                                            | Descripción                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Desde la versión |
| ---------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`chatId`**     | <code>string</code>                                             | Identificador del chat que devuelve `createChat()`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2.0.0 |
| **`prompt`**     | <code>string</code>                                             | Prompt del usuario.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2.0.0 |
| **`images`**     | <code>ImageInput[]</code>                                       | Imágenes que se envían a un backend con capacidad de visión. En iOS 27 o posterior, al compilar con Xcode 27 y Swift 6.4, `Attachment` de Foundation Models acepta hasta 4 imágenes de 32 MiB cada una mediante rutas absolutas legibles, URL `file://`, Base64 sin procesar o URL de datos Base64. Tras una generación correcta, se eliminan los archivos adjuntos del historial del chat, pero se conservan el texto de la petición y la respuesta. Android usa las API de prompts de Gemini Nano o un modelo alternativo de LiteRT-LM configurado, acepta rutas absolutas, `file://`, `content://` y Base64, y aplica los límites de ML Kit al total de píxeles. La web y los backends de solo texto rechazan imágenes con `LOCAL_LLM_UNSUPPORTED`. | 2.1.0 |
| **`imagePaths`** | <code>string[]</code>                                           | Rutas locales de imágenes para un modelo alternativo de LiteRT-LM con visión en Android. Se admiten rutas absolutas, URL `file://` y URI `content://` legibles. Esta vía de compatibilidad conserva el enrutamiento de LiteRT-LM de la versión 2.0 aun cuando ML Kit está disponible.                                                                                                                                                                                                                                                                                                                                                                               | 2.0.0 |
| **`options`**    | <code><a href="#generationoptions">GenerationOptions</a></code> | Controles de generación opcionales.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | 2.0.0 |

#### ImageUriInput

Imagen de entrada identificada mediante una URI local.

| Propiedad         | Tipo                | Descripción                                                                                                                                     | Desde la versión |
| ------------ | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`uri`**    | <code>string</code> | URI de la imagen. iOS acepta rutas locales absolutas y legibles y URL `file://`. Android acepta rutas absolutas, URL `file://` y URI `content://`. | 2.1.0 |
| **`base64`** |                     | Las entradas Base64 y URI se excluyen mutuamente.                                                                                                   | 2.1.0 |

#### Base64ImageInput

Imagen de entrada codificada en Base64.

| Propiedad         | Tipo                | Descripción                                                                                            | Desde la versión |
| ------------ | ------------------- | ------------------------------------------------------------------------------------------------------ | ----- |
| **`base64`** | <code>string</code> | Bytes de imagen en Base64 sin prefijo o URL `data:image/...;base64,...`. La imagen decodificada no debe superar los 32 MiB. | 2.1.0 |
| **`uri`**    |                     | Las entradas Base64 y URI se excluyen mutuamente.                                                          | 2.1.0 |

#### GenerationOptions

Controles de generación de texto multiplataforma. Los valores no admitidos se rechazan y no se ajustan al rango permitido. En Chrome para la web es obligatorio omitir estos controles.

| Propiedad                  | Tipo                | Descripción                            | Desde la versión |
| --------------------- | ------------------- | -------------------------------------- | ----- |
| **`temperature`**     | <code>number</code> | Temperatura de muestreo.                  | 2.0.0 |
| **`topK`**            | <code>number</code> | Muestrea entre los k tokens más probables. | 2.0.0 |
| **`maxOutputTokens`** | <code>number</code> | Número máximo de tokens que se pueden generar.              | 2.0.0 |

#### CancelGenerationOptions

Opciones para cancelar una generación en curso.

| Propiedad               | Tipo                | Descripción                                                         | Desde la versión |
| ------------------ | ------------------- | ------------------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code> | Chat al que pertenece la generación.                                      | 2.0.0 |
| **`generationId`** | <code>string</code> | Identificador de generación opcional. Si no coincide, se considera que la generación no existe. | 2.0.0 |

#### PluginListenerHandle

| Propiedad         | Tipo                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |

#### SystemAvailabilityResponse

| Propiedad         | Tipo                                                        | Descripción                                                                                  | Desde la versión |
| ------------ | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----- |
| **`status`** | <code><a href="#llmavailability">LLMAvailability</a></code> | Valor de disponibilidad de la API anterior. Los estados detallados se agrupan en los cuatro valores definidos originalmente. | 1.0.0 |

#### DownloadProgressEvent

Progreso de descarga del modelo. Los eventos intermedios de Android omiten `progress` porque ML Kit no proporciona el número total de bytes.

| Propiedad                  | Tipo                | Descripción                                                                 | Desde la versión |
| --------------------- | ------------------- | --------------------------------------------------------------------------- | ----- |
| **`progress`**        | <code>number</code> | Progreso conocido normalizado: 0 al inicio y 1 al finalizar.                  | 2.0.0 |
| **`downloadedBytes`** | <code>number</code> | Bytes descargados hasta el momento, si ML Kit proporciona el dato.                            | 2.0.0 |
| **`totalBytes`**      | <code>number</code> | Número total de bytes, si lo proporciona el SDK de la plataforma. Actualmente se omite en Android. | 2.0.0 |

#### TextChunkEvent

Texto incremental que emite `streamText()`.

| Propiedad               | Tipo                | Descripción                                              | Desde la versión |
| ------------------ | ------------------- | -------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code> | Chat al que pertenece la generación.                           | 2.0.0 |
| **`generationId`** | <code>string</code> | Identificador de esta generación.                           | 2.0.0 |
| **`text`**         | <code>string</code> | Solo el texto recién generado, sin el texto acumulado. | 2.0.0 |

#### GenerationStateChangeEvent

Evento del ciclo de vida que emiten tanto `generateText()` como `streamText()`.

| Propiedad               | Tipo                                                            | Descripción                                                       | Desde la versión |
| ------------------ | --------------------------------------------------------------- | ----------------------------------------------------------------- | ----- |
| **`chatId`**       | <code>string</code>                                             | Chat al que pertenece la generación.                                    | 2.1.0 |
| **`generationId`** | <code>string</code>                                             | Identificador nativo de la generación, disponible en el evento `started`. | 2.1.0 |
| **`state`**        | <code><a href="#generationstate">GenerationState</a></code>     | Estado actual del ciclo de vida.                                          | 2.1.0 |
| **`errorCode`**    | <code><a href="#localllmerrorcode">LocalLLMErrorCode</a></code> | Código de error estable para los estados `cancelled` y `failed`.            | 2.1.0 |

#### GenerateImageResponse

Resultado de la generación de imágenes.

| Propiedad                  | Tipo                  | Descripción                                      | Desde la versión |
| --------------------- | --------------------- | ------------------------------------------------ | ----- |
| **`pngBase64Images`** | <code>string[]</code> | Imágenes PNG en Base64 sin prefijo de URI de datos. | 1.0.0 |

#### GenerateImageOptions

Opciones de generación de imágenes. Solo se pueden generar imágenes en iOS 18.4 o posterior.

| Propiedad               | Tipo                  | Descripción                          | Desde la versión |
| ------------------ | --------------------- | ------------------------------------ | ----- |
| **`prompt`**       | <code>string</code>   | Descripción de la imagen.                   | 1.0.0 |
| **`promptImages`** | <code>string[]</code> | Imágenes de referencia opcionales en Base64.    | 1.0.0 |
| **`count`**        | <code>number</code>   | Número de variantes. Valor predeterminado: 1. | 1.0.0 |

#### PromptResponse

Respuesta al prompt de la API anterior.

| Propiedad       | Tipo                | Descripción              | Desde la versión |
| ---------- | ------------------- | ------------------------ | ----- |
| **`text`** | <code>string</code> | Texto generado completo. | 1.0.0 |

#### PromptOptions

Opciones de prompt de la API anterior.

| Propiedad               | Tipo                                              | Descripción                                                 | Desde la versión |
| ------------------ | ------------------------------------------------- | ----------------------------------------------------------- | ----- |
| **`sessionId`**    | <code>string</code>                               | Identificador opcional de una sesión de la API anterior.                         | 1.0.0 |
| **`instructions`** | <code>string</code>                               | Instrucciones que se usan al crear por primera vez una sesión de la API anterior. | 1.0.0 |
| **`options`**      | <code><a href="#llmoptions">LLMOptions</a></code> | Controles de generación de la API anterior.                                 | 1.0.0 |
| **`prompt`**       | <code>string</code>                               | Prompt del usuario.                                                | 1.0.0 |

#### LLMOptions

| Propiedad                      | Tipo                | Descripción               | Desde la versión |
| ------------------------- | ------------------- | ------------------------- | ----- |
| **`temperature`**         | <code>number</code> | Temperatura de muestreo.     | 1.0.0 |
| **`maximumOutputTokens`** | <code>number</code> | Número máximo de tokens que se pueden generar. | 1.0.0 |

#### EndSessionOptions

Opciones para eliminar una sesión de la API anterior.

| Propiedad            | Tipo                | Descripción                | Desde la versión |
| --------------- | ------------------- | -------------------------- | ----- |
| **`sessionId`** | <code>string</code> | Identificador de sesión de la API anterior. | 1.0.0 |

### Alias de tipos

#### Availability

Estado de disponibilidad del modelo de texto en el dispositivo.

<code>'available' | 'device-not-eligible' | 'not-enabled' | 'downloadable' | 'downloading' | 'not-ready' | 'unavailable'</code>

#### ImageAnalysisBackend

Backend nativo seleccionado para analizar imágenes en el dispositivo.

<code>'foundation-models' | 'ml-kit-prompt' | 'litert-lm'</code>

#### ImageInput

Referencia de una imagen para la generación de texto con un modelo que admita visión.

<code><a href="#imageuriinput">ImageUriInput</a> | <a href="#base64imageinput">Base64ImageInput</a></code>

#### StreamTextOptions

Opciones para generar texto por fragmentos de forma nativa.

<code><a href="#generatetextoptions">GenerateTextOptions</a></code>

#### StreamTextResult

Resultado final de la generación nativa por fragmentos.

<code><a href="#generatetextresult">GenerateTextResult</a></code>

#### AvailabilityChangeListener

Listener de cambios de disponibilidad.

<code>(event: <a href="#getavailabilityresult">GetAvailabilityResult</a>): void</code>

#### SystemAvailabilityChangeListener

<code>(event: <a href="#systemavailabilityresponse">SystemAvailabilityResponse</a>): void</code>

#### LLMAvailability

<code>'available' | 'unavailable' | 'notready' | 'downloadable'</code>

#### DownloadProgressListener

Listener del progreso de descarga del modelo.

<code>(event: <a href="#downloadprogressevent">DownloadProgressEvent</a>): void</code>

#### TextChunkListener

Listener de fragmentos de generación nativa.

<code>(event: <a href="#textchunkevent">TextChunkEvent</a>): void</code>

#### GenerationStateChangeListener

Listener de los cambios en el ciclo de vida de una generación nativa.

<code>(event: <a href="#generationstatechangeevent">GenerationStateChangeEvent</a>): void</code>

#### GenerationState

Estado del ciclo de vida de una generación nativa.

<code>'started' | 'completed' | 'cancelled' | 'failed'</code>

#### LocalLLMErrorCode

Códigos de error estables de Local LLM.

<code>'LOCAL_LLM_NOT_AVAILABLE' | 'LOCAL_LLM_DEVICE_NOT_ELIGIBLE' | 'LOCAL_LLM_NOT_ENABLED' | 'LOCAL_LLM_MODEL_NOT_READY' | 'LOCAL_LLM_MODEL_DOWNLOAD_REQUIRED' | 'LOCAL_LLM_CONTEXT_WINDOW_EXCEEDED' | 'LOCAL_LLM_CHAT_NOT_FOUND' | 'LOCAL_LLM_CHAT_BUSY' | 'LOCAL_LLM_GENERATION_NOT_FOUND' | 'LOCAL_LLM_GENERATION_CANCELLED' | 'LOCAL_LLM_INVALID_OPTIONS' | 'LOCAL_LLM_UNSUPPORTED' | 'LOCAL_LLM_IMAGE_NOT_READABLE' | 'LOCAL_LLM_IMAGE_TOO_LARGE' | 'LOCAL_LLM_GENERATION_FAILED' | 'LOCAL_LLM_IMAGE_GENERATION_FAILED' | 'LOCAL_LLM_UNKNOWN_ERROR'</code>
