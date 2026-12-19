---
title: "So bindet die Restaurant-App einen Assistenten ein"
sourceRevision: ea0597876d37943e6f6a28ddd8d4a63777e3cd810557df26db8621c2293012b3
---

Ein Manager überprüft den Weinbestand im Chat, auf einem Bildschirm oder über einen MCP-Client. Jeder Weg sollte die gleiche Zählung für das gleiche Restaurant zurückgeben. Nutzen Sie dieselbe Abfrage und lassen Sie den [Bildschirm](screen.md) entscheiden, wie er angezeigt wird.

## Integration lokal testen

Führen Sie `npm ci` und `npm run example:shared` in diesem Repository aus. Das [Chat- und MCP-Beispiel](../../examples/typescript/shared.mjs) nutzt ein [Bestandstool](../../examples/typescript/support/staff-tools.mjs) für beide Einstiegspunkte. Beide Clients liefern die Menge derselben SKU.

Für eine eigene Ansicht verwendet [inventoryScreen](../../examples/typescript/screen.mjs) dieselbe Abfrage. Die Ansicht entwirft ihre Antwort aus denselben validierten Feldern, die MCP zurückgibt. Das Beispiel nutzt [Workers AI](providers/cloudflare.md).

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';

// Called after authentication. Bind inventory to the authorized tenant.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider);
  return screen.handle(request, {
    context: { inventory: session.inventory, canReadInventory: session.canReadStock },
  });
}
```

Senden Sie einen JSON POST mit `{"message":"How many red bottles?"}`. Das optionale Transkriptbeispiel hält Anzeigetext und Modellkontext getrennt. Führen Sie `node --test test/shared.test.mjs` aus, um den HTTP-Handler mit einer Scripted Workers-Bindung zu trainieren, die Zugriffsfilterung zu überprüfen und die Historienprojektion offline zu überprüfen.

## Ablauf im Restaurant

Ein Restaurantmanager fragt, wie viele Flaschen bestellt wurden, korrigiert dann das Datum. Ein gültiges Datum kann sich immer noch auf den falschen Tag beziehen. Das Zählen von Aufträgen hängt auch davon ab, auf welchen Ort der Manager zugreifen kann und welche Datensätze als Aufträge zählen.

1. **Autorisieren Sie den Anfrage.** Die Restaurant-App verbindet Workers AI, prüft Tariflimits und bindet das Organisationsbudget. Die Restaurant-App überprüft die Mitgliedschaft im Veranstaltungsort und entscheidet, welche Aufzeichnungen gelesen werden können.
2. **Wählen und überprüfen Sie ein Tool.** Agent Inside fragt Jev nach Schwierigkeit und der Kandidat liest, leitet die Anfrage weiter und überprüft den vorgeschlagenen Aufruf gegen das Gespräch. Wenn das Datum von gestern überprüft wird, kann die Schleife eine Korrektur anfordern, bevor Aufträge abgefragt werden.
3. **Zählen Sie von genehmigten Aufzeichnungen.** Das Bestelltool wendet die Regeln der Restaurant-App für Mengen und vorherige Bestellergebnisse an. Eine frühere Antwort allein kann die heutige Zählung nicht feststellen.
4. **Lieferung und Rechnung.** Core verwaltet den Modellkontext, prüft die entworfenen Antworten, zeichnet die Nutzung auf und verarbeitet JSON oder die Streaming-Lieferung. Die Restaurant-App besitzt verschlüsselte Transkriptspeicherung, den Abrechnungszeitraum und die endgültige Benutzeroberfläche.

Für eine ausgewählte Buchung siehe [Ansichtsvorschläge](screen.md#custom-requests).

Dieses Beispiel beschreibt die Codepfade. Die [Anleitung im Playground](examples.md#inspect-a-correction) zeigt eine vorgegebene Korrektur und lässt keine Rückschlüsse auf die Genauigkeit der Prüfung im Livebetrieb zu.
