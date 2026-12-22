---
title: "Standards"
sourceRevision: e116e2d3be07c31ca5ad2bb8cfce3c62403d284aa94cfd0eee9d7e82aed019c5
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
