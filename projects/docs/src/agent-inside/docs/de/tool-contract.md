---
title: "Portabler Tool-Vertrag"
sourceRevision: e31c1ffdf667f5c05e42aeb403489a7e82572879f78cf4ace491430edab39262
---

„Welche Tische sind frei?“ löst eine Abfrage aus. „Trag vier ein“ füllt ein Formular aus. „Ändere meine Buchung“ kann einen Schreibvorgang auslösen. Deklarieren Sie diese Unterschiede einmal, damit jeder Adapter die Anfrage richtig verarbeitet.

Für Implementierungsbeispiele siehe [TypeScript Tools](typescript/tools.md) und [Python Funktionen](python/tools.md).

## Aufruf weiterleiten

Ein Read holt Fakten ab, ohne Änderungen vorzunehmen. Nur Lesezugriffe unterstützen die Seitennavigation. Ein Vorschlag gibt validierte Argumente an den Host zurück, ohne einen Handler auszuführen. Eine Aktion kann den Geschäftszustand verändern. Provider-Adapter beschreiben diese Tools und übersetzen Nachrichten. Sie können keinen Aufruf autorisieren.

1. Bieten Sie nur aktivierte Tools im geprüften Berechtigungsbereich der Anmeldedaten an. Prüfen Sie direkte Aufrufe ebenso und das Ziel vor der Ausführung erneut.
2. Validieren Sie die Anbietereingabe und wenden Sie Schematransformationen einmal je Aufruf an. Brechen Sie bei Fehlern ab. Bewahren Sie einen unabhängigen JSON-Snapshot für Nachweise und Wiederholung auf. Verwenden Sie den validierten Wert für Vorschau und Ausführung.
3. Ermitteln Sie den Freigabebedarf. TypeScript-Aktionen mit Vorschau ohne explizite Richtlinie erfordern eine Freigabe. Explizite Richtlinien sind required, not_required oder eine Funktion, die einen dieser Werte liefert. Der Host kann zusätzliche Freigaben verlangen. Ungültige Entscheidungen stoppen die Ausführung.
4. Vorschau, wenn konfiguriert. Erforderliche und dynamische Genehmigung benötigen eine Vorschau. Stoppen Sie, wenn eine erforderliche Vorschau oder ein vertrauenswürdiger Genehmigungskanal nicht verfügbar ist.
5. Überprüfen Sie den Zugriff und die Stornierung erneut, bevor Sie den Handler aufrufen. Validieren Sie die endgültige Ausgabe, bevor Sie sie auf das Modell projizieren. Ein async-Strom liefert nur die letzte Ausbeute. Ein leerer Strom liefert kein Ergebnis. Teilausbeute bei Unterbrechung oder Ausfall, einschließlich eines Timeouts, wegwerfen.

## Vorschau und Freigabe

Eine Vorschau ist schreibgeschützt und enthält eine nicht leere Revision, eine nicht leere Zusammenfassung, ein Änderungsobjekt mit einer Feldtaste und optionale Warnungen (ein Array von Zeichenfolgen). Jede Änderung hat vorher, nachher oder beides, mit JSON-Werten. Lehnen Sie verlustbehaftete JSON, nicht endliche Zahlen und übergroße Vorschauen ab. Das Limit beträgt 16 KiB kompakte UTF-8 JSON pro Vorschau. Vorschaudaten ersetzen niemals Ausführungseingaben.

Halten Sie Freigabenachweise und interne Revision aus Modelleingaben und externen Tool-Ergebnissen heraus. Bei Aktionen mit Vorschau leitet der Chat in Python und bei fehlendem `approval` in TypeScript eine Lesefunktion mit denselben Rechten ab. Registrieren Sie für unabhängige Schätzungen oder MCP eine separate Lesefunktion. Sie liefert nur Zusammenfassung, Änderungen und Warnungen. Der Host muss jedes verschachtelte Feld zur Weitergabe freigeben. Eine Prognose verbraucht nie eine Freigabe und ruft keinen Aktionshandler auf. Die App muss den Vorschau-Callback frei von Nebenwirkungen halten. Senden Sie für Modellentscheidungen nur relevante Anzeigefelder. Eine Fortsetzungsentscheidung des Modells ersetzt keine menschliche Freigabe.

Bindende Genehmigung für Auftraggeber, Mandant, Tool-Name, Vertragsversion, normalisierte Eingabe und die vollständige Vorschau. Überprüfen Sie beim Lebenslauf Identität, aktuelle Berechtigungen und Ablauf, validieren Sie die gespeicherte ursprüngliche Eingabe erneut und vergleichen Sie das normalisierte Ergebnis. Berechnen Sie die Vorschau aus Live-Daten. Vergleichen Sie jedes Feld rekursiv, ignorieren Sie die Objektschlüssel-Order und behalten Sie die Array-Order. Eine geänderte Vorschau erfordert eine neue Genehmigung. Ein anderer Auftraggeber oder Mandant kann die gespeicherte Genehmigung nicht verwenden.

Rust besitzt portable Matching- und Übergangsentscheidungen. Der Host liefert Live-Fakten und beansprucht atomar die genaue genehmigte Operation einmal. Passen Sie die genehmigte Revision als ExpectedVersion und behalten Sie einen idempotency-Schlüssel für die Operation. Die Business-API muss die Version während des Updates durchsetzen und Schreibvorgänge deduplizieren. Ein Konflikt erfordert eine neue Vorschau und Genehmigung vor einem weiteren Versuch. Die Laufzeit allein kann keine exakte Lieferung garantieren.

## Wiederherstellung

Stornierung oder Timeout vor dem Aufruf des Handlers bedeutet null Aufrufe. Nach dem Aufruf bedeutet eine verlorene Antwort oder Unterbrechung ohne endgültiges Ergebnis outcome_unknown. Versöhnen Sie sich mit dem Geschäftssystem, bevor Sie es erneut versuchen. Eine ungelöste Operation bleibt unbekannt. Ein bestätigter Erfolg bleibt auch dann erfolgreich, wenn Output-Validierung, -Projektion oder -Auslieferung fehlschlagen. Wiederholen Sie den Schreibvorgang niemals, um seine Präsentation zu reparieren.

In TypeScript kann ein konfigurierter `reconcile` nach einem eigenständigen oder MCP-Versandwurf den ursprünglichen Geschäftsschlüssel in derselben Anforderung überprüfen. Eine Trennung kann diese Überprüfung verhindern. Speichern Sie für eine spätere Anforderung den Schlüssel und das Ergebnis dauerhaft und autorisieren Sie jede Statussuche. Python versionierte Aktionen verwenden den [Host Journal](python/confirmation.md). Die beiden Bindungen tauschen keine ausstehenden Datensätze aus.

## Konformitätsstatus

Führen Sie `npm run conformance` nach dem Bau. [Bestandsfälle](../test/fixtures/stock.v1.json)-Übungsvalidierung und -versand über Workers, OpenRouter, AI SDK und MCP. Die SDK-Tests umfassen Argumentmutation, Normalisierung und Stream-Vervollständigung.

Die [Genehmigungsfälle](../test/fixtures/tool-contract/approval.v1.json) unterscheiden Handler-Aufrufe von erfolgreichen bedingten Schreibvorgängen. Wiederholen Sie sie im TypeScript-Agenten, nativem Rust-Journal und Python-Bindung. Überprüfen Sie, ob geänderte Revisionen, Gebühren, Ziele und Warnungen eine andere Entscheidung erfordern (T05-T08), die Objektschlüssel-Order allein lässt die Genehmigung gültig (T19) und ein bedingter Schreibkonflikt fordert eine neue Genehmigung auf, ohne eine Änderung vorzunehmen (T24).

## Deklaration und Inferenzkosten

Führen Sie `node eval/tool-contract.mjs` nach einem Build aus. Es verwendet Scripted Model Responses und die gleichen Inventaroperationen für alle drei Richtlinien. Das optionale `--tokens`-Flag verwendet ein lokal installiertes `js-tiktoken`-Paket. Im Folgenden wird die Version 1.0.21 mit der o200k_base-Kodierung verwendet. Sie beschreiben das JSON-Tool-Array, einschließlich Adaptererklärungen. Sie sind keine Anbieter von Abrechnungsdaten.

| Registrierte Vorgänge | SDK-Bytes | SDK Tokens | Workers-Bytes | Workers-Token |
| ---: | ---: | ---: | ---: | ---: |
| 10 | 2,651 | 642 | 4,030 | 926 |
| 50 | 13,331 | 3,202 | 14,670 | 3,446 |
| 100 | 26,681 | 6,402 | 27,970 | 6,596 |

Das ursprüngliche Array war Byte für Byte identisch für sofortige Aktionen, sofortige Aktionen mit einer Vorschau und Aktionen, die eine Genehmigung erfordern. Jeder Skript-Lesevorgang verwendete fünf Modellaufrufe, einschließlich Klassifizierung und Überprüfung. Eine Aktion verwendet drei. Kein genehmigungsbeschränktes Tool war für einen nicht autorisierten Auftraggeber sichtbar. Der optionale Host Review Callback ist in diesem Vergleich deaktiviert.

Der [Anbietertests](../sdk/typescript/core/test/media-providers.test.mjs) injiziert Antworten in echte SDK-Serialisierer. Der [Lambda-Test](../sdk/typescript/core/test/lambda-approval.test.mjs) verwendet lokale Prozesse mit einem gemeinsamen Sperrspeicher, um Kaltstarts, Identitätsisolation und gleichzeitigen Lebenslauf zu überprüfen. Beide Tests benötigen keine Live-Zugangsdaten.
