---
title: "Standards"
sourceRevision: 712b0a8dde62bd0688a936a41e913cc3419857b1c0575022734d762538430950
---

Agent Inside nutzt die Verträge, die Ihre App bereits implementiert. Sie können Validierung, HTTP-Routen und Identitätsanbieter beibehalten.

## Standard Schema und JSON Schema

Ein Validator prüft einen Wert. Ein Modell oder MCP-Client benötigt auch eine Beschreibung der zulässigen Werte. Ein TypeScript-Schema kann beides liefern.

Direkte Lesezugriffe verwenden [Standard Schema V1](https://standardschema.dev/). Modelle, strukturierte Antworten und MCP benötigen auch Standard JSON Schema V1. Siehe [Schemaauswahl](../typescript/README.md#schemas). Das [ArkType-Beispiel](../../test/standard.mjs) testet HTTP ohne Zod-Installation.

## Python-Typhinweise

Das SDK leitet Ein- und Ausgabe aus Ihren [Funktionsannotationen](../python/README.md#schemas) ab. Der Docstring erklärt dem Modell die Funktion. Beschreiben Sie öffentliche Felder eines Datensatzes mit einem [TypedDict](../../test/tools.py).

## Webstandards

Ein TypeScript-Agent akzeptiert eine Fetch-Anfrage vom Typ `Request` und gibt über `agent.handle(request)` eine `Response` zurück. Ein Python-Agent lässt sich in eine ASGI-HTTP-Route einbinden. Beide verwenden [dasselbe Chatprotokoll](../guides/http.md).

## MCP und Autorisierung

Mit dem [MCP-Tool-Protokoll](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) kann ein Client die bereitgestellten Vorgänge ermitteln und aufrufen. Der Client führt seine eigene Schleife aus.

Für geschützte Ressourcen kann die [MCP-Autorisierung](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) Ihren [vorhandenen Aussteller](../guides/authorization.md) verwenden. Ihre App bestimmt, auf welche Datensätze der Aufrufer zugreifen darf. Ein Token allein bestätigt keine konkrete Änderung.

Die offiziellen SDKs übernehmen [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) und die Protokollaushandlung. Beide Anbindungen filtern die Toolauflistung, prüfen bei Aufrufen erneut die Berechtigung, validieren strukturierte Ausgaben und liefern auch JSON-Text. Ungültige Ergebnisse führen zu allgemeinen Toolfehlern. Aktionen erfordern persistenten Speicher und eine [Freigabe durch den Host](../guides/approval.md#mcp).

## Modellanbindungen

[AI SDK V4](https://ai-sdk.dev/providers/community-providers/custom-providers) und [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create) liefern Modellantworten ohne Streaming. Validieren Sie generierte Argumente lokal. Eine abgeschnittene Prüfung kann keinen Aufruf autorisieren. Die App verwaltet die Zugangsdaten des Anbieters und die Verbindung.
