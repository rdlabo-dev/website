---
title: "Agent Harness"
sourceRevision: e8d65a853e9252368cb5ca69813c4c2fc032f84d47b3c200274a0e0849535e96
---

„Was würde es für vier Gäste kosten?“ und „Ändern Sie meine Buchung auf vier Personen“ ergeben beide `guests: 4`. Ein Schema kann die Zahl validieren. Welchen Vorgang der Gast anfordert, erkennt es nicht.

## Tool-Aufrufe prüfen

Im Chat kann das Modell antworten, nachfragen oder einen Aufruf vorschlagen. Das SDK validiert die Argumente und fordert eine Prüfung anhand des Gesprächs an. Ein abgelehnter Vorschlag lässt sich innerhalb des Rundenbudgets korrigieren. Eine Abfrage liefert Belege für den nächsten Schritt. Änderungen warten auf [menschliche Freigabe](approval.md).

## Antworten prüfen

Sind Aktionen verfügbar, werden Antworten auf Basis von Schätzungen oder ohne Tool-Belege zusätzlich auf unbelegte Aussagen geprüft. Bei gewöhnlichen Antworten aus reinen Lesezugriffen entfällt diese Prüfung. Eine abgeschlossene Runde allein belegt keinen erfolgreichen Schreibzugriff. Prüfen Sie den [Dienstbeleg](recovery.md#verify-the-receipt).

## Ausführung

Die [gemeinsame Rust-Laufzeit](../../runtime/BOUNDARIES.md) entscheidet, wann geprüft, erneut versucht oder abgebrochen wird. Jedes SDK ruft Modelle und Tools auf. Die App steuert den Zugriff und schreibt Änderungen fest. MCP-Clients führen ihre eigene Schleife aus.

Pro Runde sind bis zu fünf Generierungsanfragen möglich. Generierung und Prüfung teilen das [Tokenbudget](../guides/http.md#limits).
