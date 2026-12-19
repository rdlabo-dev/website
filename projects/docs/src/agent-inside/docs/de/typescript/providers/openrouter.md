---
title: "OpenRouter"
sourceRevision: 0ecfcead85166b83f63ca22ed7abcb3f1f8c4eaa0fddfda388c4bd7dc3dab4e8
---

Für die [Abfrage freier Tische](../README.md#ask-about-a-table) kann der direkte Adapter die Generierung und Überprüfung übernehmen. Verwenden Sie das Setup unten, um Entscheidungen zu einem separaten Modell zu leiten.

Der [AI SDK Anbieter](https://github.com/OpenRouterTeam/ai-sdk-provider) übernimmt die Antworterzeugung. Der [Entscheidungskunde](https://openrouter.ai/typesafe/jev-1.14) verwendet Jev für Routing und Überprüfung. Konfigurieren Sie beide auf dem Server.

Das direkte Beispiel verwendet `OPENROUTER_API_KEY` und `OPENROUTER_MODEL` auf dem Server und sendet bezahlte Anfragen. Log `turn.usage` innerhalb der Schleife, um jede Runde zu inspizieren.

Für das AI SDK-Preset sind die Standardebenen `openai/gpt-6-luna`, `openai/gpt-6.1-terra` und `openai/gpt-6.3-astra`. Jev betrachtet die Frage und die jüngsten Gesprächsrunden. Jeder Aufruf gibt seine eigene Nutzung zurück, einschließlich der Überprüfungen vor Ausführung und Lieferung.

Für benutzerdefinierte Anmeldeinformationen, Fristen oder einen anderen Endpunkt, bauen Sie die Verbindung mit Ihren eigenen Kunden auf.

```js
import { openRouterProvider } from '@agent-inside/core/openrouter';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { OpenRouter } from '@openrouter/sdk';

const apiKey = process.env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error('Set OPENROUTER_API_KEY');
const chat = createOpenRouter({ apiKey });
const client = new OpenRouter({ apiKey });
const provider = openRouterProvider(chat, client.alpha.decisions);
```

`openRouterJev` ist standardmäßig `typesafe/jev-1.14`. Es akzeptiert die `alpha.decisions`-Ressource des offiziellen Clients, sodass die App die Authentifizierung, Timeouts und SDK-Updates steuert. Der alpha-endpunkt kann sich unabhängig vom chat ändern. Jev erhält modell-sichtbaren Kontext und vorgeschlagene Aktionen oder Antworten zur Überprüfung. Legen Sie nur Daten offen, die für beide Dienste autorisiert sind.

Wenn OpenRouter die Kosten für alle Proben meldet, summiert `usage.cost` sie. Für fehlende Gebühren liefert der Standardkatalog Schätzungen für förderfähige Modelle. Optionale [Sätze](../usage.md#usage-and-cost) decken Lücken wie Jev. Stellen Sie `openRouter(key, { pricing: false })` ein, um Kataloganforderungen zu überspringen. Überprüfen Sie [turn.finishReason](../api.md#completion-and-recovery) und notieren Sie die beobachtete Nutzung, auch wenn die Generation ausfällt.

Mit [Cloudflare AI Gateway für OpenRouter](https://developers.cloudflare.com/ai-gateway/usage/providers/openrouter/)? Setzen Sie den `baseURL` des Chat-Anbieters auf den OpenRouter-Endpunkt des Gateways. Der Decisions-Client sendet weiterhin seine eigenen Anfragen separat.
