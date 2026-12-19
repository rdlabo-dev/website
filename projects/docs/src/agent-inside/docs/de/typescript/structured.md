---
title: "Ein strukturiertes Gespräch beginnen"
sourceRevision: d98246f60d31c6ddcde51dab7358d5f5bcb86180732d363bd2786c8b35011291
---

Verwenden Sie denselben Agenten für Text und typisierte Ergebnisse. Setzen Sie `output` beim Durchlauf mit besonderem Ausgabeformat. Siehe [Bestandsbeispiel](../../examples/typescript/structured.ts).

```ts
import { createAgent } from '@agent-inside/core';
import { z } from 'zod';

const agent = createAgent({ model, tools });
const output = z.strictObject({ message: z.string(), options: z.array(z.string()) });
const turn = await agent.run('Which tables are available?', { output });
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

### Antwortsprache und Auswahlmöglichkeiten

Verwenden Sie für Anzeigetext die Sprache des Benutzers. Definieren Sie Auswahlbeschränkungen im Schema. Begrenzen Sie mit [screenStep](screen.md#optional-controls) Vorschläge auf aktuelle Bedienelemente.

### Lesezugriffe und eigene Antworten kombinieren

Registrieren Sie die [Tools](tools.md) einmal und übergeben Sie bei jedem Durchlauf autorisierte Dienste in `context`. Prüfen Sie vor der Anzeige das [Durchlaufergebnis](invocation.md#get-a-typed-result). Eine gültige Karte allein bestätigt keine Buchung.
