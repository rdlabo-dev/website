---
title: "Freigabe"
sourceRevision: 09933a43706dfe39813bcfaf3032ed0387dca4e5249da2f636b638bcb4bdd068
---

## Wer bittet um Bestätigung?

| Aufruf der Aktion | Ablauf |
| --- | --- |
| Funktion, Formular, Chat oder MCP | Standardmäßig speichert das SDK ein Angebot und prüft dessen Bedingungen bei der Freigabe durch den Gast erneut. |
| Der Host setzt `preview: false` oder `preview=False` | Der Handler läuft ohne Angebot, freigegebenen Versionsstand oder Freigabe-ID. Der Host übernimmt die Bestätigung und verhindert Duplikate. |

Setzen Sie diese Option nur in vertrauenswürdigem App-Code. Übernehmen Sie sie nie aus dem Anfragekörper oder der Modellausgabe. Sie gilt für alle Aktionen dieses Laufs oder dieser MCP-Registrierung. Prüfen Sie Identität, Berechtigungen und veränderliche Geschäftsbedingungen innerhalb der Schreibtransaktion.

Fordern Sie mit [TypeScript](../typescript/approval.md#request-approval-from-a-form) oder [Python](../python/approval.md#request-approval-from-a-form) eine Freigabe aus einem bestehenden Formular ohne Modell an.

## Freigabe im Thread

Ein Gast hat für zwei reserviert. Eine Preisabfrage beantwortet die erste Frage. Die Aktion erstellt das Angebot nach denselben Preisregeln.

| Vorgang | Was der Gast sieht | Gespeicherte Gästezahl |
| --- | --- | --- |
| „Was würde es für vier kosten?“ | Schätzung über 20.000 ¥ | 2 |
| „Ändern Sie meine Buchung auf vier Personen.“ | Angebot zur Prüfung | 2 |
| Der Gast bestätigt und der Dienst schreibt die Änderung fest | Änderungsbeleg | 4 |

## Was der Benutzer freigibt

Zeigen Sie für jedes Angebot im Thread Ziel, Änderungen, Warnungen und Ablaufzeit an. Angebote verfallen standardmäßig nach 15 Minuten. Der Host kann die Dauer pro Lauf in [TypeScript](../typescript/approval.md#set-the-approval-window) oder [Python](../python/approval.md#set-the-approval-window) ändern. Eine Ablehnung schließt das Angebot ohne Schreibzugriff.

Aktualisieren Sie vor einer eigenen Frist alle Worker, die Threads erneut öffnen können. Ältere Laufzeiten lehnen offene Angebote mit dem neuen Feld für die Dauer ab. Ohne diese Option bleibt das Speicherformat erhalten.

Öffnen Sie das Gespräch mit der Thread-ID erneut. Übermitteln Sie die Entscheidung zusammen mit der Aktions-ID **des angezeigten Angebots**.

### Bestehende Integrationen aktualisieren

Neue Aktions-IDs sind opake Zeichenketten mit derzeit 76 Zeichen und enthalten die Thread-ID. Verwenden Sie Textspalten für Idempotenzschlüssel und Belege, prüfen Sie nachgelagerte Längenlimits und halten Sie IDs aus den Protokollen heraus. Weder Thread- noch Aktions-ID gewähren Zugriff. Beschränken Sie den Speicher vor dem Laden einer Zeile auf den authentifizierten Eigentümer und die Ressource. Übergeben Sie diesen Speicher bei jeder Anfrage. Konfigurieren Sie für MCP-Aktionen eine Factory, die den Speicher aus dem vertrauenswürdigen Aufruferkontext ableitet. Ein unbeschränkt gemeinsam genutzter Speicher kann Verlauf und Freigaben anderer Nutzer offenlegen.

<a id="when-a-request-is-conditional"></a>
<a id="when-the-price-changes"></a>

## Bedingte Anfragen und Preisänderungen

Bei „Nur stornieren, wenn ich alles erstattet bekomme“ fahren Sie nur fort, wenn die Vorschau die vollständige Erstattung bestätigt. Prüfen Sie dies in der Schreibtransaktion erneut.

Angenommen, der Preis für vier steigt von 200 auf 220 $, während der Gast überlegt.

Das SDK erstellt die Vorschau erneut und vergleicht Versionsstand, Zusammenfassung, Änderungen und Warnungen. Zeigen Sie das neue Angebot und fragen Sie mit der neuen Aktions-ID erneut nach.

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
- **Versionierung.** Ändern Sie die Vertragsversion, wenn sich die Bedeutung einer gespeicherten Operation ändert. MCP verwendet die Serverversion. Bei Abweichungen tritt eine Ausnahme auf. Ein konfigurierter Logger für Durchgänge meldet `thread_conflict`. Schließen Sie offene Änderungen mit der ursprünglichen Version ab.
- **MCP-Freigabe.** Holen Sie die Entscheidung des authentifizierten Nutzers im Host ein. Toolargumente und MCP Elicitation allein belegen keine Freigabe.
- **MCP-Verbindungsabbrüche.** Stellen Sie den Thread mit denselben Tools, demselben Eigentümer, demselben Speicher und derselben Vertragsversion wieder her. Eine Wiederholung von `tools/call` erzeugt ein separates Angebot.
