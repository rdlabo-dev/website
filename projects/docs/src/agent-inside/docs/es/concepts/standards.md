---
title: "Estándares"
sourceRevision: d8df449d9982066a3fb39092e321b271922f60fdc91efdfe17a0df517570ee3a
---

Agent Inside se basa en estándares que tu aplicación quizá ya admita. Puedes conservar la validación de entradas, las rutas HTTP y el proveedor de identidad.

## Standard Schema y JSON Schema

Un validador comprueba valores. Los modelos y clientes MCP también necesitan una descripción de los valores que pueden enviar. En TypeScript, un solo esquema sirve para ambas cosas.

Un validador compatible con [Standard Schema V1](https://standardschema.dev/) permite reutilizar la validación de entradas en herramientas. Si también admite Standard JSON Schema V1, el SDK puede generar una descripción para modelos y clientes MCP con la misma definición. Consulta [cómo elegir un esquema](../reference/typescript-tools.md#schemas).

## Anotaciones de tipos de Python

El SDK deduce las entradas y salidas de las [anotaciones de función](../reference/python-tools.md#schemas). Describe la función al modelo en la cadena de documentación y usa [TypedDict](../../test/tools.py) para definir los campos públicos de un registro.

## Estándares web

En TypeScript, `agent.handle(request)` acepta una `Request` de Fetch y devuelve una `Response`. En Python, puedes montar el agente en una ruta HTTP de ASGI. Ambos usan el [mismo protocolo de chat](../examples/http.md).

## MCP y autorización

La [especificación de herramientas de MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) permite a los clientes descubrir e invocar las operaciones que expones. El cliente controla el orden de las llamadas.

Puedes usar tu [emisor de tokens actual](../README.md#mcp) para la [autorización de MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) en recursos protegidos. La aplicación determina a qué registros tiene acceso el solicitante. Un token por sí solo no autoriza un cambio concreto.

El SDK oficial gestiona [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) y la negociación del protocolo. Tu aplicación puede exponer herramientas existentes a clientes MCP sin implementar el transporte.

## Conectar modelos

Los endpoints compatibles con la [especificación de proveedores del AI SDK](https://ai-sdk.dev/providers/community-providers/custom-providers) o [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) permiten cambiar de modelo sin modificar las definiciones de herramientas ni la lógica del servicio de reservas.
