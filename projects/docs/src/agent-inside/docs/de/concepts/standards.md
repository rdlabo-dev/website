---
title: "Standards"
sourceRevision: 9ba1de8db7229e608bc7b0e791601a466fa6941334ad3e2fef7a0957af20e23e
---

Ein Tool validiert Werte lokal. Modelle und MCP-Clients benötigen auch eine Beschreibung der Werte, die sie senden können. Agent Inside leitet beides aus [TypeScript-Schemata](../typescript/README.md#schemas) oder [Python-Annotationen](../python/README.md#schemas) ab.

Der [Chatendpunkt](../guides/http.md) verwendet Fetch in TypeScript und ASGI in Python. Die App entscheidet, wie sie Anfragen authentifiziert und Gespräche speichert.

Externe Clients verwenden [MCP-Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) und führen ihre eigene Agentenschleife aus. Die [MCP-Autorisierung](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) regelt den Zugriff auf geschützte Ressourcen. Die App prüft bei jedem Vorgang die Berechtigungen und holt die [Freigabe](approval.md) für die konkrete Änderung ein.
