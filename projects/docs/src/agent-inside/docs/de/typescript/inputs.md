---
title: "Ein- und Ausgaben · TypeScript"
sourceRevision: 4d915da198663dfddbbe0385b164f0be87759691a69950712a8c738ee64f35a6
---

Übergeben Sie `files` oder `output` für eine Runde an `agent.run`. Diese Beispiele verwenden einen [konfigurierten Agenten](agent.md).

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

Installieren Sie für dieses Beispiel Zod mit `npm install zod`.

Verwenden Sie für `output` ein Objektschema, um die endgültige Antwort zu strukturieren. Das SDK prüft vor der Generierung den Typ des JSON-Schemas. Das Ausgabeschema eines Tools gilt für die vom Dienst zurückgegebenen Daten. Für möglichst breite Modellunterstützung machen Sie alle Felder zu Pflichtfeldern und verbieten Sie zusätzliche Felder.

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.status === 'completed') console.log(answer.output.count)
```

Sie können `files` und `output` kombinieren. Prüfen Sie vor Nutzung der Antwort auf offene Freigaben. Bei ungültigen Antworten folgt im Restbudget ein weiterer Versuch nur für die Antwort. Ungültige Antworten werden nie gespeichert. Eine gültige Struktur garantiert keine sachliche Richtigkeit. Belege kommen direkt vom Dienst ohne weitere Generierung.
