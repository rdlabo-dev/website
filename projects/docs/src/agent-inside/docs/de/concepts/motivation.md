---
title: "Warum ich Agent Inside entwickelt habe"
sourceRevision: 9ca7d7cd72151eebe843abca10298f69096a1629f4ae1c925e0e1fc86386d4af
---

Im März 2024 begann ich, in meiner App winecode Weinetiketten mit einem großen Sprachmodell zu lesen. Ich entwickle und betreibe die App selbst. Man sendet ein Foto und erhält die Angaben zum Wein. Dafür musste ich nur ein wenig am Prompt feilen.

Die Nutzer sollten die App auch in eigenen Worten bedienen können. Also begann ich, einen Chat einzubauen.

Dabei stellte ich fest, dass ich Funktionen meiner REST-API nochmals als „Tools“ für das Modell anbieten musste.

Selbst dann wählte das Modell nicht immer das richtige Tool. Ein besseres Modell half nur bedingt. Musste ich wirklich auch einen eigenen Agent Harness bauen?

Immer mehr Nutzer verwendeten KI-Assistenten wie Muse. Plötzlich musste ich auch MCP unterstützen.

Musste ich jetzt alles ein drittes Mal bauen?

Ob App, Chat oder MCP, der zugrunde liegende Vorgang bleibt gleich. Ich wollte Code und Tests für alle drei nutzen. Und wenn ich schon einen Agent Harness baute, wollte ich ihn auch für meine anderen Apps verwenden.

Deshalb habe ich Agent Inside entwickelt.

Mit Agent Inside können Sie [ein Tool einmal definieren](tools.md) und direkt aus Ihrer App, aus dem KI-Chat oder über MCP aufrufen. Ein integrierter [Agent Harness](agent-loop.md) prüft, ob der Modellvorschlag dem Nutzerwunsch entspricht.
