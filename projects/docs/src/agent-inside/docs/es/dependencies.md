---
title: "Compatibilidad de las dependencias"
sourceRevision: b18e1e46aeb5325de38ff858ab7d1e6453f8066f2e63d5c8413ea72a57c59cae
---

Los manifiestos de los paquetes definen las versiones compatibles. El SDK de TypeScript fija las versiones de la interfaz de proveedores de AI SDK y del servidor MCP. Como dependencia opcional de tipo peer, admite versiones de OpenAI que cumplan `^4.0.141`. El SDK de Python fija las versiones de Pydantic y del SDK opcional de MCP.

Después de ejecutar `npm run setup`, ejecuta `npm run test:packages` para probar las versiones que se usan en la integración continua (CI). Ejecuta `npm run test:packages -- --updates` para repetir las pruebas de los paquetes instalados con las actualizaciones candidatas de la misma versión mayor. El segundo comando usa las opciones de sustitución de versiones de npm y uv en un proyecto temporal que consume los paquetes y muestra las versiones resueltas. Ambas ejecuciones requieren acceso a los registros para la instalación. Las pruebas usan respuestas de modelo preparadas de antemano y se ejecutan sin conexión.

## Entornos de ejecución cubiertos

Usa Node.js 24 para comprobar el paquete de TypeScript instalado. El ejemplo de NestJS también se ejecuta en Node.js 26 con PostgreSQL. El ejemplo prueba una integración en ese entorno. No establece una versión mínima de Node.js ni garantiza la cobertura de todos los navegadores o entornos de ejecución edge.

Los paquetes wheel publicados con la ABI estable de Python requieren CPython 3.12 o posterior. El [flujo de trabajo de los paquetes wheel](../.github/workflows/wheels.yml) compila con 3.12, comprueba 3.15 y verifica la instalación de los paquetes publicados en 3.14. Los paquetes se generan para Linux con glibc 2.17 o posterior (x86-64 y arm64), macOS 11 o posterior (arm64) y Windows (x64). La CI usa imágenes concretas y no prueba todas las versiones de los sistemas operativos o de los intérpretes.

## Comprobación local del 26 de diciembre de 2026

El conjunto de versiones candidatas superó las pruebas de los paquetes instalados en macOS arm64 con Node 24.17.0 y Python 3.12.16. Se comprobaron los tipos, 27 casos compartidos, 50 casos de API por lenguaje, MCP y la recuperación de hilos entre lenguajes.

| Dependencia | Versión de referencia | Versión candidata |
| --- | --- | --- |
| AI SDK | 7.1.15 | 7.1.20 |
| Proveedor de AI SDK | 4.0.43 | 4.0.43 |
| Adaptador de OpenAI | 4.0.141 | 4.0.144 |
| Adaptador de Google | 4.0.146 | 4.0.149 |
| Adaptador de Anthropic | 4.0.125 | 4.0.128 |
| Cliente y servidor MCP de TypeScript | 2.5.0 | 2.6.0 |
| MCP de Python | 2.4.0 | 2.4.1 |
| Pydantic | 2.14.4 | 2.14.4 |

La prueba abarca una sola combinación de versiones resueltas. Superarla no modifica los requisitos publicados. Revisa los cambios de cada dependencia antes de actualizar la versión fijada.
