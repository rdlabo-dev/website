---
title: "Tools"
sourceRevision: 2406747c0710e80c8197170157147b578324d2140b2eed0099a7ecb7b2b85436
---

Eine Preisabfrage für das Abendessen nimmt die Gästezahl entgegen und liefert den Gesamtpreis in Yen. Definieren Sie diesen Vertrag einmal. Ihre App ruft die Funktion direkt auf, ein Chatmodell schlägt Argumente vor und ein MCP-Client kann sie bei expliziter Freigabe aufrufen.

## Sichtbare Daten festlegen

- **Eingaben** beschreiben, was der Aufrufer übergibt. Behalten Sie Identität, Berechtigungen und private Dienstclients im Hostkontext.
- **Ausgaben** beschreiben das öffentliche Ergebnis. Ein Modell kann anhand von Feldbeschreibungen ein Tool auswählen. Schließen Sie private Notizen aus und validieren Sie, was den Dienst verlässt.
- **Zugriff** hängt vom authentifizierten Aufrufer und der Ressource ab. Prüfen Sie ihn bei Ausführung erneut, auch wenn das Tool zuvor sichtbar war. Gewähren Sie uneingeschränkten Zugriff nur auf öffentliche Daten.

## Angebot und Änderung trennen

„Was würde es für vier Gäste kosten?“ ist eine Abfrage. Eine Vorschau kann den Preis schätzen, ohne die Reservierung zu ändern. „Ändern Sie meine Buchung auf vier Personen“ fordert einen Vorschlag an. Vor dem Schreiben muss der Gast noch [den Bedingungen zustimmen](approval.md).

Die [Agentenschleife](agent-loop.md) prüft Vorschläge im Chat. Direkte Abfragen und MCP-Aufrufe benötigen kein Chatmodell.

[Entwicklerleitfaden](../README.md)
