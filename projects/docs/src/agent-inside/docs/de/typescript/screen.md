---
title: "Eigene Anfragen verwenden und Aktionen auf dem Bildschirm vorschlagen"
sourceRevision: 56f2dc8e4d92f361e044f61732885d0bf5dda2b788906ebe10caa22ea3954331
---

## Katalog einmalig registrieren

Verwenden Sie dieselben Tools für [Chat und MCP](tools.md#restrict-a-screen-to-the-current-shop). Das [Bestandsbeispiel](../../examples/typescript/screen.mjs) akzeptiert JSON-POST mit `{"message":"How many red bottles?"}`. Authentifizieren Sie den Aufrufer und übergeben Sie bei jedem Aufruf den autorisierten Shopdienst als `context`.

## Eigene Anfragen

Begrenzen Sie bei anderen Anfragekörpern die Größe und parsen Sie JSON im HTTP-Handler. Validieren Sie einmal mit dem Eingabeschema Ihrer App, etwa mit `const input = await schema.safeParseAsync(body)` bei Zod. Geben Sie bei ungültiger Eingabe HTTP 400 zurück. Übergeben Sie `input.data.message` an `run` und leiten Sie das Anfragesignal weiter. Ermitteln Sie Rechte und Bedienelemente aus vertrauenswürdigem App-Zustand.

## Optionale Steuerelemente

Installieren Sie `zod@^4.5.4` für `screenStep`. Übergeben Sie sichtbare Bedienelemente an das Modell und validieren Sie seinen Vorschlag mit derselben Liste.

```ts
import { createAgent } from '@agent-inside/core';
import { screenStep } from '@agent-inside/core/context/schema';

const agent = createAgent({ model, tools });
const controls = [{ id: 1, kind: 'open', label: 'Reservation' }] as const;
const turn = await agent.run(request, {
  context: session.shop,
  ephemeral: { controls: [...controls] },
  output: screenStep(controls),
});
if (turn.finishReason !== 'completed') return turn.toResponse();
return turn.toResponse({ serialize: value => value });
```

Der Vorschlag kann sichtbare Eingabefelder ändern oder eine Aktion benennen. Ohne Bedienelemente sind nur leere Felder und eine Nullaktion gültig. Die App zeigt den Vorschlag und prüft beim Absenden Rechte und Werte erneut.

## Strukturierte Antworten in der Restaurant-App

Verwenden Sie [typisierte Ausgabe](structured.md) für eine Reservierungskarte. Schreiben Sie die Reservierung erst nach den üblichen Freigabe- und Validierungsprüfungen der App.

## Eigenen HTTP-Transport verwenden

Für JSON- und Streaming-Antworten siehe [HTTP-Leitfaden](http.md). Behandeln Sie unvollständige Runden vor dem Serialisieren einer Karte.

## Eine Antwort auf den ausgewählten Datensatz stützen

Laden Sie den ausgewählten Datensatz nach der Zugriffsprüfung. Übergeben Sie in `ephemeral` nur für das Modell sichtbare Felder. Private Dienste bleiben in `context`. Muss ein Tool auf diesen Datensatz beschränkt sein, binden Sie den autorisierten Dienst im Host daran.
