---
title: "Ein- und Ausgaben · Python"
sourceRevision: 9993bfe9527e32f44ea4095dba4b1d85b1a77175bc9a85fcfb8c01a4b1d2fe98
---

Übergeben Sie für eine Runde `files` oder `output` an `agent.run` oder `thread.run`. Diese Beispiele verwenden einen [konfigurierten Agenten](agent.md).

## Bild senden

Übergeben Sie JPEG-Bytes aus Ihrer App. Wählen Sie ein Modell, das Bilder akzeptiert.

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## Mehrere Dateien senden

Übergeben Sie Bilder, Audio und Dokumente gemeinsam in der gewünschten Reihenfolge als Paare aus MIME-Typ und Bytes.

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

Begrenzen Sie vor dem SDK-Aufruf in der App Anzahl, Größe und zulässige Inhalte der Dateien. Prüfen Sie, ob Modell und Prüfer jedes Format unterstützen. Der Chat Completions-Adapter sendet Bilder, WAV, MP3 und PDF. Der Google-Adapter sendet eingebettete Bytes. Anbietergrenzen gelten weiterhin.

Generierung und Prüfung erhalten die Dateien bei jeder Inferenz dieser Runde. Der Thread speichert den Dialog und kann aus den Dateien abgeleitete Details enthalten. Die Anhänge selbst speichert er nie. Übergeben Sie sie bei Bedarf erneut. Der JSON-Chatendpunkt akzeptiert nur Text.

## Typisierte Antwort anfordern

Mit `output` legen Sie die Struktur der endgültigen Antwort fest. Das Ausgabeschema eines Tools gilt für die vom Dienst zurückgegebenen Daten. Für möglichst breite Modellunterstützung machen Sie alle Felder zu Pflichtfeldern und verbieten Sie zusätzliche Felder.

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

Sie können `files` und `output` kombinieren. Prüfen Sie vor Verwendung der Antwort, ob eine Unterbrechung vorliegt. Bei ungültigen Antworten wird innerhalb des verbleibenden Budgets nur die Antwort einmal neu angefordert. Ungültige Antworten werden nie gespeichert. Eine gültige Struktur garantiert keine sachliche Richtigkeit. Belege kommen direkt vom Dienst ohne weitere Generierung.
