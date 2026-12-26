---
title: "Por qué creé Agent Inside"
sourceRevision: 9ca7d7cd72151eebe843abca10298f69096a1629f4ae1c925e0e1fc86386d4af
---

En marzo de 2024 empecé a usar un modelo de lenguaje grande para leer etiquetas de vino en winecode, una aplicación que desarrollo y gestiono. Envías una foto y recibes los detalles del vino. Bastó con ajustar un poco el prompt.

También quería que la gente pudiera usar la aplicación con sus propias palabras. Así que decidí añadir un chat.

Entonces descubrí que tendría que volver a exponer como «herramientas» del modelo las funciones que ya ofrecía mediante una API REST.

Aun así, el modelo no siempre elegía la herramienta adecuada. Cambiar a un modelo mejor solo resolvía parte del problema. ¿De verdad tenía que crear también mi propio Agent Harness?

Mientras tanto, la gente empezaba a usar asistentes de IA como Muse y de pronto necesitaba admitir MCP.

¿Tendría que hacerlo todo por tercera vez?

La operación subyacente es la misma desde la aplicación, el chat o MCP. Quería reutilizar el código y las pruebas en los tres casos. Y si iba a crear un Agent Harness, quería aprovecharlo en las demás aplicaciones que desarrollo y gestiono.

Por eso creé Agent Inside.

Con Agent Inside puedes [definir una herramienta una sola vez](tools.md) y llamarla directamente desde la aplicación, desde el chat con IA o mediante MCP. El [Agent Harness](agent-loop.md) integrado comprueba si la operación propuesta por el modelo coincide con la petición del usuario.
