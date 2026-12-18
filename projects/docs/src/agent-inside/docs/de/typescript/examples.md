---
title: "Beispiele"
sourceRevision: 055e3d56c7e3cb0d968d6d58f768b1f4f5a52038199103c683c7742f5cbef5dd
---

Führen Sie `npm ci` im Stammverzeichnis des Repositorys aus. Die Beispiele in dieser Tabelle verwenden lokale Daten und vorgegebene Modellantworten.

| Beginnen Sie mit | Im Stammverzeichnis des Repositorys ausführen | Worauf zu achten ist |
| --- | --- | --- |
| [Verfügbarkeit der Tabelle](../../examples/typescript/tables.mjs) | `node examples/typescript/tables.mjs` | Chat und MCP geben beide 19 oder 20 Uhr für vier Gäste zurück. |
| [Buchungsänderung](../../examples/typescript/approval.mjs) | `node examples/typescript/approval.mjs` | Preis über MCP abfragen, bestätigen Sie in der App und wiederholen Sie die gleiche Entscheidung. Prüfen Sie, ob SQLite eine Änderung aufzeichnet. |
| [Musikbibliothek](../../examples/typescript/music.mjs) | `node examples/typescript/music.mjs` | Zwei Zuhörer stellen die gleiche Frage. Chat und MCP geben jeweils den letzten gespeicherten Song des aktuellen Hörers zurück. |
| [Nur Chat](../../examples/typescript/example.mjs) | `npm run example` | Der Agent ruft `stock` an und antwortet mit der Zählung. |
| [Nur MCP](../../examples/typescript/mcp.mjs) | `npm run example:mcp` | Der offizielle Client listet und ruft `stock` ohne Modell auf. |
| [Chat und MCP mit gemeinsam genutzten Tools](../../examples/typescript/support/inventory.mjs) | `npm run example && npm run example:mcp` | Beide importieren die gleiche `tools`-Karte. Ändern Sie die rote Zahl einmal und wiederholen Sie beide. |
| [Chat und MCP mit gemeinsam genutzten Berechtigungen](../../examples/typescript/shared.mjs) | `npm run example:shared` | Ein angemeldeter benutzer und ein scoped-token verwenden die gleiche inventarpolitik. |
| [Server- und Gerätehistorie](../../examples/typescript/history.mjs) | `node examples/typescript/history.mjs` | Vergleichen Sie eine neue Bestandssuche mit einer vorherigen Antwort, die nach einem Seitenwiederholungsversuch abgerufen wurde. |
| [Schätzung der Bestellungen im Restaurant](../../examples/typescript/restaurant/) | `node examples/typescript/restaurant/index.mjs` | Überprüfen Sie eine Auftragsschätzung über HTTP und MCP mit separaten Business- und Token-Budgets. |

Für eine Server-Integration, versuchen Sie die [Workers AI Handler mit Hono](providers/cloudflare.md#use-the-handler-with-hono) oder die [NestJS Inventardemo](../../examples/typescript/serverless-nestjs/README.md#inventory-demo). Beide Guides enthalten einen lokalen Check mit Scripted Model Responses.

## Gemeinsame Berechtigungen prüfen

Der angemeldete Benutzer und der Scoped MCP-Token sehen beide `red: 12 bottles`. Versuchen Sie eine zweite Lektüre mit `npm run example:shared -- shortage`. Beide Pfade geben `{"sku":"red","missing":8}` für ein Ziel von 20 Flaschen zurück. Um Ihren eigenen Lookup auszuprobieren, fügen Sie eine Lesefunktion neben `shortage` in [staff-tools.mjs](../../examples/typescript/support/staff-tools.mjs) hinzu und geben Sie ihren Namen nach `--` weiter. Das Offline-Modell sendet `{ sku: 'red' }` an den ausgewählten Read. Beide Lesevorgänge erfordern `inventory.read`. Das MCP-Token gewährt nur diese Berechtigung.

Verwenden Sie `npm run playground -- --shared shortage`, um dasselbe interaktiv mit wörtlichen SKUs zu lesen. Für natürliche Sprache sendet `npm run playground -- --shared --openrouter` oder `npm run playground -- --shared --vercel` **Bezahlte Anfragen** mit den gemeinsam genutzten Tools. Verwenden Sie nur synthetische Daten. Das Beispiel meldet sich als Demo-Benutzer an. Für ein separates Projekt installieren Sie zuerst das [Abhängigkeiten von Anbietern](providers/README.md).

## Playground ausprobieren

Führen Sie `npm run playground` aus und geben Sie `red` oder `blue` ein, dann `/new`, um neu zu starten oder `/exit`, um zu beenden. Der [Offline-Bremsvorrichtung](../../examples/typescript/support/local-provider.mjs) akzeptiert wörtliche SKUs, genehmigt und simuliert immer die Anzahl der Token.

Legen Sie für natürliche Sprache den entsprechenden Serverschlüssel fest und führen Sie explizit `npm run playground -- --openrouter` oder `npm run playground -- --vercel` aus. Diese Modi **Bezahlte Anfragen**. Versuchen Sie "Wie viele rote Flaschen?" gefolgt von "Wenn wir sechs davon verwenden, wie viele bleiben?"

## Das Buchungsbeispiel in der Produktion einsetzen

Das Buchungsbeispiel hat einen Gast und eine Buchung. Es verwendet einen HTTP-Client und ein privates Verzeichnis. Jeder Genehmigungsversuch öffnet SQLite neu und lädt den Thread in einen neuen Agent.

| Grenze | Ersetzen Sie die Demo mit | Überprüfen Sie vor dem Start |
| --- | --- | --- |
| Identität | [Beheben Sie die Sitzung und die aktuellen Berechtigungen](http.md#per-user-tool-permissions) bei jeder Anfrage. Binden Sie den Service an die ausgewählte Buchung. | Ein anderer Benutzer kann es nicht zitieren oder fortsetzen. Ein View-Only-Token kann die Aktion nicht auflisten oder aufrufen. |
| Bestätigung | Zeigen Sie das Ziel, Änderungen und Warnungen in Ihrer Benutzeroberfläche an. [Setzen Sie den gespeicherten Befehl fort](confirmation.md) auf eine ausdrückliche Entscheidung. | Ändern Sie den Preis vor dem Klick. Der Gast muss die neuen Bedingungen vor dem Speichern sehen. |
| Persistenz | Verwenden Sie ein [Lager mit einem Cross-Worker-Schloss](confirmation.md#storage-and-failure-recovery). Speichern Sie den Anspruch, bevor Sie den Dienst aufrufen. | Starten Sie einen Worker neu und wiederholen Sie die Entscheidung. Überprüfen Sie die Quittung und Buchungsversion. |
| Business Writer | Überprüfen Sie den aktuellen Besitz und die aktuelle Version atomar mit der Änderung und ihrem einzigartigen Erhalt. | Verlieren Sie die Antwort nach dem Commit. [Abgleich des Eingangs](confirmation.md#reconcile-an-uncertain-write) vor dem erneuten Versuch. |

Halten Sie MCP schreibgeschützt für diesen Workflow. Um bestätigte Schreibvorgänge durch MCP zu ermöglichen, das [Der Host muss seine eigene Genehmigung einholen und verbrauchen](../../sdk/typescript/mcp/README.md#host-approval). Die chat-entscheidung gehört zum ursprünglichen thread.

## Eine Korrektur prüfen

Führen Sie `npm run demo` vom Checkout aus. Das Skriptmodell schlägt Blau vor, obwohl die Frage nach Rot fragt. Der Prüfer bittet um eine Korrektur, bevor das Inventar-Tool ausgeführt wird.

```text
How many red bottles are in stock?
routine (rejected arguments) → routine (accept) → called stock → routine (accept)
12 red bottles in stock. · 25 tokens
Rejected blue before execution. Inventory reads: red
```

Die 25 simulierten Token beinhalten den abgelehnten Versuch. Die Demo beantwortet dann ein Follow-up, blockiert ein unbestätigtes Schreiben und stoppt eine Überbudget-Anfrage.

Um einer Korrektur in Ihrer App zu folgen, [Beobachten Sie einen Lauf](api.md#observing-a-run). Für eine vollständige integration sehen sie, wie der [Restaurant App](restaurant.md) eine stock-suche über den chat, seinen eigenen bildschirm und MCP teilt.
