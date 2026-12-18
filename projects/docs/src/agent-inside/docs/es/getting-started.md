---
title: Primeros pasos
sourceRevision: e4f09ae3dcf4ef692199397381588985c5f5576ce0d79d10a0f8c9f97266d39a
---

## Prueba el chat y MCP sin conexión

Pregunta «¿Hay mesa para cuatro esta noche?» en el chat y por MCP. Cada vía ejecuta la misma consulta una vez. Elige uno de los SDK. El modelo sigue un guion y no necesita clave de API.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 53cc4a556f5aadfcffd7ca4561cdaab699c7591a
```

Ejecuta los comandos desde la raíz del repositorio.

### TypeScript

Node.js 22+ · npm

```sh
npm ci
node examples/typescript/tables.mjs
```

### Python

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# Desde la raíz del repositorio con Rust instalado
python -m pip install './sdk/python[chat,mcp]'
python -I examples/python/shared.py
```

Ambos SDK muestran las mismas horas.

```text
Chat: 7 pm or 8 pm
MCP: 7 pm or 8 pm
```

## Conecta un modelo en línea

[TypeScript](/docs/typescript) · [Python](/docs/python) · [Diferencias entre los SDK](/docs/sdk-differences)

## Del presupuesto al cambio de reserva

La reserva para dos cuesta 11 500 ¥. Cotizar 19 500 ¥ para cuatro o preparar un borrador para tres no la modifica. Para confirmar tres por 15 500 ¥, revisa la vista previa y solicita otra aprobación si cambian las condiciones. Comprueba los permisos y la versión de la reserva. Guarda el comprobante y el cambio en una sola transacción con un identificador de operación único para evitar duplicados al reintentar.

[Guía de desarrollo](/docs/developer-guide)

## Más información

| Tema | TypeScript | Python |
| --- | --- | --- |
| Herramientas | [TypeScript · Herramientas](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tools.md) | [Python · Herramientas](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/tools.md) |
| Proveedores de modelos | [TypeScript · Proveedores de modelos](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/README.md) | [Python · Proveedores de modelos](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/providers/README.md) |
| Servidor MCP | [TypeScript · Servidor MCP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/mcp.md) | [Python · Servidor MCP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/mcp.md) |
| Conversaciones | [TypeScript · Conversaciones](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/conversations.md) | [Python · Conversaciones](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/conversations.md) |
| Aprobación y recuperación | [TypeScript · Aprobación y recuperación](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/confirmation.md) | [Python · Aprobación y recuperación](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/confirmation.md) |
| Ejemplos | [TypeScript · Ejemplos](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/examples.md) | [Python · Ejemplos](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/examples.md) |
| Referencia de la API | [TypeScript · Referencia de la API](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/api.md) | [Python · Referencia de la API](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/api.md) |

Conceptos comunes · [Arquitectura](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/architecture.md) · [Contrato de herramientas](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/tool-contract.md)

### TypeScript SDK

- **Proveedores de modelos** · [Chat Completions](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/chat-completions.md) · [Workers AI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/cloudflare.md) · [OpenRouter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/openrouter.md) · [Vercel AI SDK](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/vercel.md)
- **Entrada y contexto** · [Archivos adjuntos](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/client-input.md) · [Contexto](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/context.md) · [Salida estructurada](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/structured.md) · [HTTP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/http.md)
- **Ejecución** · [Ejecución](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/execution.md) · [Invocación](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/invocation.md) · [Almacenamiento](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/store-recipes.md) · [Consumo](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/usage.md) · [Migración de herramientas](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tool-migration.md)
- **UI** · [Integración con la pantalla](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/screen.md) · [Headless UI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/headless-ui.md) · [Ejemplo de restaurante](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/restaurant.md)
