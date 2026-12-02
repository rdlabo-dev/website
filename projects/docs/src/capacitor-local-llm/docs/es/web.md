---
title: "Web (Chrome)"
sourceRevision: "3b4b847955673ba439a6c4a0b83b02524468e1e6b8136843f085e3418c45eaca"
---
# Web (Chrome)

El plugin utiliza la Prompt API integrada en Chrome (`LanguageModel`) para realizar inferencias de texto en el dispositivo, sin necesidad de utilizar servidores o claves de API. La descarga de los modelos está gestionada por Chrome, y requiere una conexión a Internet para que se realice esa operación. El plugin no introduce ninguna dependencia relacionada con el servicio de los modelos.

Utiliza Chrome de escritorio con la Prompt API disponible en un contexto seguro (HTTPS o localhost). La documentación de Google menciona compatibilidad web desde Chrome 148. La exposición de la API y la disponibilidad del modelo siguen dependiendo de la versión del navegador, el hardware, el almacenamiento, las políticas y el estado del modelo. Este backend web no admite Chrome en Android ni en iOS. Consulta los requisitos vigentes en la [documentación de la Prompt API de Chrome](https://developer.chrome.com/docs/ai/prompt-api). Las versiones experimentales anteriores pueden requerir opciones de Chrome o la participación en una prueba de origen. El plugin no modifica la configuración del navegador.

Consulta `getAvailability()` en tiempo de ejecución. Si el navegador no expone la API, el resultado es `unavailable` e intentar crear un chat produce el error `LOCAL_LLM_UNSUPPORTED`. Si expone la API pero esta devuelve `unavailable`, se rechaza la creación del chat con `LOCAL_LLM_NOT_AVAILABLE`.

Llama a `downloadModel()` o realiza la primera llamada a `createChat()` desde una acción del usuario, como pulsar un botón: Chrome exige la activación por parte del usuario para descargar el modelo. Escucha `downloadProgress` para mostrar el progreso. En un iframe de otro origen, la página que lo incorpora debe delegar el permiso con `allow="language-model"`. No se admiten Web Workers.

```typescript
import { LocalLLM } from '@rdlabo/capacitor-local-llm';

// Asocia este controlador a un botón para que Chrome pueda iniciar la descarga del modelo si hace falta.
async function onChatClick() {
  const { id } = await LocalLLM.createChat({ instructions: 'Answer briefly.' });
  try {
    const { text } = await LocalLLM.generateText({ chatId: id, prompt: 'What is an LLM?' });
    console.log(text);
  } finally {
    await LocalLLM.deleteChat({ id });
  }
}
```

Los métodos disponibles permiten consultar la disponibilidad del modelo de texto, descargarlo, precalentarlo, crear y eliminar chats, generar texto, recibirlo por fragmentos y cancelar la generación. También se conservan los alias obsoletos de texto y sesión. `textChunk` contiene el texto nuevo de cada fragmento. Los eventos de estado incluyen el identificador desde `started` hasta un único estado final. La cancelación rechaza la promesa con `LOCAL_LLM_GENERATION_CANCELLED`, incluso cuando se elimina un chat durante la generación.

El plugin conserva en memoria los turnos de texto completados con éxito. Descarta los turnos completos más antiguos para respetar `maxMessages` (20 por defecto, mínimo 2) y `maxCharacters` (12 000 por defecto). Las instrucciones se guardan por separado. Cada generación crea una sesión del navegador a partir del historial retenido y la destruye al terminar. Los turnos cancelados o fallidos no afectan a los prompts posteriores. Chrome también limita la ventana de contexto y rechaza las entradas demasiado grandes con `LOCAL_LLM_CONTEXT_WINDOW_EXCEEDED`. Al recargar la página se pierde el historial. `warmup()` crea y libera una sesión temporal, opcionalmente con el contexto del chat. La opción `promptPrefix` solo se usa en iOS y aquí se ignora.

## Limitaciones

- Se omite `GenerationOptions` en Web. La Prompt API web estándar no proporciona los controles numéricos como `temperature`, `topK` o `maxOutputTokens` del plugin. La especificación de estos controles resulta en un error de tipo `LOCAL_LLM_INVALID_OPTIONS`. Los controles únicos para la extensión de Chrome no se utilizan.
- Este adaptador solo admite entradas de texto. `getImageAnalysisAvailability()` devuelve `unavailable`. Si se incluye `images` o `imagePaths`, la llamada se rechaza con `LOCAL_LLM_UNSUPPORTED`. Chrome ofrece otras funciones multimodales que el adaptador todavía no expone.
- `generateImage()` y `configureFallbackModel()`, que es exclusivo de Android, rechazan las llamadas con `LOCAL_LLM_UNSUPPORTED`.
- Los eventos de disponibilidad se emiten cuando el plugin detecta un cambio en el estado del modelo, así como durante la descarga del mismo. La web no realiza consultas en segundo plano.

## Verificación

Ejecute `npm run verify:web` para realizar las pruebas de construcción del paquete, las comprobaciones de tipo de publicación y las pruebas de regresión del adaptador de navegador. Estas pruebas simulan la Prompt API; la inferencia del modelo real también debe comprobarse en un navegador Chrome compatible, utilizando la aplicación de ejemplo (`cd example-app` y luego `npm run dev`).

### Prueba de aceptación manual con texto

Se puede utilizar la pestaña **Prompt** de la aplicación de ejemplo, en el Chrome compatible. La herramienta **Aceptación de dispositivos físicos** requiere una entrada visual y está diseñada para verificar el funcionamiento de los dispositivos nativos.

1. Selecciona **Check Availability**. Si se puede descargar el modelo, selecciona **Download Model** y espera hasta que el estado sea `available`.
2. Introduce `Remember the code word ORCHID. Reply briefly.` y selecciona **Stream Response**. Comprueba que el texto aparezca de forma progresiva y que los controles vuelvan a estar disponibles.
3. Introduce `What code word did I ask you to remember?` y vuelve a generar una respuesta por streaming. Comprueba que la respuesta tenga en cuenta el turno anterior. También puedes hacer una pregunta de seguimiento en japonés para verificar que el modelo responde en varios idiomas.
4. Solicite una historia más larga. Una vez que aparezca el identificador del chat y comience el proceso de generación, seleccione **Cancelar generación**. Confirme que se ha cancelado correctamente, y que posteriormente se genere otro mensaje corto.
5. Seleccione **Eliminar chat**, y luego envíe otro mensaje. Confirme que se ha creado un nuevo identificador de chat, y que la conversación antigua no se conserva.
6. En un navegador sin la Prompt API, comprueba que el estado de disponibilidad sea `unavailable` y que la generación devuelva el error `LOCAL_LLM_UNSUPPORTED` sin que la página deje de funcionar.

El texto modelo es de carácter no determinista. Se considera que el juez realiza inferencias correctas y se comporta de acuerdo con el ciclo de vida del texto, pero esto no implica que el texto generado sea exactamente el mismo.

La transmisión en streaming y las cancelaciones continúan en [Chat](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat). El manejo de los estados de disponibilidad se realiza en [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability); los códigos de error estables se encuentran en [Manejo de errores](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors).
