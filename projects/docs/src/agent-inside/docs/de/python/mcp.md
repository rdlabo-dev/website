---
title: Tools in Chat und MCP gemeinsam nutzen
sourceRevision: 6b1281777f63ad3a74e05c5c9d075289329778f71d5bb1a73c516dd6faa109ba
---

Ein externer Assistent kann die Verfügbarkeit mit derselben Python-Funktion prüfen wie der In-App-Chat. Der Assistent stellt das Modell bereit. Der Server verwendet das [offizielle Python-SDK](https://github.com/modelcontextprotocol/python-sdk) für zustandsloses Streamable HTTP. Bieten Sie für Änderungen [eine versionierte Aktion](#offer-a-change) an. Die App steuert [Freigabe und Commit](confirmation.md).

## Offline ausprobieren

Verwenden Sie CPython 3.12+ unter Linux (x86_64, arm64), macOS arm64 oder Windows x86_64. Führen Sie im Stammverzeichnis des Repositorys folgende Befehle aus.

```sh
# Im Stammverzeichnis des Repositorys mit installiertem Rust
python -m pip install './sdk/python[mcp]'
python -I examples/python/shared.py
```

Das [Beispiel](../../examples/python/shared.py) verwendet den offiziellen MCP-Client im Arbeitsspeicher. Chat und MCP geben jeweils `7 pm or 8 pm` aus. Sie benötigen weder Sockets noch API-Schlüssel. Für ein Live-Modell von Chat Completions installieren Sie `[chat,mcp]`.

## Eine gemeinsame Berechtigungsregel verwenden

Binden Sie das Restaurant an den authentifizierten Aufrufer. Beziehen Sie die aktuelle Mitgliedschaft und die Berechtigungsbereiche der Anmeldedaten aus Ihrer Authentifizierungsschicht. Keiner dieser Werte stammt aus Modellargumenten oder Metadaten der MCP-Anfrage.

```python
from agent_inside import Agent, authorized_tools
from agent_inside.mcp import create_mcp_server

def tools_for(principal):
    def tables(guests: int) -> list[str]:
        """Find tables tonight"""
        if guests < 1:
            raise ValueError("Expected at least one guest")
        return principal.venue.find_tables(guests)

    return authorized_tools({tables: ["tables.read"]},
                            current=principal.permissions, scopes=principal.scopes)

def chat(model, principal):
    return Agent(model, tools=tools_for(principal))

app = create_mcp_server(
    "restaurant", allowed_hosts=["booking.example.com"],
    tools=lambda request: tools_for(request.state.user),
)
```

Führen Sie die zurückgegebene ASGI-App mit aktiviertem Lifespan-Protokoll aus. Schützen Sie `/mcp` mit Ihrer Authentifizierungs-Middleware. Prüfen Sie bei jeder Anfrage die Anmeldedaten und laden Sie den aktuellen Benutzer, den Mandanten, die Berechtigungen und die Geltungsbereiche in `request.state.user`. Weisen Sie nicht authentifizierte Anfragen vor der Weiterleitung zurück. Führen Sie bei einer eingebundenen App `app.router.lifespan_context(app)` im Lifespan der übergeordneten App aus.

## Sichtbare Daten des Aufrufers prüfen

- `tools(request)` kann synchron oder asynchron sein. Geben Sie nur autorisierte Funktionen ohne Nebenwirkungen zurück. Eine leere Liste verbirgt alle Lesezugriffe. Sowohl bei der Auflistung als auch beim Aufruf wird der Katalog erneut ermittelt, selbst bei Aufrufen per Name.
- `authorized_tools` setzt jede Berechtigung in beiden Berechtigungssätzen voraus. Filtert der Host die Funktionen bereits, geben Sie seine Liste direkt zurück. Prüfen Sie die Rechte für einzelne Objekte im Dienst. Registrieren Sie Schreibfunktionen nie als Lesezugriffe.
- Der Client sieht Docstrings, Parameterschemata, deklarierte Ausgabeschemata und das [öffentliche Ergebnis](tools.md#select-public-fields). Wählen Sie öffentliche Felder in der Abfrage aus. Der Adapter weist ungültige Eingaben vor dem Aufruf zurück und gibt keine Details zu Ausnahmen des Handlers preis.
- Antworten enthalten JSON-Text und strukturierte Inhalte. Ältere Protokollversionen belassen Datensätze auf der obersten Ebene und verpacken andere Werte als Objekte unter `result`. Bei `PublicStock | None` ergibt ein fehlender Datensatz `{"result": null}`. Prüfen Sie vor der Aktivierung von MCP, [welche Felder öffentlich sind](tools.md#validate-a-read-result). Ergebnisse sind auf 1 MiB begrenzt.
- Geben Sie unter `allowed_hosts` Ihre HTTP-Hostnamen einschließlich abweichender Ports an. Listen Sie bei Bedarf vertrauenswürdige Browser-Ursprünge in `allowed_origins` auf. Standardmäßig sind 100 Tool-Aufrufe pro Sekunde und Serverinstanz erlaubt. Konfigurieren Sie `max_calls_per_second` lokal und setzen Sie verteilte Kontingente am Gateway durch.

## Eine Änderung anbieten

Verwenden Sie denselben [Agenten und dieselbe Vorschau](tools.md#preview-a-change) wie im Chat. Der Server erwartet, dass eine Middleware die Anfrage authentifiziert und eine vertrauenswürdige Vorgangs-ID, ein Journal und Dienste für die jeweilige Anfrage bereitstellt.

```python
from agent_inside.mcp import create_mcp_server

def booking_server(agent):
    def operation(request, name, args):
        ctx = request.state.booking
        return ctx.operation_id, ctx.journal

    return create_mcp_server(
        "booking", tools=agent, allowed_hosts=["booking.example.com"],
        context=lambda request: request.state.booking, operation=operation,
    )
```

Ohne Resolver für `operation` verbirgt der Adapter Schreibzugriffe. Nur versionierte Aktionen kommen infrage. Ein direkter Aufruf überspringt die Modellinferenz. Der Resolver muss eine stabile Geschäfts-ID und ein dauerhaftes Journal an den authentifizierten Mandanten, den Benutzer und den vorgesehenen Vorgang binden. Verwenden Sie beide bei Wiederholungen erneut. Leiten Sie die Identität niemals aus Modellargumenten ab. Behalten Sie für offene Vorgänge den ursprünglichen Transportweg bei. Ein anderer Aufruf mit derselben ID führt zu einem Konflikt.

Prüfen Sie bei `confirmation_required` den privaten ausstehenden Eintrag in der App. Clients mit Unterstützung für Formularabfragen können eine erneute Prüfung anfordern. Ihre Antwort kann keine Freigabe erteilen. Andere Clients können den Aufruf mit denselben Argumenten wiederholen. Die App muss die [genau passende Freigabe](confirmation.md#resume-the-operation) prüfen und atomar beanspruchen. Über MCP wird nur der Status übertragen. Geht die Antwort verloren, versucht der Server, den Beleg abzugleichen. Ein späterer Aufruf kann den Abgleich fortsetzen. Behalten Sie bei `outcome_unknown` die ursprüngliche ID bei und prüfen Sie den Geschäftsvorgang. Starten Sie niemals einen zweiten Schreibvorgang. Brechen Sie bei `thread_conflict` ab und prüfen Sie die Zuordnung des Vorgangs. Ein bestätigtes `not_executed` erfordert einen neuen Vorgang.

## Ressourcen und Prompts

Übergeben Sie `title`, `description`, `website_url`, `icons` und `instructions` als Serverinformationen an `create_mcp_server`. Verwenden Sie für ein Tool `tool_metadata={"tables": {"title": "Table availability"}}`. Sichtbare Tools dürfen nur durch `title`, `icons` und `_meta` ergänzt werden.

Verwenden Sie die asynchronen Callbacks des installierten MCP-SDKs für `on_list_resources`, `on_list_resource_templates`, `on_read_resource`, `on_list_prompts`, `on_get_prompt` und `on_completion`. Jeder Callback erhält den Anfragekontext und die Parameter des SDKs. Prüfen Sie in jedem Callback die authentifizierte Identität, auch bei direkten Lesezugriffen und Prompt-Anfragen. Tool-Berechtigungen gewähren keinen Zugriff auf Ressourcen oder Prompts. Siehe [Offline-Server und -Client](../../examples/python/shared.py).
