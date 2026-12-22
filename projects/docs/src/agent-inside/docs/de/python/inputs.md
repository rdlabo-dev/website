---
title: "Ein- und Ausgaben · Python"
sourceRevision: 340a9c73ac0c32d13ca92414026ca7e7295bf1835785426368f7e32d24d77b8e
---

Übergeben Sie für eine Runde `files` oder `output` an `agent.run` oder `thread.run`. Ersetzen Sie im [Chatbeispiel](agent.md) den ersten Aufruf von `agent.run` und den zugehörigen Ausgabeblock innerhalb von `async with AsyncOpenAI() as client:`. Halten Sie den Client offen, während Sie auf die einzelnen Aufrufe warten.

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

Übergeben Sie eine oder mehrere Dateien in der gewünschten Reihenfolge. Kombinieren Sie jeden MIME-Typ mit den zugehörigen Bytes. Für einen Dateinamen fügen Sie als drittes Element eine Zeichenkette hinzu, die mindestens ein sichtbares Zeichen enthält, etwa `("application/pdf", menu_pdf, "menu.pdf")`. Eigene Adapter erhalten dieselben zwei oder drei Elemente. Chat Completions verwendet Dateinamen für PDFs. Google erhält sie als Anzeigenamen.

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    ("image/jpeg", photo_bytes), ("application/pdf", menu_pdf)
])
```

Begrenzen Sie vor dem SDK-Aufruf in der App Anzahl, Größe und zulässige Inhalte der Dateien. Prüfen Sie, ob Modell und Prüfer jedes Format unterstützen. Der Chat Completions-Adapter sendet Bilder, WAV, MP3 und PDF. Der Google-Adapter sendet eingebettete Bytes. Anbietergrenzen gelten weiterhin.

Generierung und Prüfung erhalten die Dateien bei jeder Inferenz dieser Runde. Der Thread speichert den Dialog und kann aus den Dateien abgeleitete Details enthalten. Die Anhänge selbst speichert er nie. Übergeben Sie sie bei Bedarf erneut. Der JSON-Chatendpunkt akzeptiert nur Text.

<a id="request-a-typed-reply"></a>

## output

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
