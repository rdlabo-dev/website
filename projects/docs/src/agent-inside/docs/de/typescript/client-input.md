---
title: "Text und Anhänge senden"
sourceRevision: ca295b2e9655d24578d5d9ceebe7f95b88fd77776eeb2576dd7fd018e96cb214
---

Ein Mitarbeiter kann ein Weinetikett fotografieren und den Assistenten bitten, es zu lesen. Senden Sie das Foto und die Frage zusammen an [Dein Endpunkt](http.md).

Verwenden Sie `createAgentClient` für eine JSON-Antwort oder einen Fortschrittsstrom. Ein String behält die JSON-Anforderungsform `{ message, ...context }` bei. Besteht die Nachricht nur aus Text, verbindet der Client die Teile mit Zeilenumbrüchen zu einer Zeichenfolge. Ein Bild, ein Audioclip oder eine Datei schaltet die Anforderung auf Multipart. Fetch setzt das Trennzeichen für die einzelnen Teile.

```ts
import { createAgentClient } from '@agent-inside/core/client';

const client = createAgentClient({ endpoint: '/agent' });
const reply = await client.send({
  content: [
    { type: 'text', text: 'Read the label.' },
    { type: 'image', mediaType: 'image/png', data: new Uint8Array(await file.arrayBuffer()) },
  ],
});
```

Verwenden Sie `readAgentRequest` aus `@agent-inside/core` für einen benutzerdefinierten Endpunkt. Es liest ein Fetch `Request` einmal und gibt `{ message, context }` zurück. Geben Sie `message` an `agent.run` weiter, nachdem Sie die Anhänge validiert haben. Behandeln Sie `context` als nicht vertrauenswürdige Anwendungseingabe und wählen Sie nur erwartete Felder aus. Erhalten Sie Identität, Berechtigungen und Abrechnungsumfang aus der authentifizierten Serversitzung.

Authentifizierung und Begrenzung der Gesamtanforderungsgröße vor dem Parsing. Fetch-Puffer mehrteilige Körper. Der Decoder überprüft den [Befestigungsgrenzwerte](providers/README.md) und passt jede Datei dem deklarierten MIME-Typ an. Überprüfen Sie die tatsächlichen Bytes auf dem Server. Das JSON-Feld `body` enthält die geordneten `message.content`-Teile mit ausgelassenen Binärdaten. Jeder Binärteil hat ein entsprechendes Dateifeld `part-N`, wobei N sein Null-basierter Index unter allen Teilen, einschließlich Text, ist.

Mit der lokalen Geschichte erhält `history.prepare` den Text mit einem Platzhalter pro Anhang, z. B. `[image attachment]`. Sein zurückgegebener Körper liefert die anderen Anforderungsfelder. Der Client sendet die Originalteile in `message`. Halten Sie Bytes aus dem Anwendungskontext und der Historie heraus. Eine spätere Inspektion benötigt die Datei erneut. Für unterbrochene Läufe siehe [dauerhafte Befestigungen](execution.md#durable-attachments).
