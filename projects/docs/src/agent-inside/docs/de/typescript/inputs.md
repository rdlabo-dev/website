---
title: "Ein- und Ausgaben · TypeScript"
sourceRevision: a84fd69d6980aa4d56b7d587f46220269b912a07f24b228456f509c447e05dc2
---

Übergeben Sie für eine Runde `files` oder `output` an `agent.run` oder `thread.run`. Diese Beispiele verwenden einen [konfigurierten Agenten](agent.md).

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Übergeben Sie eine oder mehrere Dateien in der gewünschten Reihenfolge. Jeder Eintrag kann ein `File`, ein typisierter `Blob` oder `{ mediaType, data: Uint8Array, filename? }` sein. Falls angegeben, müssen `filename` oder `File.name` Zeichenketten sein, die nicht nur aus Leerraum bestehen und nicht leer sind. Hier enthält `photoBytes` ein JPEG und `menuPdf` ist eine PDF-Datei.

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

Begrenzen Sie vor dem SDK-Aufruf in der App Anzahl, Größe und zulässige Inhalte der Dateien. Prüfen Sie, ob Modell und Prüfer jedes Format unterstützen. Bei Anhängen stoppt eine AI SDK-Warnung zu einer nicht unterstützten Funktion die Runde, da sie eine fehlende Datei betreffen kann.

Generierung und Prüfung erhalten die Dateien bei jeder Inferenz dieser Runde. Der Thread speichert den Dialog und kann aus den Dateien abgeleitete Details enthalten. Die Anhänge selbst speichert er nie. Übergeben Sie sie bei Bedarf erneut. Der JSON-Chatendpunkt akzeptiert nur Text.

<a id="request-a-typed-reply"></a>

## output

Installieren Sie für dieses Beispiel Zod mit `npm install zod@^4.5.4`.

Verwenden Sie für `output` ein Objektschema, um die endgültige Antwort zu strukturieren. Das SDK prüft vor der Generierung den Typ des JSON-Schemas. Das Ausgabeschema eines Tools gilt für die vom Dienst zurückgegebenen Daten. Für möglichst breite Modellunterstützung machen Sie alle Felder zu Pflichtfeldern und verbieten Sie zusätzliche Felder.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

Sie können `files` und `output` kombinieren. Prüfen Sie vor Verwendung der Antwort, ob eine Unterbrechung vorliegt. Bei ungültigen Antworten wird innerhalb des verbleibenden Budgets nur die Antwort einmal neu angefordert. Ungültige Antworten werden nie gespeichert. Eine gültige Struktur garantiert keine sachliche Richtigkeit. Belege kommen direkt vom Dienst ohne weitere Generierung.
