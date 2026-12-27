---
title: "Documentación de Agent Inside"
sourceRevision: 42ef17c8ee77d4cdab3d01a8c37ac0dc29520a74b3ce88f8f964f2ca978b60be
---

## Inicio rápido

Define `tables` una vez para responder a «¿Hay mesa para cuatro esta noche?» y úsala en tu aplicación, el chat y MCP.

- [Primeros pasos con TypeScript](typescript/README.md)
- [Primeros pasos con Python](python/README.md)

## Guías

- Herramientas — Reutiliza funciones y controla el acceso
  - [TypeScript](typescript/tools.md)
  - [Python](python/tools.md)
- Agentes — Añade chat a tu aplicación
  - [TypeScript](typescript/agent.md)
  - [Python](python/agent.md)
- Almacenamiento — Guarda y reanuda conversaciones
  - [TypeScript](typescript/storage.md)
  - [Python](python/storage.md)
- Aprobación — Permite revisar los cambios antes de guardarlos
  - [TypeScript](typescript/approval.md)
  - [Python](python/approval.md)
- Autenticación y autorización de MCP — Identifica a los usuarios y comprueba el acceso a las reservas
  - [TypeScript](typescript/authorization.md)
  - [Python](python/authorization.md)

## Referencia de la API

### Core

- Herramientas
  - [TypeScript](reference/typescript-tools.md)
  - [Python](reference/python-tools.md)
- Agentes
  - [TypeScript](reference/typescript-agent.md)
  - [Python](reference/python-agent.md)
- Almacenamiento
  - [TypeScript](reference/typescript-storage.md)
  - [Python](reference/python-storage.md)
- Aprobación
  - [TypeScript](reference/typescript-approval.md)
  - [Python](reference/python-approval.md)
- Entradas y salidas
  - [TypeScript](reference/typescript-inputs.md)
  - [Python](reference/python-inputs.md)
- Modelos y enrutamiento
  - [TypeScript](reference/typescript-models.md)
  - [Python](reference/python-models.md)
- [Errores](reference/errors.md#when-a-turn-stops)
- [Contexto y límites](reference/context.md)
- [Registro de eventos](reference/logging.md)

### MCP

- Crear un servidor y registrar herramientas
  - [TypeScript](reference/typescript-mcp.md)
  - [Python](reference/python-mcp.md)
- Configurar OAuth
  - [TypeScript](typescript/authorization.md#protect-the-mcp-server-with-oauth)
  - [Python](python/authorization.md#protect-the-mcp-server-with-oauth)

### HTTP

- [Protocolo HTTP](reference/http.md)

### Adaptadores

- Proveedores de modelos
  - [TypeScript](reference/typescript-model-providers.md)
  - [Python](reference/python-model-providers.md)
- Adaptadores de almacenamiento
  - [TypeScript](reference/typescript-storage-adapters.md)
  - [Python](reference/python-storage-adapters.md)

### Referencia del SDK

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

## Ejemplos

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- Reservas
  - [TypeScript](../examples/typescript/booking.mts)
  - [Python](../examples/python/booking.py)
- Servidor y cliente MCP
  - [TypeScript](examples/typescript-mcp.md)
  - [Python](examples/python-mcp.md)
- [Chat desde un navegador](examples/http.md)
- Almacenamiento
  - SQLite
    - [TypeScript](examples/typescript-storage.md)
    - [Python](examples/python-storage.md)
  - [Redis y Valkey](../examples/storage/README.md#redis-and-valkey)
  - [Cloudflare Durable Objects](../examples/storage/README.md#cloudflare-durable-objects)
- [NestJS y PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Conceptos

- [Por qué creé Agent Inside](concepts/motivation.md)
- [Una herramienta, tres formas de usarla](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Estándares](concepts/standards.md)
- [Pruebas de rendimiento](concepts/benchmarks.md)

## Guías de migración

- [Migrar hilos guardados](migration.md)
- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Compatibilidad

- TypeScript
  - El SDK se distribuye como módulos ES (ESM).
  - Para ejecutar un agente se necesita WebAssembly.
- Python
  - CPython estándar 3.12 o posterior
  - Paquetes wheel precompilados
    - Linux con glibc 2.17 o posterior (x86-64 o arm64)
    - macOS 11 o posterior (arm64)
    - Windows (x86-64)
