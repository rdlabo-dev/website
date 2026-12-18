---
title: "Vercel AI Gateway"
sourceRevision: afb491f5541ab80acc7e074b6a7cc0da5ce50552b12c4f04629fb0173d8e8f17
---

Verwenden Sie weiterhin `tools` aus der [Abfrage freier Tische](../README.md#ask-about-a-table). Senden Sie das Gespräch über den Einstiegspunkt für das AI SDK an Ihr Gateway.

Installieren Sie Core mit `ai@^6.0.191` und `zod@^4.5.4`. Setzen Sie `AI_GATEWAY_API_KEY` auf dem Server. Diese Voreinstellung nimmt einen expliziten Gateway-API-Schlüssel, einschließlich auf Vercel. Es macht bezahlte Anfragen. Es werden keine OpenRouter oder Worker-Anmeldeinformationen benötigt.

Der Anbieter kann über Anfragen hinweg geteilt werden. Erstellen Sie die Tools und den Thread für die autorisierte Konversation.

```js
import { createAgent } from '@agent-inside/core';
import { aiSdk } from '@agent-inside/core/ai-sdk';
import { vercelGateway } from '@agent-inside/core/vercel';

const key = process.env.AI_GATEWAY_API_KEY;
if (!key) throw new Error('Set AI_GATEWAY_API_KEY');
const provider = vercelGateway(key);

const agent = createAgent({ model: aiSdk(provider), tools });
const thread = agent.startThread();
const turn = await thread.run('A table for four tonight?');
console.log(turn.text, turn.usage.totalTokens, turn.usage.cost);
```

Ersetzen Sie bei einem Server den Beispiel-Ort durch einen benutzerscoped Reader. [Binden Sie den Thread-Speicher](../conversations.md#continue-a-thread) an den gleichen Benutzer und Mandanten, bevor es über alle Anforderungen hinweg wieder aufgenommen wird.

Das Preset sendet Klassifizierung und Überprüfung an `typesafe-ai/jev` bis [Entscheidungs-API von Vercel](https://vercel.com/docs/ai-gateway/sdks-and-apis/openai-decisions). AI SDK 6 übernimmt Erzeugungs- und Tool-Aufrufe. Die Standardebenen sind `openai/gpt-4.1-mini`, `openai/gpt-4.1` und `openai/gpt-5`. Überschreiben Sie ein Tier mit `aiSdk(provider, { routine: 'openai/gpt-4.1' })`.

Die gemeldeten Gateway-Gebühren umfassen Entscheidungen und Generationen. Wenn keine Ladung verfügbar ist und kein passendes [Sätze](../usage.md#usage-and-cost) geliefert wurde, betragen die Kosten für die gesamte Runde `null`.
