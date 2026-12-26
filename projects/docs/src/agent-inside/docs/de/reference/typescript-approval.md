---
title: "API-Referenz für Freigaben (TypeScript)"
sourceRevision: 132cf4d03102274956bd09901ac85bfdaac96381a95c1ed235c95ebf24572adc
---

## Vorschaufelder

Geben Sie diese Felder in der Vorschau zurück. Der serialisierte Vorschlag darf höchstens 16 KiB umfassen.

| Feld | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `revision` | string | Ja | — | Nicht leere private Version aller wesentlichen Bedingungen. Beim Commit erneut prüfen. |
| `summary` | string | Ja | — | Nicht leere Beschreibung der geplanten Änderung. |
| `changes` | Objekt | Ja | — | Nicht leere öffentliche Felder mit den Auswirkungen. |
| `warnings` | Liste von Zeichenketten | Nein | Keine | Vor der Entscheidung jede Warnung anzeigen. |

Im öffentlichen offenen Ergebnis fehlt `revision`. Siehe [Beispiel für ein Vorschauergebnis](../typescript/approval.md#preview-the-change).

### Freigegebene Bedingungen beim Commit prüfen

Nach der Freigabe übergibt das SDK `actionId` und `revision` an den Callback `execute`. Nutzen Sie dieselbe Vertragsversion für Erstanfrage, Entscheidung und Wiederherstellung. Direktaufrufe verwenden standardmäßig die Tool-ID.

| Bedingung | Status |
| --- | --- |
| Erneute Vorschau bei Freigabe zeigt geänderte Bedingungen | `pending` mit neuer `actionId` |
| Der Dienst erkennt vor dem Commit einen Konflikt und löst ohne Schreibzugriff `VersionConflictError` aus | `not_executed` |
| Der Dienst bestätigt die genehmigte Änderung | `executed` |
| Der Nutzer lehnt ab | `rejected` |
| Das Schreibergebnis lässt sich nicht prüfen | `outcome_unknown` |

## Eigenschaften für Entscheidungen und Wiederherstellung

Nutzen Sie für Funktionen und Formulare die [Direktaufrufoptionen](typescript-tools.md#properties-for-direct-calls). Für Chat siehe [Entscheidungsargumente](typescript-agent.md#approve-or-reject-a-proposal) und [Ergebnisfelder](typescript-agent.md#result), für MCP die [Freigabe im Host](../examples/typescript-mcp.md#approve-changes-in-the-host).

Übergeben Sie für die [Diagnose](logging.md) bei jedem Direktaufruf `logger`, auch bei Freigabe, Ablehnung und `restore`. Das SDK speichert den Logger nicht mit dem Vorschlag.

## Freigabefrist festlegen

Setzen Sie `approvalTimeoutMs` im zweiten Argument bei direktem Aufruf eines Tools wie `updateBooking` oder bei Verwendung von `agent.run()` oder `agent.handle()`.

| Einstellung | Verhalten |
| --- | --- |
| Typ | Positive ganze Zahl |
| Einheit | Millisekunden |
| Standardwert | `900000` (15 Minuten) |
| Zeitpunkt der Festlegung | Bei Vorschlagserstellung. Bei der Entscheidung nicht änderbar. |
| Beginn | Bei Ausgabe des Vorschlags durch das SDK |
| Wiederherstellung | Ursprüngliche Ablaufzeit bleibt erhalten |
| Erneute Freigabe | Neue gleich lange Frist bei Ausgabe eines neuen Vorschlags |
| Neue Anfrage | Standardwert ohne erneute Angabe |

## Formularwerte mit einem Modell vorschlagen

Nutzen Sie als Ausfüllhilfe das Eingabeschema von `updateBooking` als Antworttyp, ohne Tools zu registrieren. Bei einer Buchung für zwei ergibt „Zwei weitere Gäste hinzufügen“ den Wert `{ guests: 4 }`. Tragen Sie ihn ins Formular ein. Die Buchung bleibt unverändert.

Nutzen Sie Chatmodell und Speicher für `model` und `storage` und das Buchungsformular der App für `form`. Verändert die Validierung Werte, definieren Sie ein separates Formularschema und transformieren Sie die Eingabe einmal bei Vorschlagserstellung.

```ts
import { createAgent } from '@agent-inside/core'
import { updateBooking } from './booking'

const draft = await createAgent({ model }).run('Add two more guests', {
  storage, ephemeral: { guests: 2 }, output: updateBooking.inputSchema,
})
if (draft.status === 'completed') {
  form.fill(draft.output)
}
```

[Erstellen Sie einen Vorschlag aus den Formularwerten](../typescript/approval.md#request-approval-in-a-form), nachdem der Nutzer die Felder geprüft und bearbeitet hat.

## Weiterführende Ressourcen

- [Speicher- und Commit-Garantien](../typescript/approval.md#save-changes-in-a-booking-service)
- [Wiederherstellung](../typescript/approval.md#recover-when-no-response-arrives-after-approval)
- [Preisberechnung](../../test/booking.ts)
- [SQLite-Speicher](../../examples/storage/sqlite.ts)
- [Formularfreigabe](../../test/direct.mjs)
- [Abläufe in der App](../../test/app-journeys.mjs)
