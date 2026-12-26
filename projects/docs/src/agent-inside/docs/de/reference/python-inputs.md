---
title: "API-Referenz für Ein- und Ausgaben (Python)"
sourceRevision: 10a00d12625af7c2bce44774a637bf67da73f7be362b3df9ec2531820b27a21f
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

Begrenzen Sie vor dem SDK-Aufruf Anzahl, Größe und Inhalt der Dateien in Ihrer App. Prüfen Sie, ob Modell und Prüfer alle Formate unterstützen. Der Chat-Completions-Adapter sendet Bilder, WAV-, MP3- und PDF-Dateien inline. Der Google-Adapter sendet Inline-Bytes. Es gelten auch die Anbieterlimits.

## Was im Gespräch bleibt

Das SDK sendet die Dateien bei jedem Generierungs- und Prüfaufruf dieser Runde. Der Thread speichert das Gespräch, das aus Dateien abgeleitete Einzelheiten enthalten kann. Senden Sie Dateien bei Bedarf erneut, da das SDK keine Anhänge speichert. Der JSON-Chatendpunkt akzeptiert nur Text.
