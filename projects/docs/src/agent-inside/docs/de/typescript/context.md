---
title: "Verlauf und aktuelle Nachrichten"
sourceRevision: 6ff3161c0aef7213bf40bf668d70b68df0be5ca08af5a39d10a8aff7eadd0fea
---

Für die Frage „Warum hast du gestern 12 gesagt und heute 14?“ brauchen Sie beide Beobachtungen mit Datum. Eine neue Abfrage liefert nur den heutigen Wert. Auf der letzten Seite des Chats steht möglicherweise nur etwas über die Lieferung.

| Ansicht | Ausfallverhalten |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history` | Ein Eintrag pro Nachricht, wobei der Anfang und das Ende des langen Texts innerhalb von 512 Unicode-Codepunkten beibehalten werden. Strukturierte Beobachtungen bleiben angehängt. |
| `state.pending` | Verbatim Nachrichten nach dem akzeptierten Checkpoint und vor dem letzten Fenster. |
| `state.recent` | Die letzten sechs wortwörtlichen Nachrichtenstrings, einschließlich Bestätigungs- und Wiederherstellungsdrehungen. |
| `state.checkpoint` | Eine rezensierte Zusammenfassung früherer Runden und die letzte Antwort, die sie abdeckt. |
| Modelleingang | Stellen Sie den verbatim-Schwanz wieder her, wählen Sie die letzten Gesprächsrunden und datierten Beobachtungen aus und packen Sie dann die kombinierte Historie unter 16 KiB. |

Beginnen Sie für ein Gespräch ohne bisherigen Kontext einen neuen Thread.

Die [Verdichtung](../../sdk/typescript/core/src/context/compaction.ts) lässt standardmäßig die neuesten drei Runden außerhalb der Zusammenfassung. Sie beginnt ab sechs älteren Runden oder 4 KiB serialisiertem älterem Text, je nachdem, was zuerst eintritt. Bei clientseitigem Verlauf setzen Sie die Schwellenwerte bei der Stapelplanung in `transcriptFormat` oder `openTranscript`. Korrekturen zählen zur ursprünglichen Frage. Gezählt werden UTF-8-kodierte JSON-Zeichenfolgen und je ein Trennzeichen pro Eintrag. Änderungen lassen das aktuelle Fenster und die Stapelgrenzen je Anfrage unverändert.

Das Routinemodell führt eine Gruppe von bis zu acht Einträgen zum letzten Checkpoint zusammen. Wenn eine einzelne Runde die Batchgröße überschreitet, teilt die Laufzeit sie an Unicode-Codepunktgrenzen auf. Jeder Teil zieht seine eigene Generation und Jev Überprüfung gegen die Quelle. Der Checkpoint rückt erst nach dem Passieren aller Teile vor. Ein fehlendes oder abgelehntes Urteil lässt den vorherigen Kontrollpunkt an Ort und Stelle. Die nächste Anfrage wird an der gleichen Grenze fortgesetzt. Speichern Sie den gesamten Zustand. Der kompakte Index allein kann die Originale nicht rekonstruieren. Ältere Zustände ohne `pending` bleiben lesbar, aber zuvor verworfener Text erfordert das ursprüngliche Transkript.

### Client und Server trennen

Speichert der Server bereits den Gesprächszustand, verwenden Sie `agent.threads({ conversations })`. Verwaltet der Client das verschlüsselte Transkript, importieren Sie `openTranscript` aus `@agent-inside/core/context`. Dieser Einstiegspunkt lädt zur Laufzeit weder AI SDK noch Zod. Siehe [erforderliche Peer-Abhängigkeiten je Einstiegspunkt](api.md#compatibility-before-10).

Übergeben Sie autorisierte Zeilen in chronologischer Reihenfolge. Eine Zeile hat ein `id` und ein `speaker` (`user` oder `assistant`). Antworten können `replyTo` und ein gespeichertes `checkpoint` enthalten. Projizieren Sie nur Felder, die das Modell sehen darf.

Antworten mit `replyTo` gehören per ID zu einer früheren Frage, sonst zur letzten. Verwenden Sie bei verschachtelten Gesprächen explizite IDs. Mehrere Antworten auf dieselbe Frage zählen im aktuellen Fenster zusammen. Jede behält ihre ID für Deduplizierung und Fortsetzung. Verfolgen Sie mit einem [Archiv](#encrypted-history-with-cursor-pagination), ob ältere Seiten noch nötig sind. Übergeben Sie bei unvollständiger Abdeckung `canCompact: false`.

```ts
import { createTranscriptArchive, openTranscript } from '@agent-inside/core/context';

const archive = createTranscriptArchive(nextCursor);
const transcript = openTranscript(rows, {
  canCompact: archive.canCompact(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

Speichern Sie den Prüfpunkt mit der Antwort. Senden Sie für weitere UI-Schritte erneut `transcript.memory`. Fehlt der Prüfpunkt oder wird er abgelehnt, werden unverdichtete Runden wiederhergestellt. Nur ein passender Prüfpunkt führt den Stapel weiter. Für Zod-Validierung an der HTTP-Schnittstelle liefert `memorySchemas({ maxIdLength, maxTextLength })` aus `@agent-inside/core/context/schema` die Prüfpunkt- und Speicherschemata. Sie entfernen clientseitiges `constraints`. Verwenden Sie beim Laden aus eigener Datenbank `storedCheckpoint.safeParse(value)` desselben Moduls, um Originalaussagen zu erhalten. Gleichen Sie `through` vor Nutzung der Zusammenfassung mit einer Antwort im autorisierten Transkript ab. Rekonstruieren Sie bei Fehlern aus den Originalnachrichten. Vollständige Thread-Snapshots prüfen dies bereits. Jeder Stapel benötigt eine ID pro Runde. Die letzte muss `through` entsprechen. Erstellen Sie ältere Stapel ohne IDs mit `openTranscript()` aus dem autorisierten Transkript neu.

Verwenden Sie für begrenzte Anfragen `transcriptFormat` und rufen Sie `openTurn().request()` auf. Behalten Sie das vollständige Transkript für spätere Anfragen in der App.

Generierung und Prüfung erhalten Zusammenfassung und unverdichtete Runden außerhalb des aktiven Fensters als nicht vertrauenswürdigen Hintergrund. Der verwaltete Assistent erlaubt dafür standardmäßig das Dreifache des Dialogbudgets in Bytes. Bei Überlauf markiert die Laufzeit den Kontext als unvollständig und behält die jüngsten vollständigen Runden. Nur eine akzeptierte Zusammenfassung verschiebt die Grenze. Bewahren Sie für genaue Zitate das Original auf. Eine Zusammenfassung kann weder Schreibzugriffe autorisieren noch aktuelle Abfragen ersetzen.

Der Verlauf enthält die jüngsten vollständigen Wortwechsel in Reihenfolge. Standardmäßig holt eine Umformulierung keine ältere Anweisung über eine Lücke hinweg zurück. Exakte Kennungen wie Paketnummern können außerhalb des Fensters liegen. Suchen Sie bekannte Datensätze in der App. Übergeben Sie autorisierte Felder als `ephemeral` und wiederholen Sie keine vorhandenen Runden.

Für ein vorhandenes Client-Transkript bindet `transcriptFormat` aus `@agent-inside/core/context` Rollen- und Ereignispräfixe an die History-Richtlinie. Übergeben Sie autorisierte Zeilen einmal pro Frage an `openTurn`. Für einen Wiederholungsversuch übergeben Sie die gespeicherte Frage als `saved`. Begehen Sie die Gesprächsrunde in Ihrer Benutzeroberfläche erst nach dem Speichern der Frage. Verwenden Sie eine modellsichere Antwort und einen Allowlist-Beweis in `facts`.

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
if (reply.checkpoint) turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

Speichern Sie den akzeptierten Checkpoint mit der Antwort. Nach einer UI-Aktion akzeptiert `turn.event(tag, detail)` ein konfiguriertes Ereignispräfix. Nur Trailing-Events im gleichen Umfang werden über `previous` übertragen. Reset es auf Kontoänderungen. Eine gefilterte Auswahl überspringt den globalen Speicher. [Das öffentliche Transkript Beispiel](../../examples/typescript/screen.mjs) zeigt, wie man Geschäftsdaten und SKUs anhängt.

## Grenzen zwischen Schritten

Verwaltete und strukturierte Assistenten erlauben je Modelleingabe standardmäßig 16 KiB aktuelle Tool-Ergebnisse. Bei reinen Cursorseiten erlaubt der verwaltete Modus drei Seiten à 8 KiB (24 KiB insgesamt). Ändern Sie dies mit `limits.maxToolOutputBytes` (mindestens 128). Die Laufzeit misst UTF-8-JSON-Bytes und bevorzugt aktuelle vollständige Ergebnisse. Tool-Argumente, Nachrichtenrahmen und Auslassungshinweise zählen nicht mit. Generierung und Prüfung sehen für ausgelassene Erfolge `{ completed: true, outputOmitted: true, originalBytes }`. Fehlerdetails werden zu `tool_error_details_omitted`. Liefern Sie bei Bedarf ein Aggregat oder eine Datensatzseite. Lokales Ergebnis und Aufbewahrungsregeln bleiben gleich.

Bei bekannten Modellgrößen können Sie `model.modelInputBytes` auf eine Zuordnung wie `{ 'small-model': 32768, 'large-model': 131072 }` setzen. Jede Generierung prüft die serialisierten Nachrichten des gewählten Modells samt Systemanweisungen. Lassen Sie bei den Bytegrenzen Platz für Tool-Schemata, Anbieterrahmen und Ausgabe. Sie schätzen keine Token. Nicht aufgeführte Modelle erhalten keine Zusatzgrenze. Nur ganze ältere offene Runden dürfen entfallen. Prüfpunkt und aktuelle Anfrage bleiben erhalten. Überschreiten Pflichtnachrichten allein das Limit, stoppt die Anfrage vor der Inferenz.

### Wiederherstellung innerhalb einer Gesprächsrunde

Eine verwaltete oder strukturierte Runde kann eine Generation einmal innerhalb von `maxSteps` und der verbleibenden Token-Zulage wiederholen. Es verwendet das gleiche Modell und spielt niemals einen Tool-Handler ab. Der Wiederversuch zählt zur Nutzung und wird deaktiviert, wenn von Anbietern ausgeführte SDK-Tools angeboten werden. Ein gemeldeter Kontextüberlauf erfordert eine kleinere Eingabeaufforderung, wobei der optionale Backlog entfernt wird. Ein vorübergehender Ausfall verwendet eine kurze Verzögerung. Preislimits erfordern eine explizite Wiederholungsverzögerung. Verzögerungen über eine Sekunde, Authentifizierungsfehler, ungültige Anforderungen und unbekannte Fehler stoppen die Wiederherstellung. Die Stornierung unterbricht das Warten. Die gemeldete Nutzung aus fehlgeschlagenen Versuchen bleibt in `usage.calls`, mit dem normalisierten Grund in `failure`. Eine nicht gemeldete Gebühr bleibt unbekannt.

Verwenden Sie `limits.maxTokens` mit `run` oder `runStreamed`. Ab dem Schwellenwert startet die Laufzeit keine Inferenz oder lokale Aktion mehr. Null deaktiviert die Arbeit. Eine bereits genehmigte Endantwort darf zurückgegeben werden. Prüfen Sie `turn.finishReason === 'budget_exceeded'` bei Agent-Runden. Strukturierte Ergebnisse enthalten `usage.budgetStopped`. Laufende Anfragen können die Schwelle überschreiten. Ihr gemeldeter Verbrauch zählt vollständig. Trennen Sie Anbieterausgabelimits und Kontokontingente.

### Akzeptanz und fehlende Daten

Wenn die Anforderung die konfigurierte Modelleingabegrenze überschreitet, schrumpft die Laufzeit zuerst registrierte Werkzeugergebnisse in der Reihenfolge. Eine Projektion kann skalare Summen bewahren und das Detail als weggelassen markieren. Bei Bedarf lässt die Laufzeit ganze ältere Dialogpaare mit einer Lückenanzeige fallen und reduziert dann die verbleibenden Werkzeugdetails auf Abschlussmeldungen. Es stoppt, wenn der geschützte Eingang immer noch nicht passt.

Bei der zusammenfassenden Überprüfung einer gespeicherten konversation wählt jev auch originale benutzeranweisungen aus, die einschränkungen oder korrekturen ausdrücken. Der Checkpoint hält ausgewählte Aussagen in chronologischer Reihenfolge neben der Zusammenfassung. Das Modell kann keinen Ersatztext liefern. Neuere Korrekturen haben Vorrang. Die Laufzeit hält die letzten acht verschiedenen ausgewählten Anweisungen von jeweils bis zu 1.024 UTF-16 Codeeinheiten bereit. Längere und ältere Aussagen verlassen sich auf die überprüfte Zusammenfassung. Die Auswahl hängt vom Reviewer ab. Bewahren Sie die obligatorischen Regeln in der Anwendungsrichtlinie und die genauen IDs in privaten Referenzen auf. Client-Projektierte Transkripte haben keine vertrauenswürdigen Sprechergrenzen für diese Auswahl und behalten ihre bestehende Zusammenfassung. Transcript-Helfer akzeptieren nur Byte- und Wendeschwellen.

Die Laufzeit vergleicht die UTF-8-Bytes der maskierten Verlaufsnachricht vor und nach Verdichtung. Gemessen wird nur der Verlauf. Prüfen Sie `compaction` im letzten compact-Trace-Eintrag für Größe und Annahme eines geprüften Kandidaten. Die Laufzeit erfasst verworfene Arbeit, versucht jeden Stapel einmal pro Anfrage und behält bei Ablehnung die bisherige Grenze. Ein fehlendes Prüfpunktziel im gespeicherten Gespräch verhindert Wiederherstellung und automatischen Ersatz. Reparieren Sie vor dem nächsten Versuch den Datensatz. Löschen Sie mit Quelldaten auch abhängige Zusammenfassungen.

Setzen Sie `expiresAt` für verschlüsselte Gespräche auf eine vertrauenswürdige absolute Unix-Millisekunden-Frist. Speichern Sie diese Frist unverändert zusammen mit dem verschlüsselten Text. Die Frist bindet den gesamten Datensatz. Fehlende oder abgelaufene Datensätze geben undefiniert zurück. Korruption lehnt die Last ab. Dieser Fixed Conversation Adapter verwaltet keine Aktionsansprüche. Niemals ungelöste Schreibvorgänge ablaufen lassen.

## Gespeicherten Verlauf messen

Führen Sie `npm run eval:history` im Stammverzeichnis des Repositorys aus. Die Offline-Einrichtung startet den Agenten zwischen den Proben neu und überprüft die älteste Bestandsbeobachtung, die Anzahl der Nachrichten und den Kontrollpunkt. Mit einem festen 1000-Byte-Feld pro Lesesignal maß der codierte Snapshot 46.162 Bytes bei 40 Gesprächsrunden und 115.093 Bytes bei 100. Bei 100 Gesprächsrunden erschienen 95 Byte serialisierter Nachrichteninhalte erneut in den letzten und ausstehenden Arrays. Dies misst nur doppelten dialogtext. Wiederholte Tool-Ergebnisse sind separate Beobachtungen. Die Dekodierungszeiten hängen von der Maschine ab.

Verdichtungsgrenzen Modelleingang. Die Speicherung wächst immer noch mit beibehaltenen Beobachtungen. Legen Sie eine Aufbewahrungsrichtlinie für den Laden fest und bewahren Sie ungelöste Schreibvorgänge und Genehmigungen auf.

## Verschlüsselter Verlauf mit cursorbasierter Seitennavigation

Erstellen Sie einen `createTranscriptArchive<Row>(nextCursor)` aus `@agent-inside/core/context` pro autorisiertem Kopf. Ersetzen Sie es durch eine Änderung des Geltungsbereichs oder einen disjunkten Kopf. Übergeben Sie `true` als zweites Argument, wenn der Kopf eine Lücke hat. Rufen Sie vor einer Gesprächsrunde `await archive.extend(load)` an. Zurück zu einer Seite pro Laden als `{ items, nextCursor }`, neueste zuerst, mit `undefined` an jeder unlesbaren Position. Das Archiv lädt bis zu zwei Seiten, stoppt bei Lücken oder wiederholten Cursoren und behält den Cursor bei einer fehlgeschlagenen Anforderung. Geben Sie den zusammenhängenden chronologischen Kopf an `archive.history(head)` weiter und verwenden Sie dann `archive.canCompact(rows)` für dieses Ergebnis. Halten Sie das Archiv getrennt von Scroll-Pagination.

## Anwendungsverträge

Verwenden Sie für einen datenbankgestützten Chat `messageHistory` aus dem Stamm und validieren Sie vertrauenswürdige Datensätze mit `storedCheckpoint` aus `/context/schema`. Überprüfen Sie, ob der Cursor zur autorisierten Konversation gehört, bevor Sie eine Zusammenfassung erneut verwenden.

`archive.retryable()` ist nach einem fehlgeschlagenen Seitenladen wahr, während der gleiche Cursor erneut getestet werden kann. Eine bekannte permanente Lücke erfordert ein neues autorisiertes Historienfenster.

Lesen Sie `archive.status()` nach dem Laden von Seiten. Ein komplettes Archiv mit Nullzeilen stellt eine leere Geschichte dar. Ein ausstehendes Archiv hat noch ältere Seiten. Ein unvollständiges Archiv hat eine unlesbare Zeile, einen Cursorzyklus oder eine ausgefallene Ladung. Behalten Sie das lesbare Suffix und sagen Sie dem Modell, wenn ein Vergleich keine Beweise enthält. Ein späterer `extend` wiederholt den fehlgeschlagenen Cursor. Hören Sie immer auf verlorene Autorisierung. Verwenden Sie `canCompact(rows)`, um separat nach einer verwendbaren Checkpoint-Grenze zu suchen.

### Korrekturen und frühere Beobachtungen

Der AI SDK-Chat-Pfad gibt ein zusammenhängendes Suffix als Dialog wieder. Frühere nicht zusammengefasste Austausche passen in einen separaten begrenzten Rückstand, der neueste zuerst und werden chronologisch angezeigt. Ein überprüfter Checkpoint stellt einen älteren Dialog dar. Datierte Beobachtungen können die umliegende Prosa überleben. Eine Lücke oder eine ungenaue Zusammenfassung kann eine Korrektur verbergen. Bitten Sie um Klärung oder überprüfen Sie einen aktuellen Datensatz, bevor Sie sich auf einen vergangenen Wert verlassen. Siehe [Offline-Historie Beispiel](../../examples/typescript/history.mjs).

[Entwicklerleitfaden](../README.md)
