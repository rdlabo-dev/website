---
title: "Beispiele"
sourceRevision: fa3ca7bea217bdbcf661833407f2b09623d92d00723257b6f50c4f80e8723ebf
---

Die Beispiele für Inventar und Wiederherstellung funktionieren mit der [Basisinstallation](README.md). Für Chat und MCP zusammen installieren Sie das [MCP-Extra](mcp.md). Für die Bestandsanzeige führen Sie `python -m pip install starlette httpx2` aus. Alle Beispiele verwenden vorgegebene Antworten und benötigen keinen API-Schlüssel.

| Beginnen Sie mit | Im Stammverzeichnis des Repositorys ausführen | Worauf zu achten ist |
| --- | --- | --- |
| [Chat und MCP](../../examples/python/shared.py) | `python -I examples/python/shared.py` | Öffentliche Öffnungszeiten und einen Prompt abrufen und prüfen, dass Chat und MCP beide 19 oder 20 Uhr anbieten. |
| [Dauerhafter Thread](../../examples/python/thread.py) | `python -I examples/python/thread.py` | Nach einem Verbindungsfehler wird SQLite erneut geöffnet. Die nächste Gesprächsrunde erinnert sich an die vier Plätze. |
| [Bestandsaufnahme](../../examples/python/inventory.py) | `python -I examples/python/inventory.py` | Zwei Lesewerte geben 12 rote Flaschen und 4 weiße zurück. |
| [Bestandsanzeige](../../examples/python/screen.py) | `python -I examples/python/screen.py` | JSON und SSE liefern dieselbe Karte für ein authentifiziertes Geschäft. Erfordert Starlette und httpx2. |
| [Wiederherstellung](../../examples/python/recovery.py) | `python -I examples/python/recovery.py` | Eine verlorene Antwort wird nach dem Neustart wiederhergestellt. SQLite enthält eine Reservierung. |

## Eine Abfrage prüfen

Ändern Sie den roten Stock in der Inventarhalterung und führen Sie das Beispiel erneut aus. Die typisierte Funktion fragt die Datenbank nach der Zählung ab. Der Skriptanbieter wählt die SKUs aus und formatiert das Ergebnis.

## Eine Wiederherstellung prüfen

Die Reservierung ist bindend, bevor der Handler einen Fehler auslöst. Nach dem Neustart lehnt das Journal eine andere Anfrage mit derselben ID ab. Für die ursprüngliche Anfrage liest es die Quittung und druckt `Reserved red.`, ohne ein Modell aufzurufen.

Das Beispiel genehmigt immer seine Scripted Request. Für eine echte Benutzerentscheidung, [Binden Sie die Genehmigung an eine Vorschau](confirmation.md).
