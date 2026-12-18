---
title: "Beispiele"
sourceRevision: cb4ad985cbba2a16714e2f76f92be962dbca97acae6f265c96d20a9336302df9
---

Öffnen Sie den [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) und wählen Sie **TypeScript** mit **Mock model**. Sie benötigen keinen API-Schlüssel.

**Restaurant** prüft automatisch die Verfügbarkeit für vier Gäste. Wählen Sie **5 Gäste** und vergleichen Sie beide Aufrufe unter **Inspector → Modell**. Das Argument `guests` ändert sich von 4 auf 5. Nur 20 Uhr bleibt verfügbar.

Vergleichen Sie unter **Inventory** die Bestände für **Rot** (12), **Blau** (8) und **Rosé** (0).

## Zwei Lesezugriffe vergleichen

Vergleichen Sie unter **Shared** die Ergebnisse von **Bestand Rot** (12 Flaschen) und **Fehlmenge Rot** (8 fehlen bis 20). Beide Lesezugriffe verwenden dieselbe simulierte Mitarbeiterberechtigung. Wechseln Sie von **Chat** zu **MCP**, um dieselben Tools mit ihren öffentlichen Ein- und Ausgaben zu vergleichen. Unter **Serverkonfiguration** sehen Sie, wie der Server sie erhält. Die JSON-Daten stammen aus dem Aufruf von `tools/list` beim Build. Wechseln Sie vor dem nächsten Schritt zurück zu **Chat**.

## Eine Korrektur prüfen

Wählen Sie **Walkthrough**. Die erste Frage bezieht sich auf Flaschen Rotwein. **Prüfer** zeigt den abgelehnten Vorschlag für Blau und die Korrektur auf Rot. Unter **Ereignisse** sehen Sie, dass das Bestandstool nur einmal ausgeführt wurde. Wählen Sie **Reservieren**, um zu sehen, wie die Anfrage vor dem Speichern einer Änderung angehalten wird.

Um eine Korrektur in Ihrer App zu verfolgen, [beobachten Sie einen Durchlauf](api.md#observing-a-run). Die [Restaurant-App](restaurant.md) zeigt eine vollständige Integration mit einer gemeinsamen Bestandsabfrage für Chat, eigene Ansicht und MCP.

## Das Buchungsbeispiel in der Produktion einsetzen

Prüfen Sie bei Buchungsänderungen in Ihrer App jede Schnittstelle, bevor Sie Schreibzugriffe erlauben.

| Bereich | Implementierung | Vor dem Start prüfen |
| --- | --- | --- |
| Identität | [Ermitteln Sie die Sitzung und die aktuellen Berechtigungen](http.md#per-user-tool-permissions) bei jeder Anfrage. Binden Sie den Dienst an die ausgewählte Buchung. | Andere Benutzer können weder ein Angebot dafür erhalten noch den Vorgang fortsetzen. Ein Token mit reinem Lesezugriff kann die Aktion weder auflisten noch aufrufen. |
| Bestätigung | Zeigen Sie Ziel, Änderungen und Warnungen in Ihrer Oberfläche an. [Setzen Sie den gespeicherten Befehl fort](confirmation.md), sobald eine ausdrückliche Entscheidung vorliegt. | Ändern Sie vor dem Klick den Preis. Der Gast muss vor dem Speichern die neuen Bedingungen sehen. |
| Persistenz | Verwenden Sie einen [dauerhaften Speicher mit einer Worker-übergreifenden Sperre](confirmation.md#storage-and-failure-recovery). Speichern Sie die Beanspruchung vor dem Dienstaufruf. | Starten Sie einen Worker neu und wiederholen Sie die Entscheidung. Prüfen Sie Beleg und Buchungsversion. |
| Schreibzugriff im Geschäftssystem | Prüfen Sie Eigentümerschaft und Version in derselben atomaren Operation wie die Änderung und die Erstellung ihres eindeutigen Belegs. | Simulieren Sie den Verlust der Antwort nach dem Commit. [Gleichen Sie den Beleg ab](confirmation.md#reconcile-an-uncertain-write), bevor Sie es erneut versuchen. |

Beschränken Sie MCP für diesen Ablauf auf Lesezugriffe. Für bestätigte Schreibzugriffe über MCP [muss der Host eine eigene Freigabe einholen und verbrauchen](../../sdk/typescript/mcp/README.md#host-approval). Die Chatentscheidung gehört zum ursprünglichen Thread.

## Lokal ausführen

Führen Sie zuerst `npm ci` im Stammverzeichnis des Repositorys aus.

- [Das Bestandstool mit einem MCP-Client auflisten und aufrufen](../../examples/typescript/mcp.mjs) mit `npm run example:mcp`.
- [Berechtigungen in Chat und MCP vergleichen](../../examples/typescript/shared.mjs) mit `npm run example:shared`.
- [Eine NestJS-App anbinden](../../examples/typescript/serverless-nestjs/README.md#inventory-demo) oder [Hono auf Workers verwenden](providers/cloudflare.md#use-the-handler-with-hono).
