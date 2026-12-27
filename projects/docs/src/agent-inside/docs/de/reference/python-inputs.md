---
title: "API-Referenz für Ein- und Ausgaben (Python)"
sourceRevision: 093b814748a58fa54d57f58f658a2f51f44c72a6ab383e15faf10540b31d9ea0
---

## Ungültige Antworten und offene Freigabe

Prüfen Sie vor Verwendung der Antwort auf [offene Freigaben](python-agent.md#result). Bei ungültigen Antworten folgt ein weiterer Versuch nur für die Antwort im Restbudget. Ungültige Antworten werden nie gespeichert. Eine gültige Struktur garantiert keine sachliche Richtigkeit. Belege kommen direkt vom Dienst ohne weitere Generierung.

## Felder für Anhänge

Jedes [`Attachment`-Objekt](../reference/python.md#attachment) im Dictionary-Format akzeptiert diese Felder.

| Feld | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `media_type` | string | Ja | — | MIME-Typ. |
| `data` | bytes | Ja | — | Dateiinhalt. |
| `filename` | string | Nein | Keine | Falls vorhanden, weder leer noch ausschließlich Leerraum. |

## Dateiunterstützung vor dem Senden prüfen

Begrenzen Sie Anzahl, Größe und Inhalt der Dateien in Ihrer App vor dem SDK-Aufruf. Prüfen Sie, ob jedes Modell, das die Dateien erhalten kann, deren Formate unterstützt. Bei [Routing](python-models.md#route-questions-by-difficulty) gilt das für alle drei Stufen. Der Chat Completions-Adapter sendet Bilder, WAV-, MP3- und PDF-Dateien direkt in der Anfrage. Der Google-Adapter bettet die Bytes direkt ein. Auch die Grenzen des Anbieters gelten.

## Was im Gespräch bleibt

Das SDK sendet die Dateien bei jeder Anfrage an das Modell, das Aufrufe vorschlägt oder die Antwort erstellt. Die Klassifizierung und die Komprimierung des Verlaufs erhalten keine Dateien. Im Thread wird das Gespräch gespeichert, das aus den Dateien abgeleitete Informationen enthalten kann. Senden Sie die Dateien bei Bedarf erneut, da das SDK Anhänge nicht speichert. Der JSON-Chatendpunkt akzeptiert nur Text.
