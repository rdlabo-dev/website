---
title: "Standards"
sourceRevision: d8df449d9982066a3fb39092e321b271922f60fdc91efdfe17a0df517570ee3a
---

Agent Inside baut auf Standards auf, die Ihre App womöglich schon unterstützt. Sie können Eingabeprüfung, HTTP-Routen und Identitätsanbieter beibehalten.

## Standard Schema und JSON Schema

Ein Validator prüft Werte. Modelle und MCP-Clients brauchen außerdem eine Beschreibung zulässiger Werte. In TypeScript kann ein Schema beide Aufgaben erfüllen.

Mit einem Validator für [Standard Schema V1](https://standardschema.dev/) nutzen Sie die Eingabeprüfung Ihrer App auch im Tool. Unterstützt er zusätzlich Standard JSON Schema V1, kann das SDK aus derselben Definition eine Beschreibung für Modelle und MCP-Clients erzeugen. Siehe [Schemaauswahl](../reference/typescript-tools.md#schemas).

## Python-Typhinweise

Das SDK leitet Ein- und Ausgaben aus [Funktionsannotationen](../reference/python-tools.md#schemas) ab. Erklären Sie dem Modell die Funktion im Docstring und definieren Sie die sichtbaren Felder eines Datensatzes mit einem [TypedDict](../../test/tools.py).

## Webstandards

In TypeScript akzeptiert `agent.handle(request)` ein Fetch-Objekt vom Typ `Request` und liefert eine `Response`. In Python können Sie den Agenten auf einer ASGI-HTTP-Route einbinden. Beide nutzen [dasselbe Chatprotokoll](../examples/http.md).

## MCP und Autorisierung

Die [MCP-Toolspezifikation](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) lässt Clients angebotene Vorgänge ermitteln und aufrufen. Der Client steuert die Reihenfolge.

Nutzen Sie Ihren [bestehenden Tokenaussteller](../README.md#mcp) für die [MCP-Autorisierung](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) geschützter Ressourcen. Die App entscheidet, welche Datensätze der Aufrufer nutzen darf. Ein Token allein kann keine konkrete Änderung autorisieren.

Das offizielle SDK übernimmt [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) und die Protokollaushandlung. Ihre App kann vorhandene Tools für MCP-Clients anbieten, ohne den Transport zu implementieren.

## Modelle anbinden

Endpunkte mit Unterstützung für die [AI SDK Provider Specification](https://ai-sdk.dev/providers/community-providers/custom-providers) oder [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) erlauben Modellwechsel bei unveränderten Tooldefinitionen und unveränderter Buchungslogik.
