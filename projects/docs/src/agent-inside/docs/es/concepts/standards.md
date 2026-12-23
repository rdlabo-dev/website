---
title: "Estándares"
sourceRevision: d0eb568581e978efb64130757200eb71772cc490c8773194739a5c1a05a7615a
---

Agent Inside usa los contratos que ya implementa tu aplicación. Puedes conservar tu validación, rutas HTTP y proveedor de identidad.

## Standard Schema y JSON Schema

Un validador comprueba un valor. Un modelo o cliente MCP también necesita una descripción de los valores que puede enviar. En TypeScript un esquema puede proporcionar ambas cosas.

Las lecturas directas usan [Standard Schema V1](https://standardschema.dev/). Los modelos, las respuestas estructuradas y MCP también necesitan Standard JSON Schema V1. Consulta las [opciones de esquema](../typescript/tools.md#schemas). El [ejemplo con ArkType](../../test/standard.mjs) prueba HTTP sin instalar Zod.

## Anotaciones de tipos de Python

El SDK deduce la entrada y la salida de las [anotaciones de tu función](../python/tools.md#schemas). La cadena de documentación explica al modelo qué hace la función. Para un registro, usa un [TypedDict](../../test/tools.py) para describir los campos públicos.

## Estándares web

Un agente TypeScript acepta una petición Fetch de tipo `Request` y devuelve una `Response` mediante `agent.handle(request)`. Un agente Python se integra en una ruta HTTP de ASGI. Ambos usan el [mismo protocolo de chat](../guides/http.md).

## MCP y autorización

El [protocolo de herramientas MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) permite al cliente descubrir e invocar las operaciones que expones. El cliente ejecuta su propio bucle.

Para recursos protegidos la [autorización MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) puede usar tu [emisor actual](../guides/authorization.md). Tu aplicación decide a qué registros puede acceder el solicitante. Un token por sí solo no confirma un cambio concreto.

Los SDK oficiales gestionan [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) y la negociación del protocolo. Ambas integraciones filtran las herramientas que se pueden descubrir, vuelven a comprobar el acceso en cada llamada, validan la salida estructurada e incluyen texto JSON. Los resultados inválidos se convierten en errores genéricos de herramienta. Las acciones requieren almacenamiento persistente y [aprobación del host](../guides/approval.md#mcp).

## Conexiones a modelos

[AI SDK V4](https://ai-sdk.dev/providers/community-providers/custom-providers) y [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) proporcionan respuestas del modelo sin streaming. Valida localmente los argumentos generados. Una revisión truncada no puede autorizar una llamada. La aplicación gestiona las credenciales del proveedor y la conexión.
