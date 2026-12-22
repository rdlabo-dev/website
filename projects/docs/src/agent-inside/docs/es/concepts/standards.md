---
title: "Estándares"
sourceRevision: 9ba1de8db7229e608bc7b0e791601a466fa6941334ad3e2fef7a0957af20e23e
---

Una herramienta valida los valores localmente. Los modelos y clientes MCP también necesitan una descripción de los valores que pueden enviar. Agent Inside deriva ambas cosas de [esquemas de TypeScript](../typescript/README.md#schemas) o [anotaciones de Python](../python/README.md#schemas).

El [endpoint de chat](../guides/http.md) usa Fetch en TypeScript y ASGI en Python. La aplicación decide cómo autenticar solicitudes y guardar conversaciones.

Los clientes externos usan [herramientas MCP](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) y ejecutan su propio bucle de agente. La [autorización MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) regula el acceso a recursos protegidos. La aplicación verifica los permisos de cada operación y obtiene [aprobación](approval.md) para el cambio concreto.
