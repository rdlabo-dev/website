---
title: "Warum wir Agent Inside entwickelt haben"
sourceRevision: 9904b2554d45c673bf37dd9da7ff4d58edbbab034a82cd9acd251ebe10ad4150
---

Ein Restaurantleiter fragt „Haben wir morgen um sieben Platz für vier Personen?“ Die App kann die Verfügbarkeit bereits prüfen. Sie weiß, in welchem Restaurant der Leiter arbeitet, was als Geschäftstag gilt und welche Tische frei sind.

Die Herausforderung bestand darin, zu entscheiden, **wann diese Funktion aufgerufen werden soll**. Ein Modell kann ein gültiges Datum für den falschen Tag liefern. Ein Schema prüft das Datumsformat. Ein Prüfer kann auf die Abweichung hinweisen. Nur der Buchungsdienst kann die tatsächliche Verfügbarkeit und die aktuellen Berechtigungen des Restaurantleiters prüfen.

„Buchen“ fügt eine weitere Entscheidung hinzu. Wenn ein Tisch während der Vorablesung des Managers reserviert wurde, muss der Service die veraltete Schreibaktion ablehnen. Die Bestätigung speichert, was der Benutzer zugestimmt hat. Sie kann den Tisch nicht selbst reservieren. Siehe [wie Sie eine versionierte Aktion bestätigen](typescript/confirmation.md).

[ToolLoopAgent aus dem AI SDK](https://ai-sdk.dev/docs/reference/ai-sdk-core/tool-loop-agent) bietet Steuerungsmöglichkeiten für jeden Schritt. [Deep Agents](https://docs.langchain.com/oss/javascript/deepagents/overview) kann den Kontext zusammenfassen. [Codex-Ausführungsschleife](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/session/turn.rs) und [Verlaufsverwaltung](https://github.com/openai/codex/blob/cc02805fc5bdf6690c3aae14678d5785c55909f8/codex-rs/core/src/context_manager/history.rs) haben unsere Trennung einer Gesprächsrunde von ihrem gespeicherten Gespräch beeinflusst. Siehe [TypeScript Designhinweise](../sdk/typescript/core/src/codex.md) für den Vergleich.

## Eine Buchungsaktion gemeinsam nutzen

Angenommen, Sie verwenden bereits AI SDK für den Chat und das offizielle MCP SDK für HTTP. Eine neue Regel ermöglicht es einem Gast, über MCP nach Preisen zu fragen, erfordert jedoch in Ihrer App eine Bestätigung, um die Buchung zu ändern.

| Arbeit | Mit separaten Registrierungen | Mit Agent Inside |
| --- | --- | --- |
| Preis nennen | Registrieren Sie dieselbe Preisberechnung mit demselben Eingabeschema an beiden Stellen. | Fügen Sie [Eine Aktion](typescript/tools.md#ask-what-would-change) eine Vorschauberechtigung hinzu. Beide Adapter stellen `preview_update` zur Verfügung. |
| Zugriff einschränken | Wenden Sie die Richtlinie im Chat, bei der MCP-Tool-Erkennung und bei direkten Aufrufen an. | Leiten Sie den Katalog an beide Adapter weiter. Leiten Sie die Berechtigungen jedes Aufrufers von Ihrem Login oder Token ab. |
| Bestätigen im Chat | Speichern Sie die vorgeschlagene Änderung und vergleichen Sie sie mit den aktuellen Genehmigungsbedingungen. | Stellen Sie einen Thread-Speicher mit Sperrmechanismus bereit. Der Agent speichert den Befehl und fordert eine neue Entscheidung an, wenn sich die Vorschau ändert. |
| Speichern Sie die Buchung | Überprüfen Sie Besitz, Version und Idempotenz im Dienst. | Behalten Sie dieselben Prüfungen bei. Die Aktion erhält die genehmigte Version und den Idempotenzschlüssel. |

Wenn Ihre bestehende Integration diese Prüfungen bereits zentralisiert, können die Einsparungen gering sein. Sie können auch [nur MCP bereitstellen](../sdk/typescript/mcp/README.md#connect-a-route) ohne einen Agenten ausführen. Für chat, [die zusätzlichen Entscheidungen messen](../eval/README.md#compare-with-ai-sdk) und vergleichen Sie ihn mit Ihren Latenz- und Kostengrenzen.

## Grenzen der Ausführung

Ein Agent definiert die verfügbaren Operationen und den Anbieter. Ein Run besitzt einen Versuch, einen Befehl auszuführen. Ein Thread verbindet Läufe für eine autorisierte Konversation. Ein einmaliger lauf verwendet die gleiche richtlinie, schleife und buchhaltung, ohne den chatverlauf zu lesen oder zu speichern. Jeder Lauf gibt einen `RunResult` zurück.

| Grenze | Vertrag |
| --- | --- |
| Host → Tools | Lösen Sie vertrauenswürdige Identität und Dienste pro Anfrage. Überprüfen Sie die Geschäftsregeln bei der Operation. |
| Chat und MCP → Tools | Freigabe, Berechtigungen, Genehmigung und öffentliche Ergebnisprojektion. MCP-Clients besitzen ihre Schleife. |
| Thread → Ausführung | Setzen Sie eine Sperre pro Eigentümer, bevor Sie die aktuellen Zugriffsrechte ermitteln. Speichern Sie Nachweise und Belege ohne Dienstobjekte oder Berechtigungen. |
| Ausführung → Anbieter | Überprüfen Sie die Modellfähigkeiten vor dem Routing. Halten Sie Transport- und Anbieterdetails aus der Ausführungsrichtlinie heraus. |
| Ausführung → Nutzung | Rechnen Sie genau einmal ab, auch nach einem Abbruch, einem Speicherfehler oder dem Schließen des Streams. Beobachter dürfen weder Vorgänge freigeben noch Kosten abrechnen. |
| Ausführung → Transport | Öffentliche Antworten des Projekts explizit. Behalten Sie Eingabeaufforderungen, Argumente und Ausführungs-IDs serverseitig. |

Ein Checkpoint identifiziert die ursprüngliche Operation. Jeder neue Versuch hat seine eigene Beobachtungs-ID und berücksichtigt nur neue Arbeiten. Die Wiederherstellung überprüft erneut den Besitz, die Ausführungsversion und den Abrechnungsumfang. Reconcile unsicher schreibt, bevor Sie fortfahren. Die Lebensdauer beinhaltet Persistenz und Sperrfreigabe, auch nachdem HTTP-Header gesendet wurden.

Siehe [Wiederherstellung](typescript/execution.md), [Nutzung](typescript/usage.md) und [Verteilungstests](../test/README.md). Die Laufzeit sollte von Betriebs- und Anbieterverträgen abhängen. SDK-Bindungen, Schema-Konvertierung und Telemetrie-Export gehören an die Ränder. Der aktuelle [Peer-Matrix](typescript/api.md#compatibility-before-10) beschreibt installierte Abhängigkeiten.

## Buchung über mehrere Gesprächsrunden

| Lage | Was der Assistent tun sollte |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| "Können wir um 19 Uhr vier Sitze setzen?" ohne Datum | Fragen Sie nach dem Datum und warten Sie. Die Klärung einer fehlenden Tatsache ist eine erfolgreiche Gesprächsrunde. |
| „Morgen.“ | Bewahren Sie Zeit und Personenzahl. Überprüfen Sie die Live-Verfügbarkeit für morgen. |
| Das Modell schlägt heute vor | Korrigieren Sie das Datum, bevor Sie das Tool aufrufen. Halten Sie die aktuelle Stufe. |
| Eine autorisierte Quelle kann eine fehlende Tatsache liefern | Lesen Sie es und halten Sie die bereits erhaltenen Beweise. |
| Der Gast fragt nach morgen, aber der Veranstaltungsort berichtet nur heute Abend | Erklären Sie, dass morgen nicht überprüft werden kann. Schließen Sie nicht, dass der Veranstaltungsort voll ist. |
| Das Modell berechnet sich aus gültigen Ergebnissen falsch | Überarbeiten mit diesen Ergebnissen. Ein stärkeres Modell kann helfen. |
| Überprüfung ist nicht verfügbar oder zurückgewiesene Argumente wiederholen sich ohne neue Beweise | Stoppen Sie vor dem Aufruf und Konto für abgeschlossene Arbeit. |

Der Managed Assistant behält einen kompakten Index der vollständigen Konversation und ein separates aktuelles Fenster im ursprünglichen Wortlaut. Ein überprüfter Checkpoint deckt ältere Gesprächsrunden ab. Nachrichten zwischen diesem Checkpoint und dem letzten Fenster bleiben verfügbar. Ein vergangenes Lookup ist ein Snapshot. Überprüfen Sie die aktuelle Verfügbarkeit erneut, bevor Sie sich darauf verlassen.

## Ablauf einer Gesprächsrunde

Ein Gesprächslauf erzeugt einen **Gesprächsrunde**. Jedes Antwortmodell ist ein **Schritt**. Bei direkten Verbindungen übernimmt die Hauptverbindung die Klassifizierung. Ein unabhängiger `reviewer` prüft Vorschläge, wenn er konfiguriert ist. Ansonsten übernimmt die Hauptverbindung auch die Überprüfung. Mit einem effektiven Modell, ohne expliziten Klassifikator und ohne zusätzliche Routing-Fragen kann der [Integrierte Direktverbindung](typescript/providers/chat-completions.md#choose-a-reviewer) die Schwierigkeitsklasse überspringen. Es überprüft immer noch die vorgeschlagene Antwort. Modellbasierte Schecks verbrauchen Token, ohne Generationsschritte zu verwenden.

Der [Rust-Treiber](../runtime/src/driver.rs) lenkt den Turn. Der [TypeScript Bindung](../sdk/typescript/core/src/loop/turn.ts) ruft das Modell, Validatoren und Tools auf. Dieses diagramm deckt den in-app-chat mit lokalen tools ab. MCP-Clients steuern ihre eigene Schleife. Ihre app erzwingt in beiden fällen zugriff und menschliche zustimmung.

```mermaid
flowchart TD
  A["Restore recent history and bounded evidence"] --> B["Classify if needed"]
  B --> S["Select an eligible model"]
  S --> C["Sample at the current tier"]
  C --> D{"Proposal"}
  D -->|Tool calls| E{"One valid offered call or an allowed batch of reads?"}
  E -->|No| X["Record rejection"]
  E -->|Yes| F{"Did review accept every call?"}
  F -->|No| X
  F -->|Yes| G["Check access and apply the confirmation policy"]
  G -->|Rejected| X
  G -->|Reads including previews| H["Feed back results in proposal order"]
  G -->|Action or proposal| T["Return the host reply, status or confirmation request"]
  D -->|Answer| I{"Does the answer pass review?"}
  I -->|Yes| R["Return reply, history and usage"]
  I -->|No| X
  X --> J{"What needs repair?"}
  J -->|Missing detail or limitation| Q["Restrict the next proposal to a question or explanation"]
  J -->|Same lookup rejected twice or only one lookup step left| Q
  J -->|Arguments or lookup| P["Repair within authorized scope at the same tier"]
  J -->|Invalid output or faulty reasoning| M["Promote if a higher tier is available"]
  J -->|Missing review or repeated rejected arguments| L
  H --> K{"Step remaining?"}
  Q --> K
  P --> K
  M --> K
  K -->|Yes| C
  K -->|No| L["Return fallback and usage"]
  D -->|Unavailable| L
```

- **Mit einem günstigen Modell beginnen, wenn es ausreicht.** Beim Klassifizieren erfordert die Routineebene standardmäßig ein Konfidenz von mindestens 0,8. Ein unsicheres oder fehlendes Urteil setzt ein Argumentationsminimum. Eine explizite fortgeschrittene Entscheidung gewinnt. Der Klassifikator erhält aktuellen Text für Follow-ups (bis zu sechs Nachrichten und 512 UTF-16 Codeeinheiten pro Nachricht). Wording allein erzwingt nie eine stufe. Ein optionales `reasoningSignal(question, hasPriorContext)` kann ein anwendungsspezifisches Minimum vorschreiben.
- **Vor der Ausführung prüfen.** Der Standard ist ein lokaler Aufruf. Mit [parallele Lesezugriffe](typescript/execution.md#parallel-reads) validiert die Laufzeit den gesamten Batch und überprüft jeden Read separat vor dem Start. Gemischte Schreib-/Lesechargen werden abgelehnt. Der Anbieter hat möglicherweise bereits serverseitige Tools ausgeführt. Ihre Ergebnisse werden wiederholt.
- **Fortschritt sichern.** Ein erfolgreich gelesenes, korrigiertes Argument, neues Nachschlagen, Klarstellen oder Erklären bleibt auf der aktuellen Ebene. Ungültige Modellausgabe, eine missverstandene Aufgabe, nicht unterstützte Fakten oder fehlerhafte Argumentation können eine Ebene fördern. Ein `lookup`-Urteil kann eine andere autorisierte Lektüre vor einem Schreiben verlangen.
- **Jede Generierung erfassen.** Der verwaltete AI SDK-Pfad ist standardmäßig in vier Schritten. [Nur lesende Kataloge mit mehreren Lesevorgängen und einem öffentlichen Ausgabeschema](typescript/tools.md#reviewing-related-reads) erhält fünf. Wenn ein erforderlicher Lookup eine Generation übrig hat, verwendet der Agent ihn, um zu erklären, was fehlt. Der Prüfer überprüft diese Erklärung immer noch. Strukturierte Pläne bestehen standardmäßig aus zwei Vorschlägen mit Raum für einen endgültigen Entwurf. Ein explizites `maxSteps` enthält Entwürfe und Korrekturen.
- **Bei Fehlern sicher abbrechen.** Eine fehlende Prüfung beendet den Turn als nicht verfügbar. Die Wiederholung abgelehnter Argumente ohne neue Beweise beendet die Gesprächsrunde ohne Versand. Das Werfen aus einem Tool beendet die Wende. Zurückgeben `undefined` lehnt den Aufruf ab, so tun, dass vor irgendwelchen Nebenwirkungen. Der Host muss Operationen autorisieren und Schreibvorgänge idempotent machen.

Der Klassifikator erhält die Frage, die letzten Nachrichten und das Flag für den vorherigen Kontext. Review sendet modell-sichtbare Nachrichten, einschließlich Tool-Ergebnisse, und den Vorschlag. Geben Sie nur Daten an, die für beide Dienste autorisiert sind. Die `retain`- und `references`-Hooks des Tools beeinflussen die spätere Geschichte. Sie ändern das aktuelle Tool-Ergebnis nicht.

[Entwicklerleitfaden](README.md)
