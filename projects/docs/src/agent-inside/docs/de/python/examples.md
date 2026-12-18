---
title: "Beispiele"
sourceRevision: e510b765ef63f6031774d54c77718ceb2ca3310ca6456b387dd2df3383a5bd62
---

Öffnen Sie den [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) und wählen Sie **Python** mit **Mock model**. Sie benötigen keinen API-Schlüssel.

**Restaurant** prüft automatisch die Verfügbarkeit für vier Gäste. Wählen Sie **5 Gäste** und vergleichen Sie beide Aufrufe unter **Inspector → Modell**. Das Argument `guests` ändert sich von 4 auf 5. Nur 20 Uhr bleibt verfügbar.

## Zwei Lesezugriffe vergleichen

Vergleichen Sie unter **Shared** die Ergebnisse von **Bestand Rot** (12 Flaschen) und **Fehlmenge Rot** (8 fehlen bis 20). Beide Lesezugriffe verwenden dieselbe simulierte Mitarbeiterberechtigung. Wechseln Sie von **Chat** zu **MCP**, um dieselben Tools mit ihren öffentlichen Ein- und Ausgaben zu vergleichen. Unter **Serverkonfiguration** sehen Sie, wie der Server sie erhält. Python zeigt eine Vorschau der Lesefunktionen ohne MCP-Anfrage. Wechseln Sie vor dem nächsten Schritt zurück zu **Chat**.

## Eine Korrektur prüfen

Wählen Sie **Walkthrough**. Die erste Frage bezieht sich auf Flaschen Rotwein. **Prüfer** zeigt den abgelehnten Vorschlag für Blau und die Korrektur auf Rot. Unter **Ereignisse** sehen Sie, dass das Bestandstool nur einmal ausgeführt wurde. Wählen Sie **Reservieren**, um zu sehen, wie die Anfrage vor dem Speichern einer Änderung angehalten wird.

## Eine Abfrage prüfen

Vergleichen Sie unter **Inventory** die Bestände für **Rot** (12), **Blau** (8) und **Rosé** (0). Die Python-Funktion liest fest vorgegebene Bestände. In Ihrer App kann dieselbe typisierte Funktion Ihre Bestandsdatenbank abfragen.

## Eine Wiederherstellung prüfen

Führen Sie nach der [Installation des SDKs](README.md) im Stammverzeichnis des Repositorys `python -I examples/python/recovery.py` aus. Das [SQLite-Beispiel](../../examples/python/recovery.py) simuliert den Verlust einer Antwort nach dem Commit einer Reservierung. Suchen Sie nach dem Neustart die ursprüngliche Vorgangs-ID im Journal. Lehnen Sie abweichende Anfragen mit derselben ID ab. Geben Sie für die ursprüngliche Anfrage den gespeicherten Beleg zurück, ohne das Modell aufzurufen oder erneut zu reservieren.

Den Ablauf mit Freigabe und Journal erläutert [Bestätigung und Wiederherstellung](confirmation.md).

## Lokal ausführen

Führen Sie diese Befehle nach der Installation des SDKs im Stammverzeichnis des Repositorys aus.

- [Eine Funktion in Chat und MCP-Client gemeinsam nutzen](../../examples/python/shared.py) mit `python -I examples/python/shared.py` nach Installation des [MCP-Extras](mcp.md).
- [Einen dauerhaft gespeicherten Thread erneut öffnen](../../examples/python/thread.py) mit `python -I examples/python/thread.py`.
- [JSON und SSE vergleichen](../../examples/python/screen.py) mit `python -I examples/python/screen.py` nach `python -m pip install starlette httpx2`.
