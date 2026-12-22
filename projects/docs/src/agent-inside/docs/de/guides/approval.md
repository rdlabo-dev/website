---
title: "Freigabe"
sourceRevision: bb1caeee648a44abd4712f17a32611d1be68ec4be70332ce19d175fdfeb8b6ef
---

## Wer bittet um Bestätigung?

| Aufruf der Aktion | Ablauf |
| --- | --- |
| Direkter Aufruf | Der Handler wird sofort ausgeführt. Ihre App holt vorher alle nötigen Freigaben ein. |
| Direkter Aufruf im Vorschaumodus | Fehlt der Hashwert oder stimmt er nicht überein, wird eine Vorschau zurückgegeben. Bei Übereinstimmung läuft der Handler ohne erneute Vorschau. |
| Agent oder MCP | Das SDK speichert ein Angebot. Ihre App bittet den Gast um eine Entscheidung. Bei der Freigabe prüft das SDK die Bedingungen erneut. |

Nach der Eingabevalidierung berechnet das SDK `hash`, indem es SHA-256 auf das JSON-Array `[toolId, normalizedInput]` anwendet.

Ein Formular, das `agent.run(proposal)` aufruft, verwendet auch ohne Modell die Freigabe im Thread.

## Freigabe im Thread

Ein Gast hat für zwei Personen reserviert.

| Vorgang | Was der Gast sieht | Gespeicherte Gästezahl |
| --- | --- | --- |
| „Was würde es für vier kosten?“ | Schätzung über 20.000 ¥ | 2 |
| „Ändern Sie meine Buchung auf vier Personen.“ | Angebot zur Prüfung | 2 |
| Der Gast bestätigt und der Dienst schreibt die Änderung fest | Änderungsbeleg | 4 |

## Was der Benutzer freigibt

Zeigen Sie bei jedem Angebot im Thread Ziel, Änderungen, Warnungen und Ablaufzeit an. Angebote laufen nach 15 Minuten ab. Eine Ablehnung schließt das Angebot, ohne einen Schreibauftrag zu senden.

Öffnen Sie das Gespräch mit der Thread-ID erneut. Übermitteln Sie die Entscheidung zusammen mit der Aktions-ID **des angezeigten Angebots**.

<a id="when-a-request-is-conditional"></a>
<a id="when-the-price-changes"></a>

## Bedingte Anfragen und Preisänderungen

Bei „Nur stornieren, wenn ich alles erstattet bekomme“ fahren Sie nur fort, wenn die Vorschau die vollständige Erstattung bestätigt. Prüfen Sie dies in der Schreibtransaktion erneut.

Angenommen, der Preis für vier Personen steigt von 20.000 ¥ auf 22.000 ¥, während der Gast überlegt.

- **Freigabe im Thread.** Das SDK erstellt die Vorschau erneut und vergleicht Revision, Zusammenfassung, Änderungen und Warnungen. Zeigen Sie das neue Angebot an und bitten Sie mit der neuen Aktions-ID erneut um Freigabe.
- **Direkte Vorschau.** Ihr Dienst prüft die freigegebene Revision beim Commit. Haben sich die Bedingungen geändert, zeigen Sie den neuen Kostenvoranschlag an und fragen Sie erneut.

[TypeScript-Implementierung](../typescript/approval.md) · [Python-Implementierung](../python/approval.md)

## MCP

Speichern Sie die Thread-ID, bevor Sie um eine Entscheidung bitten. Zeigen Sie das vollständige Angebot in einer vertrauenswürdigen App-Oberfläche. Ändern sich die Bedingungen, stellen Sie den ursprünglichen Thread in Ihrer App wieder her, um das neue Angebot anzuzeigen und eine neue Entscheidung einzuholen.

Während der Bestätigung läuft kein Modell. Eine Ablehnung liefert einen Ablehnungsbeleg. MCP erhält für die Entscheidung nur den Status und den öffentlichen Belegtext.

[TypeScript-Server](../typescript/mcp.md#approve-a-change-in-the-host) · [Python-Server](../python/mcp.md#approve-a-change-in-the-host)

<a id="what-the-host-guarantees"></a>

## Checkliste für den Produktivbetrieb

### Alle Änderungen

- **Zugriff.** Erstellen Sie für jeden Aufruf den authentifizierten Kontext neu. Beschränken Sie den Dienst und alle gespeicherten Daten auf den ursprünglichen Eigentümer und die ursprüngliche Ressource.
- **Commit.** Prüfen Sie in einer einzigen Transaktion erneut die Berechtigungen und die freigegebene Revision und verhindern Sie doppelte Schreibvorgänge anhand der Aktions-ID oder der Übermittlungs-ID Ihrer App. Melden Sie den Erfolg erst nach dem Commit. Das SDK validiert das Ergebnis anhand des Ausgabeschemas.
- **Wiederherstellung.** Geben Sie `{"status":"version_conflict"}` nur zurück, wenn nichts geschrieben wurde. Lösen Sie bei ungewissem Ergebnis einen Fehler aus. Prüfen Sie bei direkten Aufrufen den Dienstbeleg anhand der Übermittlungs-ID. Bei Agenten und MCP [stellen Sie den ursprünglichen Thread wieder her](recovery.md#restore-the-operation).

### Agenten und MCP

- **Speicher.** Verwenden Sie persistenten Speicher mit einer exklusiven Sperre pro Thread über alle Worker hinweg. Jeder Speichervorgang muss vor der Rückkehr festgeschrieben sein, auch beim Erfassen des Ausführungsrechts vor dem Versand des Auftrags. Die SQLite-Beispiele trennen die Sperre von der Datentransaktion.
- **Versionierung.** Ändern Sie die Vertragsversion, wenn sich die Bedeutung eines gespeicherten Vorgangs ändert. MCP verwendet die Serverversion. Bei Abweichungen wird `thread_conflict` zurückgegeben. Schließen Sie ausstehende Änderungen mit der ursprünglichen Version ab.
- **MCP-Freigabe.** Holen Sie die Entscheidung des authentifizierten Nutzers im Host ein. Toolargumente und MCP Elicitation allein belegen keine Freigabe.
- **MCP-Verbindungsabbrüche.** Stellen Sie den Thread mit denselben Tools, demselben Eigentümer, demselben Speicher und derselben Vertragsversion wieder her. Eine Wiederholung von `tools/call` erzeugt ein separates Angebot.
