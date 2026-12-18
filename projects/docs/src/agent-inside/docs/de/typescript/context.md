---
title: "Verlauf und aktuelle Nachrichten"
sourceRevision: 0dbd96761a6d606b382b7a4b9c6ea720131f248e67bc5c8e81577a9e05aef699
---

Für die Frage „Warum hast du gestern 12 gesagt und heute 14?“ brauchen Sie beide Beobachtungen mit Datum. Eine neue Abfrage liefert nur den heutigen Wert. Auf der letzten Seite des Chats steht möglicherweise nur etwas über die Lieferung.

| Ansicht | Ausfallverhalten |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `state.history` | Ein Eintrag pro Nachricht, wobei der Anfang und das Ende des langen Texts innerhalb von 512 Unicode-Codepunkten beibehalten werden. Strukturierte Beobachtungen bleiben angehängt. |
| `state.pending` | Verbatim Nachrichten nach dem akzeptierten Checkpoint und vor dem letzten Fenster. |
| `state.recent` | Die letzten sechs wortwörtlichen Nachrichtenstrings, einschließlich Bestätigungs- und Wiederherstellungsdrehungen. |
| `state.checkpoint` | Eine rezensierte Zusammenfassung früherer Runden und die letzte Antwort, die sie abdeckt. |
| Modelleingang | Stellen Sie den verbatim-Schwanz wieder her, wählen Sie die letzten Gesprächsrunden und datierten Beobachtungen aus und packen Sie dann die kombinierte Historie unter 16 KiB. |

Stellen Sie `recentCount` ein, um auszuwählen, wie viele Nachrichten in `state.recent` gespeichert werden sollen. Es beeinflusst auch, welche jüngsten Gesprächsrunden das Modell wörtlich sieht. Mit `recentCount: 0` ist das Array leer, aber das Modell kann immer noch ausstehende Nachrichten, Zusammenfassungen und relevante vergangene Beobachtungen empfangen. Starten Sie einen neuen Thread, wenn Sie eine Konversation ohne vorherigen Kontext benötigen.

[Kompaktierung](../../sdk/typescript/core/src/context/compaction.ts) hält die neuesten drei Runden standardmäßig außerhalb der Zusammenfassung. Die Verdichtung beginnt bei sechs älteren Gesprächsrunden oder 4 KiB serialisiertem älterem Text, je nachdem, was zuerst kommt. Um einen der beiden Schwellenwerte zu ändern, setzen Sie `compaction` auf `createAgent` oder `replies.compaction` für gespeicherte Gespräche und Threads.

```ts
const agent = createAgent({
  model,
  tools,
  compaction: { turns: 12, bytes: 8192 },
});
```

Beide Felder sind optionale positive ganze Zahlen. Ausgelassene Felder behalten ihre Standardwerte bei. Legen Sie für die Geschichte des Kunden die gleiche Option auf `transcriptFormat` oder `openTranscript` fest, wo der Batch geplant ist. Korrekturen zählen mit ihrer ursprünglichen Frage. Die Bytezahl umfasst UTF-8 JSON String-Codierung und einen Trennzeichen pro Eintrag. Das Ändern dieser Schwellenwerte lässt das aktuelle Fenster und die Batch-Limits pro Anforderung intakt.

Das Routinemodell führt eine Gruppe von bis zu acht Einträgen zum letzten Checkpoint zusammen. Wenn eine einzelne Runde die Batchgröße überschreitet, teilt die Laufzeit sie an Unicode-Codepunktgrenzen auf. Jeder Teil zieht seine eigene Generation und Jev Überprüfung gegen die Quelle. Der Checkpoint rückt erst nach dem Passieren aller Teile vor. Ein fehlendes oder abgelehntes Urteil lässt den vorherigen Kontrollpunkt an Ort und Stelle. Die nächste Anfrage wird an der gleichen Grenze fortgesetzt. Speichern Sie den gesamten Zustand. Der kompakte Index allein kann die Originale nicht rekonstruieren. Ältere Zustände ohne `pending` bleiben lesbar, aber zuvor verworfener Text erfordert das ursprüngliche Transkript.

### Client und Server trennen

Für einen Server, der bereits den Konversationszustand fortsetzt, konfigurieren Sie `storage.conversations` auf dem Agenten. Wenn der Client das verschlüsselte Transkript besitzt, importieren Sie `openTranscript` aus `@agent-inside/core/context`. Dieser Eintrag lädt weder AI SDK noch Zod zur Laufzeit. Siehe [vorgeschriebene Peers nach Einspeisepunkt](api.md#compatibility-before-10).

Übergeben Sie autorisierte Zeilen in chronologischer Reihenfolge. Eine Zeile hat ein `id` und ein `speaker` (`user` oder `assistant`). Antworten können `replyTo` und ein gespeichertes `checkpoint` enthalten. Projizieren Sie nur Felder, die das Modell sehen darf.

Antworten mit `replyTo` entsprechen einer früheren Frage nach ID. Ohne sie gehört die Antwort zur letzten Frage. Verwenden Sie explizite ids für interleaved-gespräche. Mehrere Antworten auf eine Frage zählen für das aktuelle Fenster zusammen. Jeder behält seine eigene ID für Deduplizierung und Wiederaufnahme. `dialogueRows(rows)`-Gruppen antworten mit Fragen zur Wiederholung. Die Kompaktierung folgt der Antwortreihenfolge, so dass verspätete Korrekturen nach einem gespeicherten Kontrollpunkt verbleiben. Ein Client mit fortlaufender Sequenz kann `hasCheckpointBoundary(rows)` verwenden, um zu überprüfen, ob die referenzierte Gesprächsrunde und die Antwort, die den Checkpoint trägt, beide vorhanden sind. Wenn eine spätere Antwort auf eine fehlende Frage verweist, laden Sie ältere Seiten weiter. Während Seiten bleiben und diese Überprüfung falsch ist, übergeben Sie `canCompact: false`. Auch nach dem Laden jeder Seite, ein expliziter Hinweis auf eine fehlende Frage, nachdem der Checkpoint die Verdichtung angehalten hat. Stellen Sie die fehlende Frage wieder her oder lösen Sie die defekte Referenz im Quellarchiv, bevor Sie fortfahren.

```ts
import { hasCheckpointBoundary, openTranscript } from '@agent-inside/core/context';

const transcript = openTranscript(rows, {
  canCompact: allEarlierPagesLoaded || hasCheckpointBoundary(rows),
  project: (question, reply) => JSON.stringify([question.safeText, reply.safeText]),
});
const result = await sendQuestion({ question, memory: transcript.memory });
const checkpoint = transcript.advance(result.checkpoint);
```

Speichern Sie den zurückgegebenen Checkpoint mit der Antwort. Für einen Follow-up-UI-Schritt senden Sie `transcript.memory` erneut. Ein abgelehnter oder fehlender Checkpoint stellt die unkomprimierten Gesprächsrunden wieder her. Nur ein passender Checkpoint schiebt den Batch vor. Für die Zod-Validierung an einer HTTP-Grenze gibt `memorySchemas({ maxIdLength, maxTextLength })` von `@agent-inside/core/context/schema` die Checkpoint- und Speicherschemata zurück. Diese Strip-Client-versorgt `constraints`. Wenn Sie einen Checkpoint aus Ihrer eigenen Datenbank laden, verwenden Sie `storedCheckpoint.safeParse(value)` aus demselben Modul, um die ursprünglichen Anweisungen zu erhalten. Passen Sie `through` mit einer Antwort im autorisierten Transkript ab, bevor Sie die Zusammenfassung verwenden. Wenn die Validierung fehlschlägt, erstellen Sie die Originalnachrichten neu. Full thread snapshots führen diese validierung bereits durch. Wenn Batch-IDs zur Verfügung gestellt werden, müssen sie der Anzahl der Gesprächsrunden entsprechen und bei `through` enden.

Verwenden Sie `packWithMemory` aus `@agent-inside/core/context`, um eine JSON-Anfrage vorzubereiten.

```ts
const request = packWithMemory(
  { messages, controls },
  {
    maxBytes: 65536,
    memory,
    visible: visibleReplyIds,
    trimTail: 'controls',
  },
);
```

Die Laufzeit reserviert Speicherplatz für den Checkpoint, schneidet nur das ausgewählte Array vom Ende ab und passt die ausstehende Historie in die verbleibenden UTF-8-Bytes. Geben Sie die IDs an, die bereits im gespeicherten Dialog vorhanden sind, um Duplikate zu vermeiden. Eine zu große Gruppe kehrt in die ausstehende Warteschlange zurück. Die fehlende Geschichte ist gekennzeichnet. Erforderliche Felder, die nicht passen, erhöhen einen `RangeError`. Bewahren Sie das Original-Transkript für spätere Anfragen auf. Für benutzerdefinierte Layouts bleiben `memoryReserveBytes` und `fitMemory` verfügbar.

Generierung und Überprüfung erhalten die Zusammenfassung und alle nicht komprimierten Gesprächsrunden, die außerhalb des aktiven Fensters als nicht vertrauenswürdiger Hintergrund fielen. Der standardmäßig verwaltete Assistent ermöglicht das dreimalige Dialogbyte-Budget für diese zusätzlichen Gesprächsrunden. Die Restaurant-App nutzt den verbleibenden Speicherplatz in ihrer 64 KiB-Anfrage nach dem Packen der Bildschirmsteuerung, dem aktuellen Dialog und dem Checkpoint-Update. Wenn der Backlog diesen Speicherplatz überschreitet, markiert die Laufzeit den unvollständigen Kontext und behält die letzten vollständigen Gesprächsrunden bei. Nur eine akzeptierte Zusammenfassung erweitert die Grenze. Bewahren Sie das Originalprotokoll für genaue Zitate auf. Eine Zusammenfassung kann ein Schreiben nicht autorisieren oder ein neues Lesen ersetzen.

Geschichte verwendet die neuesten vollständigen Austausch in der Reihenfolge. Standardmäßig kann das Ändern des Wortlauts einer Frage eine ältere Anweisung nicht über eine Lücke ziehen. Eine genaue Kennung wie eine Paketnummer kann außerhalb dieses Fensters liegen. Für einen bekannten Bedarf geben Sie eine AI SDK `recall`-Richtlinie mit `activeBudget` und `searchable` an oder legen Sie `searchable` oder `subjects` auf `transcriptFormat` fest. [Keyword Matching](../../sdk/typescript/core/src/context/recall.ts) kann eine nicht verwandte Gesprächsrunde mit ähnlicher Phrasierung auswählen. Projekt nur autorisierten Text. [Endverpackung](../../sdk/typescript/core/src/context/history.ts) hält diese Archivgruppe zusammen oder lässt sie zusammen fallen. Das Bytelimit gilt für den History-Envelope, mit Ausnahme von Systemanweisungen, Schemas, In-turn-Feedback und Ausgabe.

Für eine feste Konversation auf `@agent-inside/core/structured` binden Sie `encryptedConversation({ scope, key, load, save })` als Konversationsspeicher. Verwenden Sie einen AES-GCM CryptoKey und einen eindeutigen autorisierten Konversationsumfang. Laden Sie Ciphertextbytes (oder undefinierte) und speichern Sie Bytes. Der Host verwaltet Schlüssel und Zugriff. Strukturierte Reads behalten Beobachtungen getrennt von aktuellen Nachrichten, neueste zuerst innerhalb des Evidenzbudgets. Geben Sie nur Fakten zurück, die für Speicher- und zukünftige Modellaufrufe geeignet sind.

Für ein vorhandenes Client-Transkript bindet `transcriptFormat` aus `@agent-inside/core/context` Rollen- und Ereignispräfixe an die History-Richtlinie. Übergeben Sie autorisierte Zeilen einmal pro Frage an `openTurn`. Für einen Wiederholungsversuch übergeben Sie die gespeicherte Frage als `saved`. Begehen Sie die Gesprächsrunde in Ihrer Benutzeroberfläche erst nach dem Speichern der Frage. Verwenden Sie eine modellsichere Antwort und einen Allowlist-Beweis in `facts`.

```ts
const turn = history.openTurn(rows, question, { date: businessDate, previous, scope });
const body = turn.request({ controls }, { maxBytes: 65536, trimTail: 'controls' });
const reply = await send(body);
const checkpoint = turn.advance(reply.checkpoint);
turn.reply(reply.message, { sku: reply.sku });
```

Speichern Sie den akzeptierten Checkpoint mit der Antwort. Nach einer UI-Aktion akzeptiert `turn.event(tag, detail)` ein konfiguriertes Ereignispräfix. Nur Trailing-Events im gleichen Umfang werden über `previous` übertragen. Reset es auf Kontoänderungen. Eine gefilterte Auswahl überspringt den globalen Speicher. [Das öffentliche Transkript Beispiel](../../examples/typescript/screen.mjs) zeigt, wie man Geschäftsdaten und SKUs anhängt.

## Grenzen zwischen Schritten

Verwaltete und strukturierte Assistenten sind standardmäßig auf 16 KiB für Live-Tool-Ergebnisse pro Modelleingabe. Wenn alle Ausgaben Cursorseiten sind, erlaubt der verwaltete Standard drei 8 KiB-Seiten (insgesamt 24 KiB). Stellen Sie `maxToolOutputBytes` ein, um es zu ändern (mindestens 128). Die Laufzeit misst UTF-8 JSON Bytes und bevorzugt aktuelle Gesamtergebnisse. Tool-Argumente, Message Framing und Auslassungen liegen außerhalb dieses Budgets. Generation und Überprüfung siehe `{ completed: true, outputOmitted: true, originalBytes }` für einen ausgelassenen Erfolg. Fehlerdetails werden zu `tool_error_details_omitted`. Ein strukturierter `fromEvidence`-Entwurf erfordert alle seine Fakten. Bei Überschreitung des Limits überspringt die Laufzeitumgebung den Entwurf und verwendet die angegebene Ersatzantwort, sofern vorhanden. Geben Sie ein Aggregat oder eine Seite mit Datensätzen zurück, wenn die Antwort diese Fakten benötigt. Die lokalen Ergebnis- und Aufbewahrungsrichtlinien sind unverändert.

Für bekannte Modellgrößen können Sie `modelInputBytes` optional auf eine Karte wie `{ 'small-model': 32768, 'large-model': 131072 }` einstellen. Jede Generation überprüft die serialisierten Nachrichten des ausgewählten Modells, einschließlich Systemanweisungen. Lassen Sie Raum für Tool-Schemata, Provider Framing und Ausgabe bei der Auswahl dieser Byte-Deckes. Sie schätzen keine Tokens. Nicht gelistete Modelle haben keine zusätzliche Obergrenze. Nur ganze ältere ausstehende Runden können fallen gelassen werden. Der Checkpoint und die aktuelle Anfrage bleiben intakt. Wenn benötigte Nachrichten allein die Obergrenze überschreiten, stoppt die Anforderung vor der Inferenz.

### Wiederherstellung innerhalb einer Gesprächsrunde

Eine verwaltete oder strukturierte Runde kann eine Generation einmal innerhalb von `maxSteps` und der verbleibenden Token-Zulage wiederholen. Es verwendet das gleiche Modell und spielt niemals einen Tool-Handler ab. Der Wiederversuch zählt zur Nutzung und wird deaktiviert, wenn von Anbietern ausgeführte SDK-Tools angeboten werden. Ein gemeldeter Kontextüberlauf erfordert eine kleinere Eingabeaufforderung, wobei der optionale Backlog entfernt wird. Ein vorübergehender Ausfall verwendet eine kurze Verzögerung. Preislimits erfordern eine explizite Wiederholungsverzögerung. Verzögerungen über eine Sekunde, Authentifizierungsfehler, ungültige Anforderungen und unbekannte Fehler stoppen die Wiederherstellung. Die Stornierung unterbricht das Warten. Die gemeldete Nutzung aus fehlgeschlagenen Versuchen bleibt in `usage.calls`, mit dem normalisierten Grund in `failure`. Eine nicht gemeldete Gebühr bleibt unbekannt.

Verwenden Sie `limits.maxTokens` mit `createAgent` oder `run`. Verwenden Sie `replies.maxTurnTokens` für einen benutzerdefinierten Antwortplan. Bei oder über dem Schwellenwert stoppt die Laufzeit den Start weiterer Inferenz- oder lokaler Aktionen. Zero Disables funktionieren. Eine endgültige Antwort, die bereits genehmigt wurde, kann zurückkehren. Überprüfen Sie `turn.finishReason === 'budget_exceeded'` auf Agent Turns. Strukturierte Ergebnisse zeigen `usage.budgetStopped`. Eine In-Flight-Anfrage kann den Schwellenwert überschreiten und die vollständige gemeldete Nutzung zählt weiterhin. Halten Sie die Output-Limits des Anbieters und die Kontokontingente getrennt.

### Akzeptanz und fehlende Daten

Wenn die Anforderung die konfigurierte Modelleingabegrenze überschreitet, schrumpft die Laufzeit zuerst registrierte Werkzeugergebnisse in der Reihenfolge. Eine Projektion kann skalare Summen bewahren und das Detail als weggelassen markieren. Bei Bedarf lässt die Laufzeit ganze ältere Dialogpaare mit einer Lückenanzeige fallen und reduziert dann die verbleibenden Werkzeugdetails auf Abschlussmeldungen. Es stoppt, wenn der geschützte Eingang immer noch nicht passt.

Bei der zusammenfassenden Überprüfung einer gespeicherten konversation wählt jev auch originale benutzeranweisungen aus, die einschränkungen oder korrekturen ausdrücken. Der Checkpoint hält ausgewählte Aussagen in chronologischer Reihenfolge neben der Zusammenfassung. Das Modell kann keinen Ersatztext liefern. Neuere Korrekturen haben Vorrang. Die Laufzeit hält die letzten acht verschiedenen ausgewählten Anweisungen von jeweils bis zu 1.024 UTF-16 Codeeinheiten bereit. Längere und ältere Aussagen verlassen sich auf die überprüfte Zusammenfassung. Die Auswahl hängt vom Reviewer ab. Bewahren Sie die obligatorischen Regeln in der Anwendungsrichtlinie und die genauen IDs in privaten Referenzen auf. Client-Projektierte Transkripte haben keine vertrauenswürdigen Sprechergrenzen für diese Auswahl und behalten ihre bestehende Zusammenfassung. Transcript-Helfer akzeptieren nur Byte- und Wendeschwellen.

Die Laufzeit vergleicht die UTF-8-Bytes der entwichenen Historiennachricht vor und nach der Verdichtung. Setzen Sie mit einem lokalen Tokenizer `compaction.countTokens(message, model)` auf einen gespeicherten Konversationsagenten. Der Callback erhält private Geschichte. Halten Sie es lokal und synchron. Eine gültige positive Ganzzahlzahl muss ebenfalls abnehmen. Ein nicht verfügbarer Zähler fällt auf die Byte-Prüfung zurück. Dies misst nur den historischen Teil. Überprüfen Sie `compaction` auf dem endgültigen Compact-Trace-Eintrag für die Größe und Akzeptanz eines überprüften Kandidaten. Die Laufzeitmesser verworfen Arbeit, versucht jede Gruppe einmal pro Anfrage und hält die alte Grenze auf Ablehnung. Ein fehlendes Checkpoint-Ziel in einer gespeicherten Konversation blockiert die Wiederherstellung und verhindert den automatischen Austausch. Reparieren Sie die Aufzeichnung, bevor Sie erneut versuchen. Beseitigen Sie abhängige Zusammenfassungen beim Löschen von Quelldatensätzen.

Setzen Sie `expiresAt` für verschlüsselte Gespräche auf eine vertrauenswürdige absolute Unix-Millisekunden-Frist. Speichern Sie diese Frist unverändert zusammen mit dem verschlüsselten Text. Die Frist bindet den gesamten Datensatz. Fehlende oder abgelaufene Datensätze geben undefiniert zurück. Korruption lehnt die Last ab. Dieser Fixed Conversation Adapter verwaltet keine Aktionsansprüche. Niemals ungelöste Schreibvorgänge ablaufen lassen.

## Gespeicherten Verlauf messen

Führen Sie `npm run eval:history` im Stammverzeichnis des Repositorys aus. Die Offline-Einrichtung startet den Agenten zwischen den Proben neu und überprüft die älteste Bestandsbeobachtung, die Anzahl der Nachrichten und den Kontrollpunkt. Mit einem festen 1000-Byte-Feld pro Lesesignal maß der codierte Snapshot 46.162 Bytes bei 40 Gesprächsrunden und 115.093 Bytes bei 100. Bei 100 Gesprächsrunden erschienen 95 Byte serialisierter Nachrichteninhalte erneut in den letzten und ausstehenden Arrays. Dies misst nur doppelten dialogtext. Wiederholte Tool-Ergebnisse sind separate Beobachtungen. Die Dekodierungszeiten hängen von der Maschine ab.

Verdichtungsgrenzen Modelleingang. Die Speicherung wächst immer noch mit beibehaltenen Beobachtungen. Legen Sie eine Aufbewahrungsrichtlinie für den Laden fest und bewahren Sie ungelöste Schreibvorgänge und Genehmigungen auf.

## Verschlüsselter Verlauf mit cursorbasierter Seitennavigation

Erstellen Sie einen `createTranscriptArchive<Row>(nextCursor)` aus `@agent-inside/core/context` pro autorisiertem Kopf. Ersetzen Sie es durch eine Änderung des Geltungsbereichs oder einen disjunkten Kopf. Übergeben Sie `true` als zweites Argument, wenn der Kopf eine Lücke hat. Rufen Sie vor einer Gesprächsrunde `await archive.extend(load)` an. Zurück zu einer Seite pro Laden als `{ items, nextCursor }`, neueste zuerst, mit `undefined` an jeder unlesbaren Position. Das Archiv lädt bis zu zwei Seiten, stoppt bei Lücken oder wiederholten Cursoren und behält den Cursor bei einer fehlgeschlagenen Anforderung. Geben Sie den zusammenhängenden chronologischen Kopf an `archive.history(head)` weiter und verwenden Sie dann `archive.canCompact(rows)` für dieses Ergebnis. Halten Sie das Archiv getrennt von Scroll-Pagination.

### Rückfragen zu einer nummerierten Liste

Für eingegebene Anforderungen, setzen Sie `request.transcript` auf `format` auf `createAgent`. Core liest die validierte Eingabe einmal, lehnt eine leere oder fehlende endgültige Benutzernachricht vor `prepare(input, question)` ab und liefert die Nachricht und den Verlauf automatisch. Geben Sie autorisierten Werkzeugkontext aus `prepare` zurück und lassen Sie `message` und `history` weg. UI-Events bleiben in `question.events` und ändern keine Antwortindizes. Standardmäßig bleiben Beobachtungsfelder außerhalb des Modelldialogs. Um verifizierte Antwortnachweise einzuschließen, konfigurieren Sie `evidence(row)` auf `transcriptFormat`. Geben Sie `{ data: { items }, subjects: items.map(item => item.name) }` oder `undefined` zurück. Die `question.mentionedSubjects`-Liste enthält eindeutige Themen, die in der letzten Nachricht oder dem vorhergehenden Konversationseintrag erwähnt wurden. Diese Übereinstimmungen sind nur Routing-Hinweise. Überprüfen Sie den Zugriff und den Live-Status erneut, bevor Sie auf eine Referenz reagieren.

Sowohl `inspect(request)` als auch `read(request)` zeigen `userTexts`, eine schreibgeschützte Anordnung von Benutzernachrichten in drahtgebundener Reihenfolge, einschließlich wiederholter Fragen. Es bewahrt den Originaltext nach dem Entfernen des Benutzer-Tags. Unmarkierte Nachrichten zählen auch als Benutzertext. Antworten, UI-Ereignisse und Beobachtungsmetadaten bleiben aus diesem Array heraus. Verwenden Sie es, um den Wortlaut anzupassen, niemals um eine Autorisierung zu erstellen.

Eine gepackte Anfrage kann jedem Nachrichtenindex höchstens eine Beobachtung anhängen. Kombinieren Sie alle Felder für diesen Index zu einem Objekt. Duplizierte `turn`-Werte werden vor der Projektion abgelehnt, auch bei UI-Ereignissen. Der eingebaute Transkriptleser gibt HTTP 400 über den Request Agent für diesen Fall zurück.

Verwenden Sie `history.replyAt(turn)` für das Ergebnis von `transcriptFormat(...).inspect(request)`. Eine abwesende Wendenummer wählt die vorherige Antwort über UI-Ereignisse aus. Eine fehlende explizite Referenz gibt `undefined` zurück. Bitten Sie um Klarstellung in diesem Fall.

Lösen Sie die Auswahl eines Benutzers mit der ursprünglichen Liste, bevor Sie Live-Daten lesen.

```ts
import { resolveChoices } from '@agent-inside/core/context';

const offers = [{ id: 'sizes', options: ['small', 'large'] }];
const selection = resolveChoices(
  offers,
  [{ key: 'sizes', numbers: [2] }],
  group => ({ key: group.id, items: group.options }),
);
```

Das Ergebnis enthält `resolved`-Gruppen mit den ausgewählten Elementen und `pending`-Gruppen in der angezeigten Reihenfolge. Ungültige Positionen und mehrdeutige Gruppen lehnen die gesamte Auswahl ab. Verwenden Sie autorisierte Angebote und überprüfen Sie die Berechtigungen erneut, bevor Sie handeln.

Verwenden Sie `readSelection(fields, choiceSelections(groupFields, limits))` aus `@agent-inside/core/context/schema`, wenn ein Lookup Follow-ups unterstützt. Eine Nullauswahl bezieht sich auf die vorhergehende Antwort. Ein einsames `readTurn` wiederholt einen bestimmten Lookup. Ein vollständiger Satz von Feldern aktualisiert es oder startet ein neues Lookup, wenn `readTurn` null ist. Nummerierte Auswahlmöglichkeiten erfordern die ursprüngliche Gesprächsrunde. Verwenden Sie erforderliche Felder, um eine neue Auswahl von einer Wiederholung zu unterscheiden.

Für genaue Namen erzeugt `matchChoices(keys, labels, key => lists.get(key))` aus `@agent-inside/core/context` Positionen für `resolveChoices`. Ein fehlendes oder mehrdeutiges Label in einer Gruppe gibt undefiniert zurück. Überprüfen Sie den ursprünglichen Umfang, bevor Sie eine Liste anbieten, und bitten Sie um Klärung, wenn ein expliziter Verweis nicht gelöst werden kann.

## Anwendungsverträge

Verwenden Sie für einen datenbankgestützten Chat `messageHistory` aus dem Stamm und validieren Sie vertrauenswürdige Datensätze mit `storedCheckpoint` aus `/context/schema`. Überprüfen Sie, ob der Cursor zur autorisierten Konversation gehört, bevor Sie eine Zusammenfassung erneut verwenden.

Für die Geschichte des Kunden sind die öffentlichen Exporte von `/context` `transcriptFormat`, `createTranscriptArchive`, `openTranscript`, `createReplySession`, `textPage` und die Typen `Checkpoint`, `Transcript`, `TranscriptMessage` und `ReplyClaim`. Die Packungs- und Verdichtungsalgorithmen bleiben experimentell.

`archive.retryable()` ist nach einem fehlgeschlagenen Seitenladen wahr, während der gleiche Cursor erneut getestet werden kann. Eine bekannte permanente Lücke erfordert ein neues autorisiertes Historienfenster.

Lesen Sie `archive.status()` nach dem Laden von Seiten. Ein komplettes Archiv mit Nullzeilen stellt eine leere Geschichte dar. Ein ausstehendes Archiv hat noch ältere Seiten. Ein unvollständiges Archiv hat eine unlesbare Zeile, einen Cursorzyklus oder eine ausgefallene Ladung. Behalten Sie das lesbare Suffix und sagen Sie dem Modell, wenn ein Vergleich keine Beweise enthält. Ein späterer `extend` wiederholt den fehlgeschlagenen Cursor. Hören Sie immer auf verlorene Autorisierung. Verwenden Sie `canCompact(rows)`, um separat nach einer verwendbaren Checkpoint-Grenze zu suchen.

### Korrekturen und frühere Beobachtungen

Der AI SDK-Chat-Pfad gibt ein zusammenhängendes Suffix als Dialog wieder. Frühere nicht zusammengefasste Austausche passen in einen separaten begrenzten Rückstand, der neueste zuerst und werden chronologisch angezeigt. Ein überprüfter Checkpoint stellt einen älteren Dialog dar. Datierte Beobachtungen können die umliegende Prosa überleben. Eine Lücke oder eine ungenaue Zusammenfassung kann eine Korrektur verbergen. Bitten Sie um Klärung oder überprüfen Sie einen aktuellen Datensatz, bevor Sie sich auf einen vergangenen Wert verlassen. Siehe [Offline-Historie Beispiel](../../examples/typescript/history.mjs).

[Entwicklerleitfaden](../README.md)
