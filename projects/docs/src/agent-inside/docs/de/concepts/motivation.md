---
title: "Motivation"
sourceRevision: 749756a5fd851be71e2fe8bcd7c3be500f60177d1b9d4b184d0f1d92c5ac6780
---

Im März 2024 begann ich in winecode, einer App, die ich entwickle und betreibe, Weinetiketten mit einem großen Sprachmodell zu lesen. Ich schickte ein Foto und bekam die Details zurück. Ein paar Anpassungen am Prompt genügten.

Dann fügte ich einen Chat hinzu.

Es war schwierig, das Modell zum richtigen Tool zu führen. Manchmal verwendete es gar keines.

Meine REST-API hatte bereits eine Dienstschicht. Warum implementierte ich dieselben Vorgänge erneut als Chat-Tools? Und musste ich einen eigenen Harness entwickeln, um die Modellaufrufe zu prüfen?

Als immer mehr Menschen Assistenten wie Muse nutzten, konnte ich mir vorstellen, dass sie meine Apps über ihren vertrauten Assistenten bedienen möchten. Ich begann zu glauben, dass jede meiner Geschäftsanwendungen auch einen MCP-Server brauchen würde.

Sollte ich das alles für jede App neu entwickeln?

Deshalb habe ich Agent Inside entwickelt. In jeder App kann ich [ein Tool einmal definieren](tools.md) und direkt, im Chat oder über MCP aufrufen. App-übergreifend kann ich den [Agent Harness wiederverwenden, der vorgeschlagene Aufrufe mit der Benutzeranfrage abgleicht](agent-loop.md).
