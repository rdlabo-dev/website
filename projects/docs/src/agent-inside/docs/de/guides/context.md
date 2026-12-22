---
title: "Kontext"
sourceRevision: c861c96a708713b4e154806899913e1a3a99c2ae896c23c3a53bd925f33d35c1
---

Ein Gast betrachtet das Restaurant West und fragt „Wie viele Plätze?“. Das Modell benötigt den Restaurantnamen. Ihr Tool benötigt die Berechtigungen des authentifizierten Gastes.

| Feld | Übergabe | Für Modell und Prüfer sichtbar? |
| --- | --- | --- |
| `context` | Dienste und Rechte des aktuellen Aufrufers | Nein, außer Ihr Tool gibt sie zurück |
| `ephemeral` | Öffentliche Fakten dieser Runde, etwa das gewählte Restaurant | Ja |
| `instructions` | Vertrauenswürdige Regeln wie „Preise in JPY angeben“ | Ja |
| `prior` | Frühere Frage-Antwort-Paare für `agent.run` | Ja |

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## Gesprächsverlauf

Verwenden Sie `prior` für den von der App verwalteten Verlauf, etwa `[["Dinner?", "How many guests?"]]`. Threads und [HTTP](http.md) verwalten ihren Verlauf selbst. Setzen Sie beim Aufruf von `handle` auf dem Server `context`, `instructions` und `ephemeral`.

Diese Felder werden nicht im Gesprächsverlauf gespeichert. Antworten und vorgeschlagene Aufrufe können Informationen wiederholen, die das Modell gesehen hat.

## Grenzen

Bildschirmdaten und bisheriges Gespräch dürfen zusammen 16 KiB umfassen. Für serialisierte Vorgaben einschließlich Anweisungen gelten 64 KiB. Die gesamte Modellanfrage samt Tool-Definitionen darf vor dem Hinzufügen von Anhängen ebenfalls höchstens 64 KiB umfassen.
