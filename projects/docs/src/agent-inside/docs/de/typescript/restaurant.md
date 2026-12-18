---
title: "So bindet die Restaurant-App einen Assistenten ein"
sourceRevision: 9f03a647d7a31c26d7e1ce3e551a3c7cd19948ee372f2ae2e717aefc2e2a9579
---

Ein Manager überprüft den Weinbestand im Chat, auf einem Bildschirm oder über einen MCP-Client. Jeder Weg sollte die gleiche Zählung für das gleiche Restaurant zurückgeben. Nutzen Sie dieselbe Abfrage und lassen Sie den [Bildschirm](screen.md) entscheiden, wie er angezeigt wird.

## Integration lokal testen

Führen Sie `npm ci` und `npm run example:shared` in diesem Repository aus. Der [Chat und MCP Beispiel](../../examples/typescript/shared.mjs) verwendet einen [Zugelassenes Inventarinstrument](../../examples/typescript/support/staff-tools.mjs) für beide Einstiegspunkte. Beide Clients liefern den Bestand derselben SKU.

Für einen benutzerdefinierten Bildschirm verwendet [inventoryScreen](../../examples/typescript/screen.mjs) dieselbe Abfrage. `draftReply` liefert Entwurfsanweisungen, ohne die an MCP zurückgegebenen Daten zu ändern. Verwenden Sie einen strukturierten Anbieter wie [Workers AI](providers/cloudflare.md). Das Offline-Chatbeispiel nutzt Modelle des AI SDK und kann diesen Bildschirm-Handler nicht ausführen.

```js
import { workersProvider } from '@agent-inside/core/cloudflare';
import { inventoryScreen } from './examples/typescript/screen.mjs';
import { Permission } from './examples/typescript/support/staff-tools.mjs';

// Nach der Authentifizierung aufgerufen. Binden Inventar an den autorisierten Mieter.
export function handleScreen(request, env, session) {
  const provider = workersProvider(env.AI, env.GATEWAY_ID);
  const screen = inventoryScreen(provider, () => ({
    context: { inventory: session.inventory },
    permissions: session.canReadStock ? [Permission.Read] : [],
  }));
  return screen.handle(request);
}
```

Senden Sie einen JSON POST mit `{"message":"How many red bottles?"}`. Das optionale Transkriptbeispiel hält Anzeigetext und Modellkontext getrennt. Führen Sie `node --test test/shared.test.mjs` aus, um den HTTP-Handler mit einer Scripted Workers-Bindung zu trainieren, die Zugriffsfilterung zu überprüfen und die Historienprojektion offline zu überprüfen.

## Ablauf im Restaurant

Ein Restaurantmanager fragt, wie viele Flaschen bestellt wurden, korrigiert dann das Datum. Ein gültiges Datum kann sich immer noch auf den falschen Tag beziehen. Das Zählen von Aufträgen hängt auch davon ab, auf welchen Ort der Manager zugreifen kann und welche Datensätze als Aufträge zählen.

1. **Autorisieren Sie den Anfrage.** Die Restaurant-App verbindet Workers AI, prüft Tariflimits und bindet das Organisationsbudget. Die Restaurant-App überprüft die Mitgliedschaft im Veranstaltungsort und entscheidet, welche Aufzeichnungen gelesen werden können.
2. **Wählen und überprüfen Sie ein Tool.** Agent Inside fragt Jev nach Schwierigkeit und der Kandidat liest, leitet die Anfrage weiter und überprüft den vorgeschlagenen Aufruf gegen das Gespräch. Wenn das Datum von gestern überprüft wird, kann die Schleife eine Korrektur anfordern, bevor Aufträge abgefragt werden.
3. **Zählen Sie von genehmigten Aufzeichnungen.** Das Bestelltool wendet die Regeln der Restaurant-App für Mengen und vorherige Bestellergebnisse an. Eine frühere Antwort allein kann die heutige Zählung nicht feststellen.
4. **Lieferung und Rechnung.** Core verwaltet den Modellkontext, prüft die entworfenen Antworten, zeichnet die Nutzung auf und verarbeitet JSON oder die Streaming-Lieferung. Die Restaurant-App besitzt verschlüsselte Transkriptspeicherung, den Abrechnungszeitraum und die endgültige Benutzeroberfläche.

Die Restaurant-App verwendet [Zollanmeldungen](screen.md#custom-requests), weil eine ausgewählte Buchung und eine Aktionskarte eine anwendungsspezifische Bedeutung haben. Für einen chat, der nur text- und konversationsverlauf benötigt, beginnen sie mit dem [Inventarserver](../../examples/typescript/server.mjs).

Dieses Beispiel beschreibt die Codepfade. Die [Anleitung im Playground](examples.md#inspect-a-correction) zeigt eine vorgegebene Korrektur und lässt keine Rückschlüsse auf die Genauigkeit der Prüfung im Livebetrieb zu.
