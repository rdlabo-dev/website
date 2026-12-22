---
title: "Motivación"
sourceRevision: 749756a5fd851be71e2fe8bcd7c3be500f60177d1b9d4b184d0f1d92c5ac6780
---

En marzo de 2024 empecé a usar un modelo de lenguaje de gran tamaño para leer etiquetas de vino en winecode, una aplicación que desarrollo y gestiono. Enviaba una foto y recibía los detalles. Bastaron unos ajustes en el prompt.

Después añadí el chat.

Costaba conseguir que el modelo usara la herramienta adecuada. A veces no usaba ninguna.

Mi API REST ya tenía una capa de servicios. ¿Por qué volvía a implementar las mismas operaciones como herramientas de chat? ¿Tenía que crear mi propio sistema de control para verificar las llamadas del modelo?

Cuando la gente empezó a usar asistentes como Muse, imaginé que querrían usar mis aplicaciones desde su asistente habitual. Empecé a pensar que cada aplicación de negocio que desarrollara necesitaría también un servidor MCP.

¿Iba a construir todo eso de nuevo para cada aplicación?

Por eso creé Agent Inside. En cada aplicación puedo [definir una herramienta una vez](tools.md) y llamarla directamente, desde el chat o por MCP. Entre aplicaciones puedo reutilizar el [Agent Harness que contrasta las llamadas propuestas con la solicitud del usuario](agent-loop.md).
