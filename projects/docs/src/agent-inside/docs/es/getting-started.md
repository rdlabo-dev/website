---
title: Primeros pasos
sourceRevision: e6ecc29a7fccd1ec16b650e2ec040b7ba795ae9ba8b3726d1f1bf9840db68369
---

## Playground

Abre **Playground** arriba para probar TypeScript o Python en el navegador. Empieza con **Mock model**, sin instalar nada ni usar una clave de API. Python descarga el entorno en el primer uso. Cambiar de SDK o de demo inicia una conversación nueva.

Consulta las mesas disponibles con **Restaurant**, comprueba existencias con **Inventory** o compara herramientas con los mismos permisos en **Shared**. Elige **Walkthrough** → **Vista previa** para ver cómo las existencias pasarían de 12 a 11 botellas. **Reservar** pide confirmación sin guardar el cambio. En el ordenador, arrastra los separadores o sitúa el foco en ellos y usa las flechas. Pulsa Intro para restablecer el separador. **Inspector** muestra las llamadas a herramientas y las decisiones de revisión. Cambia de **Chat** a **MCP** para consultar las entradas y salidas públicas sin llamar al modelo ni a las herramientas. Selecciona **Configuración del servidor** para ver cómo recibe el servidor las herramientas. Vuelve a **Chat** para recuperar la conversación y el borrador.

Con OpenRouter y Vercel AI Gateway, la conversación y los resultados se envían directamente al proveedor. Un mensaje puede generar varios cargos. Usa datos de prueba y una clave temporal con límite de gasto.

## Prueba el chat y MCP sin conexión

Pregunta «¿Hay mesa para cuatro esta noche?» en el chat y por MCP. Cada vía ejecuta la misma consulta una vez. Elige uno de los SDK. El modelo sigue un guion y no necesita clave de API.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach fae175c3bca73418ea6a757f9bd021fcb621dbc8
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
| Herramientas | [TypeScript · Herramientas](/docs/typescript-tools) | [Python · Herramientas](/docs/python-tools) |
| Proveedores de modelos | [TypeScript · Proveedores de modelos](/docs/typescript-providers) | [Python · Proveedores de modelos](/docs/python-providers) |
| Servidor MCP | [TypeScript · Servidor MCP](/docs/typescript-mcp) | [Python · Servidor MCP](/docs/python-mcp) |
| Conversaciones | [TypeScript · Conversaciones](/docs/typescript-conversations) | [Python · Conversaciones](/docs/python-conversations) |
| Aprobación y recuperación | [TypeScript · Aprobación y recuperación](/docs/typescript-confirmation) | [Python · Aprobación y recuperación](/docs/python-confirmation) |
| Ejemplos | [TypeScript · Ejemplos](/docs/typescript-examples) | [Python · Ejemplos](/docs/python-examples) |
| Referencia de la API | [TypeScript · Referencia de la API](/docs/typescript-api) | [Python · Referencia de la API](/docs/python-api) |

Conceptos comunes · [Arquitectura](/docs/architecture) · [Contrato de herramientas](/docs/tool-contract)

### TypeScript SDK

- **Proveedores de modelos** · [Chat Completions](/docs/typescript-providers-chat-completions) · [Workers AI](/docs/typescript-providers-cloudflare) · [OpenRouter](/docs/typescript-providers-openrouter) · [Vercel AI SDK](/docs/typescript-providers-vercel)
- **Entrada y contexto** · [Archivos adjuntos](/docs/typescript-client-input) · [Contexto](/docs/typescript-context) · [Salida estructurada](/docs/typescript-structured) · [HTTP](/docs/typescript-http)
- **Ejecución** · [Ejecución](/docs/typescript-execution) · [Invocación](/docs/typescript-invocation) · [Almacenamiento](/docs/typescript-store-recipes) · [Consumo](/docs/typescript-usage) · [Migración de herramientas](/docs/typescript-tool-migration)
- **UI** · [Integración con la pantalla](/docs/typescript-screen) · [Headless UI](/docs/typescript-headless-ui) · [Ejemplo de restaurante](/docs/typescript-restaurant)
