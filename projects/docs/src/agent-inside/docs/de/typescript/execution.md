---
title: "Eine Aufgabe an der Tool-Grenze wiederaufnehmen"
sourceRevision: 61a60cbc3713d7ba44a1ca55c00f65127cfa296c6ebfe442795310a26f3f78b1
---

Die Verbindung bricht ab, nachdem der Dienst eine Reservierung angenommen hat. Prüfen Sie vor einem erneuten Versuch, ob die Änderung gespeichert wurde. Ein Checkpoint hält fest, wo die Ausführung fortgesetzt werden kann. Ihr Dienst muss wiederholte Schreibversuche weiterhin erkennen.

Verwenden Sie einen normalen `agent.run()` für kurze Anfragen. Aktivieren Sie für mehrstufiges Arbeiten Checkpoints in einem vertrauenswürdigen Thread mit einem dauerhaften, sperrenden Konversationsspeicher.

```ts
import { createAgent } from '@agent-inside/core';

const agent = createAgent({ model, tools })
  .threads({ conversations }, { version: 'inventory-v1', checkpoints: true });
const thread = agent.startThread({ scope });
const execution = thread.runStreamed('Analyze red wine inventory', { context });
for await (const event of execution.events) {
  if (event.type === 'run.started') await remember(thread.id, event.runId);
}
const turn = await execution.result;
```

Behalten Sie die IDs auf dem Server. Ermitteln Sie zur Wiederherstellung des letzten gespeicherten Prüfpunkts in einem anderen Worker den aktuellen Bereich und verwenden Sie die ursprüngliche Durchlauf-ID.

```ts
const thread = agent.resumeThread(threadId, { scope });
const turn = await thread.recover(runId, { context });
```

Speichern Sie bei relativen Datumsangaben ursprüngliches Geschäftsdatum und Wochengrenze mit der Durchlauf-ID. Übergeben Sie beides beim Aufruf von `recover` erneut in `instructions`. Ein neues Tagesdatum kann „morgen“ verändern. Fehlt der ursprüngliche Bezug, verwerfen Sie den reinen Leseprüfpunkt und fragen Sie vor einem neuen Durchlauf nach einem konkreten Datum.

Jeder serverseitige Run beinhaltet `turn.threadId` und `turn.runId`, einschließlich fehlgeschlagener und abgesagter Runs. Ein expliziter einmaliger Lauf hat eine Null-Thread-ID. Behalten Sie das Startereignis bei, wenn der Prozess beendet werden kann, bevor Sie eine Runde zurückgeben. Eine Wiederherstellung hält die ursprüngliche Ausführungs-ID auf dem Turn. Ereignisse und Trace-Einträge identifizieren jedes neue Inferenzsegment separat. Die öffentliche HTTP-Antwort schließt die Ausführungs-ID aus.

Abbruch stoppt die Arbeit und erhält gespeicherte Nachweise. Übergeben Sie nach Abbruch oder Verbindungsverlust denselben vertrauenswürdigen Kontext an `await thread.discard(turn.runId, { context })`, um einen Leseprüfpunkt zu verwerfen. Verwenden Sie das ursprüngliche Budgetkonto und aktuellen Kontext. Nur das Entfernen des passenden Prüfpunkts liefert true. Verlauf und abgerechnete Kosten bleiben erhalten. Veraltete ID, anderer Eigentümer, Freigabe oder Schreibbeleg verhindern das Entfernen. Speicherfehler führen zur Ablehnung.

Die Wiederherstellung von einem Lesevorgang startet ein neues, separat dosiertes Inferenzsegment. Führen Sie das gleiche Budgetkonto, frische Salden und angemessene Limits für jedes Segment. Die gespeicherte Tokenzahl deckt die Nutzung über die letzte gespeicherte Toolgrenze ab. Verwenden Sie Shared Budget Storage für die Abwicklung. Ein Worker-Crash kann einen Wartehalt verlassen, bis seine TTL abläuft.

- Nur tragbare Lese- und Aktionen unterstützen Checkpoints. Verwenden Sie Text Turns.
- Jedes erfolgreiche Lesen zeichnet JSON Argumente und Ergebnisse auf. Behandeln Sie diese Aufzeichnungen vertraulich. Die Wiederherstellung verwendet das letzte gespeicherte Ergebnis pro gelesenem und validiertem Argumentsatz. Die Nested Object Key Order wird ignoriert. Array Reihenfolge zählt. Ein Snapshot spiegelt den vorherigen Lauf wider und ist möglicherweise veraltet. Überprüfen Sie den aktuellen Zustand in der Business-API vor dem Schreiben erneut.
- Ein sofortiges Schreiben zeichnet einen Anspruch vor dem Aufruf auf. Erzwingen Sie den bereitgestellten idempotency-Schlüssel in Ihrer API. Die Wiederherstellung eines abgeschlossenen Schreibens gibt `Action completed.` ohne Inferenz zurück. Ein unsicherer Anspruch blockiert die Wiederherstellung und neue Nachrichten, bis der Host sie unter dem Schloss abgleicht. Mit `approvedAction` geben Sie einen eindeutigen, nicht geheimen Business Key aus dem Genehmigungs-Callback zurück. Das Journal speichert es zur Versöhnung. Beheben Sie ausstehende Ansprüche aus älteren Versionen manuell, wenn der Journalschlüssel vom Businessschlüssel abweicht.
- Der erste Checkpoint wird an eine Werkzeuggrenze geschrieben. Die Wiederherstellung kann das beliebige JavaScript nicht neu starten, einen Modellstrom wiedergeben oder vor diesem Punkt wiederherstellen. Ein abgelaufener oder inkompatibler Checkpoint kann nicht wieder aufgenommen werden. Ändern Sie die Version, wenn Sie die Tools oder deren Sichtbarkeit ändern, und drehen Sie die Zugriffsversionen wie gewohnt.
- Verwenden Sie den [Bestätigungsspeichervertrag](confirmation.md#storage-and-failure-recovery). Manuelle bereiche müssen identität und aktuelle mitgliedschaftsversionen enthalten. Externe MCP-Clients besitzen ihre Ausführungsschleife und können einen Chat nicht wieder aufnehmen.

## Nach der Bestätigung fortfahren

Versionierte Threads mit portablen Aktionen unterstützen automatisch `resume`. Aktivieren Sie mit `checkpoints: true` das Speichern von Zwischenergebnissen für `recover` und `discard`. Reine Lesethreads benötigen dieses Flag für dauerhafte Ausführung. Für beides übergeben Sie `{ version: "inventory-v1", checkpoints: true }` als zweites Argument an `threads`. Übergeben Sie bei Fortsetzung das ursprüngliche Budgetkonto. Die Freigabe prüft den Befehl erneut, führt ihn einmal aus und liefert die [Aktionsantwort](confirmation.md). Freigabe, Ablehnung und Belegwiederholung benötigen keine Modellaufrufe.

Nach dem Lenken kann ein Kontrollpunkt `execution.replayFrom` enthalten, den ersten Index in `facts`, der für Wiederholungen geeignet ist (Standard Null). Ältere Vorschauleser lehnen dieses Feld ab. Aktualisieren Sie alle Leser, bevor Sie Checkpoint-Läufe steuern. Beenden Sie die betroffenen Läufe vor dem Zurückrollen.

## Lange Gesprächsrunden im Kontextfenster des Modells halten

Bevor Sie den Dialog früher aussetzen, kann die Laufzeit große Leseergebnisse im aktiven Turn, dem ältesten ersten, kompaktieren. Die Projektionsmarken haben Daten weggelassen und halten kleine Skalarfelder, wenn sie passen. Es schneidet nie eine Liste in ein scheinbar vollständiges Ergebnis. Ein Provider-Overflow kann die gleiche Projektion für einen begrenzten Wiederholungsversuch verwenden. Aufrufe, Argumente, Aktionsquittungen und der ursprüngliche Checkpoint bleiben intakt. Review sieht auch die reduzierte prompt.

## Laufende Aufgabe korrigieren

```ts
const execution = thread.runStreamed('Analyze wine sales');
const accepted = execution.steer('Only French wines');
const turn = await execution.result;
```

Der Handle gehört zu einem In-Process-Aufruf. Eine Korrektur wird zur Benutzereingabe an der nächsten Inferenzgrenze. Es ungültig macht ein veraltetes vorgeschlagenes schreiben oder antworten und seine Überprüfung. Frühere Lektüren bleiben Beweise. Nach einer Korrektur kann das Modell eine Lektüre mit den gleichen Argumenten wiederholen. Die Wiederherstellung verwendet nur die Ergebnisse, die seit der letzten angewandten Korrektur erhalten wurden. Alle Versuche verbrauchen die gleichen Grenzen. Ein erfolgreicher `steer` steht in der Warteschlange. Sobald ein Schreiben oder eine endgültige Antwort gesendet wird, gibt Steering false zurück. Eine spätere Anfrage kann einen neuen Turn verwenden. Verwenden Sie `execution.cancel()` für kooperative Stornierung. Eine Stornierung kann eine bereits versandte Operation nicht zurücksetzen. Authentifizierung des Eigentümers, bevor Sie Live-Steuerelemente weiterleiten. Niemals einen Griff zwischen den Nutzern teilen.

## Parallele Lesezugriffe

Stellen Sie `limits: { maxParallelReads: 3 }` so ein, dass bis zu drei unabhängige Leseaufrufe in einem einzigen Modellschritt möglich sind. Der Default ist einer. Opt-in nur, wenn die Dienste in Ihrem Kontext den gleichzeitigen Zugriff unterstützen. Das Modell entscheidet, ob es batchen soll. Validierung und Überprüfung umfassen jede vorgeschlagene Lektüre vor dem Aufruf. Eine doppelte, verweigerte oder gemischte Gruppe kann kein Schreiben oder sogar ein teilweises Lesen starten. I / O kann aus der Ordnung zu beenden. Der nächste Modelleingang und der Checkpoint behalten die Vorschlagsreihenfolge. Eine fehlgeschlagene Lektüre storniert keine Geschwister, die sich bereits im Flug befinden. Und die warten, bis sie sich niederlassen.

Mit einem Lesevorgang pro Schritt fordern die OpenAI Chat and Responses SDK-Adapter jeweils einen Aufruf für lokale Tools an. Die Laufzeit überprüft weiterhin jeden Vorschlag. Eine Lektüre kann nur ein Beweisstück liefern. Sein Prüfer erhält die Beschreibungen der gelieferten Top-Level-Argumente, deren JSON-Werte unverändert überdauern. Beschreiben Sie Einheiten, Offsets und Ausschlüsse in diesen Feldern.

## JSON-Speicher

Speichern Sie den genauen String, der an `save(key, snapshot)` übergeben wurde, und geben Sie ihn unverändert von `load(key)` zurück. Geben Sie `undefined` nur für einen fehlenden Schlüssel zurück. Core validiert die Version und Cross-Record-Links vor der Ausführung. Authentifizierung und Verschlüsselung der gespeicherten Daten separat. Halten Sie Sperre und speichern Sie Atom über Worker.

Version 1 verwendet camelCase JSON, endliche Zahlen, sichere Ganzzahlzähler und Unix-Millisekunden für Deadlines. Treat erzeugte UUIDs als opake, fallsensitive Strings. Die Zusammenfassungsgrenze ist ein Null-basierter Dezimalassistenten-Nachrichtenindex. Bewahren Sie die Bestellung und jeden gesamten Werkzeugaustausch auf. Verwenden Sie [die tragbare Vorrichtung](../../sdk/typescript/core/test/snapshot.v1.json) für andere Laufzeiten. Unbekannte Versionen ablehnen. Migrieren Sie eine Kopie unter Sperre mit einem expliziten Lesegerät für die Originalversion, bevor Sie den Datensatz ersetzen. Setzen Sie niemals einen Anspruch zurück.

Prüfpunkte binden verfügbare Toolnamen und Zugriffsversion an den gespeicherten Snapshot. Nach Zugriffsänderungen darf nur der ursprüngliche Eigentümer einen passenden offenen Lesezugriff verwerfen. Verwerfen stellt weder Nachrichten wieder her noch wiederholt es Vorgänge. Ältere Leser lehnen das optionale Feld `access` ab. Aktualisieren Sie alle Leser gemeinsam und starten Sie bei neuen Speicherschlüsseln neue Gespräche.

Der [Versioniertes Schema](../../test/fixtures/thread-snapshot.v1.schema.json) beschreibt die Drahtform. Der [Annahmefälle](../../sdk/typescript/core/test/snapshot-cases.v1.json) übt auch Invarianten über Felder hinweg aus. Ein Leser muss unvollständige Austausche, doppelte Beobachtungs-Offsets, nicht übereinstimmende Historien-Suffixe und inkonsistente Schreibquittungen ablehnen. Ein ausstehender Befehl speichert seine ursprüngliche Eingabe und validierte Argumente als JSON-Objektstrings. Bewahren Sie diese Strings genau auf. Ein fehlendes optionales Feld bedeutet, dass kein solcher Datensatz vorhanden ist. Ersetzen Sie keine Null. Behandeln Sie den gesamten Snapshot als privat, einschließlich aller wortwörtlichen Benutzererklärungen im Checkpoint. Entfernen Sie beim Löschen den abgeleiteten Speicher sowie die Quellzeilen.

Bei der Verwendung von Interrupts ohne Checkpoints sollten Sie den Umfang des Versandbudgets oder das Token-Konto für die Genehmigung und ihren Anspruch bis zum Abgleich aufbewahren. Ältere Leser lehnen Datensätze mit dem neuen Token-Feld oder einem Scoped Claim ab. Aktualisieren Sie die Leser, bevor Sie diese Ansprüche schreiben. Frühere Autoren haben Token-Konten und Anspruchsbereiche weggelassen, so dass ausstehende Schreibvorgänge vor dem Upgrade unter ihrer ursprünglichen Konfiguration abgelassen werden. Wenn der ursprüngliche Umfang unsicher ist, überprüfen Sie den Geschäftsbeleg direkt. Versuchen Sie den Schreibvorgang niemals erneut, um eine Quittung zu rekonstruieren.

## Schrittweise Upgrades

Behalten Sie den ursprünglichen Laufzeit- und Werkzeugvertrag bei jeder unvollendeten Operation bei. Notieren Sie ihre Versionen neben dem privaten Snapshot unter dem gleichen Schloss. Weiterleitung eines Lebenslaufs, Anspruchssuche oder Stornierung an diesen Worker, auch während des Rollbacks. Wenn es nicht verfügbar ist, lassen Sie den Datensatz intakt und versöhnen Sie sich mit dem Geschäftsdienst. Verwandeln Sie niemals einen Routingfehler in einen leeren Thread.

Offene Freigaben speichern die vollständige Vorschau in `previewJson`. Der Zugriffsschlüssel enthält die aktivierten Toolnamen. Schließen Sie ältere Vorgänge vor dem Formatwechsel auf dem ursprünglichen Worker ab.

## Dauerhaft gespeicherte Anhänge

Um einen lauf mit anhängen fortzusetzen, aktivieren sie checkpoints und stellen sie `storage.artifacts` neben ihrem gesperrten konversationsspeicher bereit. Seine zwei Methoden sind `put(key, parts, expiresAt)` und `get(key)`. Speichern Sie die bestellten Teile mit ihren `Uint8Array`-Bytes, erzwingen Sie den absoluten Ablauf in Unix-Millisekunden und löschen Sie automatisch abgelaufene Einträge, einschließlich aufgegebener Uploads. Verwenden Sie private Lagerung und behandeln Sie den gesamten Schlüssel als undurchsichtig und empfindlich.

Ein Run speichert seine Eingabe vor der Inferenz separat. Der Checkpoint enthält eine ID, SHA-256 Digest und Deadline. Bei Wiederherstellung oder Genehmigung autorisiert der Agent den Aufrufer erneut, lädt die Eingabe unter dem gleichen autorisierten Thread-Key und überprüft die Digest- und Modellfähigkeiten. Fehlende oder geänderte Inhalte stoppen den Vorgang. Das Ablehnen einer Anforderung und das Abgleichen eines beanspruchten Schreibens benötigen nicht die ursprünglichen Bytes. Nach der fertigstellung sieht eine neue frage nur gesprächstext.
