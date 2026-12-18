---
title: "Ejemplos"
sourceRevision: e510b765ef63f6031774d54c77718ceb2ca3310ca6456b387dd2df3383a5bd62
---

Abre el [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) y elige **Python** con **Mock model**. No necesitas una clave de API.

**Restaurant** consulta automáticamente la disponibilidad para cuatro personas. Selecciona **5 personas** y compara ambas llamadas en **Inspector → Modelo**. El argumento `guests` cambia de 4 a 5. Solo queda disponible el horario de las 20:00.

## Comparar dos lecturas

En **Shared**, compara **Existencias de rojo** (12 botellas) y **Faltantes de rojo** (faltan 8 para llegar a 20). Ambas lecturas usan el mismo permiso simulado del personal. Cambia de **Chat** a **MCP** para comparar las mismas herramientas con sus entradas y salidas públicas. Selecciona **Configuración del servidor** para ver cómo las recibe el servidor. Python muestra una vista previa de las definiciones de lectura sin enviar solicitudes MCP. Vuelve a **Chat** antes de continuar.

## Inspeccionar una corrección

Selecciona **Walkthrough**. La primera pregunta pide botellas rojas. **Revisor** muestra la propuesta rechazada para las azules y la corrección a rojas. **Eventos** muestra que la herramienta de inventario solo se ejecutó una vez. Selecciona **Reservar** para ver cómo se detiene la solicitud antes de guardar cualquier cambio.

## Inspeccionar una consulta

En **Inventory**, compara **Rojo** (12), **Azul** (8) y **Rosado** (0). La función de Python lee cantidades fijas. En tu aplicación, la misma función tipada puede consultar la base de datos de inventario.

## Inspeccionar una recuperación

Tras [instalar el SDK](README.md), ejecuta `python -I examples/python/recovery.py` desde la raíz del repositorio. El [ejemplo de SQLite](../../examples/python/recovery.py) simula la pérdida de una respuesta tras confirmar una reserva. Después de reiniciar, busca el identificador de operación original en el diario. Rechaza cualquier solicitud diferente con el mismo identificador. Para la solicitud original, devuelve el comprobante guardado sin llamar al modelo ni volver a reservar.

Consulta [Confirmación y recuperación](confirmation.md) para conocer el flujo de aprobación y el uso del diario.

## Ejecutar en local

Con el SDK instalado, ejecuta estos comandos desde la raíz del repositorio.

- [Comparte una función entre el chat y un cliente MCP](../../examples/python/shared.py) con `python -I examples/python/shared.py` tras instalar el [extra de MCP](mcp.md).
- [Vuelve a abrir un hilo persistente](../../examples/python/thread.py) con `python -I examples/python/thread.py`.
- [Compara JSON y SSE](../../examples/python/screen.py) con `python -I examples/python/screen.py` tras ejecutar `python -m pip install starlette httpx2`.
