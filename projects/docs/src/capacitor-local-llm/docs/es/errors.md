---
title: "Gestión de errores"
sourceRevision: "f88f0419566e96e348f93a41532a340386b5b62514ed02796fa19e074ed8d51b"
---
# Gestión de errores

Se exponen los códigos de error estables, tanto en los errores nativos de Capacitor como en la implementación web. Guías relacionadas: [Chat](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat), [Disponibilidad](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability), [Imágenes](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/images), [Migración](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/migration).

Tanto los errores nativos de Capacitor como la implementación web exponen una cadena `code` estable que corresponde a `LocalLLMErrorCode`. En la web, si se produce un error, se lanza una excepción `LocalLLMException`, que hereda de `Error` y establece `code`.

```typescript
import { LocalLLM, LocalLLMException } from '@rdlabo/capacitor-local-llm';

try {
  await LocalLLM.generateText({ chatId: 'missing', prompt: 'Hello' });
} catch (err) {
  const code = err instanceof LocalLLMException ? err.code : (err as { code?: string }).code;
  console.log(code, (err as Error).message);
}
```

## `LocalLLMErrorCode`

| Código                                | Descripción                                                                         |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| `LOCAL_LLM_NOT_AVAILABLE`           | El modelo de texto del dispositivo no está disponible.                                            |
| `LOCAL_LLM_DEVICE_NOT_ELIGIBLE`     | El dispositivo o el sistema operativo no admite la generación local de texto.                        |
| `LOCAL_LLM_NOT_ENABLED`             | El dispositivo admite la IA local, pero el usuario no la ha activado.                              |
| `LOCAL_LLM_MODEL_NOT_READY`         | El modelo se está descargando o inicializando (`downloading` / `not-ready`).             |
| `LOCAL_LLM_MODEL_DOWNLOAD_REQUIRED` | Primero debes descargar el modelo (`downloadable`).                                |
| `LOCAL_LLM_CONTEXT_WINDOW_EXCEEDED` | La instrucción y la respuesta solicitada superan la capacidad del contexto incluso después de recortar todo el historial que se puede eliminar. |
| `LOCAL_LLM_CHAT_NOT_FOUND`          | No existe el `chatId` indicado.                                                        |
| `LOCAL_LLM_CHAT_BUSY`               | Ya hay una generación en curso para este chat.                                  |
| `LOCAL_LLM_GENERATION_NOT_FOUND`    | No hay ninguna generación en curso que coincida con la solicitud, o bien `generationId` no coincide.                      |
| `LOCAL_LLM_GENERATION_CANCELLED`    | La generación se canceló mediante `cancelGeneration()` o `deleteChat()`.            |
| `LOCAL_LLM_INVALID_OPTIONS`         | Falta el valor de una opción o está fuera del intervalo permitido.                                         |
| `LOCAL_LLM_UNSUPPORTED`             | Esta plataforma o versión del sistema operativo no admite el método o la función.              |
| `LOCAL_LLM_IMAGE_NOT_READABLE`      | No se puede resolver el URI de la imagen, abrir la imagen ni decodificarla.                                |
| `LOCAL_LLM_IMAGE_TOO_LARGE`         | Una imagen supera el tamaño de entrada que permite la plataforma.                                    |
| `LOCAL_LLM_GENERATION_FAILED`       | La generación falló por un motivo específico de la plataforma que el plugin representa con un código estable.                             |
| `LOCAL_LLM_IMAGE_GENERATION_FAILED` | No se pudo generar la imagen, por ejemplo, porque no había ningún estilo disponible.                                  |
| `LOCAL_LLM_UNKNOWN_ERROR`           | El SDK subyacente devolvió un error inesperado. Consulta `message` para obtener más información.                    |
