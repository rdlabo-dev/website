---
title: Erste Schritte
sourceRevision: e4f09ae3dcf4ef692199397381588985c5f5576ce0d79d10a0f8c9f97266d39a
---

## Chat und MCP offline testen

Fragen Sie im Chat und über MCP nach einem Tisch für vier Personen heute Abend. Beide rufen dieselbe Suche je einmal auf. Wählen Sie eines der SDKs. Das Modell folgt einem Skript und benötigt keinen API-Schlüssel.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 53cc4a556f5aadfcffd7ca4561cdaab699c7591a
```

Führen Sie die Befehle im Stammverzeichnis des Repositorys aus.

### TypeScript

Node.js 22+ · npm

```sh
npm ci
node examples/typescript/tables.mjs
```

### Python

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# Im Stammverzeichnis mit installiertem Rust
python -m pip install './sdk/python[chat,mcp]'
python -I examples/python/shared.py
```

Beide SDKs geben dieselben Zeiten aus.

```text
Chat: 7 pm or 8 pm
MCP: 7 pm or 8 pm
```

## Ein Modell online anbinden

[TypeScript](/docs/typescript) · [Python](/docs/python) · [Unterschiede zwischen den SDKs](/docs/sdk-differences)

## Vom Preisangebot zur Umbuchung

Die Buchung für zwei kostet 11.500 ¥. Weder ein Angebot über 19.500 ¥ für vier noch ein Formularentwurf für drei ändert sie. Prüfen Sie vor der Bestätigung für drei zu 15.500 ¥ die Vorschau erneut. Bei geänderten Bedingungen ist eine neue Zustimmung nötig. Prüfen Sie Berechtigungen und Buchungsversion. Speichern Sie Beleg und Änderung in einer Transaktion mit eindeutiger Vorgangs-ID, damit ein erneuter Versuch nichts doppelt verbucht.

[Entwicklerhandbuch](/docs/developer-guide)

## Weitere Anleitungen

| Thema | TypeScript | Python |
| --- | --- | --- |
| Tools | [TypeScript · Tools](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tools.md) | [Python · Tools](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/tools.md) |
| Modellanbieter | [TypeScript · Modellanbieter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/README.md) | [Python · Modellanbieter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/providers/README.md) |
| MCP-Server | [TypeScript · MCP-Server](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/mcp.md) | [Python · MCP-Server](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/mcp.md) |
| Gespräche | [TypeScript · Gespräche](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/conversations.md) | [Python · Gespräche](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/conversations.md) |
| Freigabe und Wiederherstellung | [TypeScript · Freigabe und Wiederherstellung](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/confirmation.md) | [Python · Freigabe und Wiederherstellung](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/confirmation.md) |
| Beispiele | [TypeScript · Beispiele](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/examples.md) | [Python · Beispiele](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/examples.md) |
| API-Referenz | [TypeScript · API-Referenz](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/api.md) | [Python · API-Referenz](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/api.md) |

Gemeinsame Konzepte · [Architektur](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/architecture.md) · [Tool-Vertrag](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/tool-contract.md)

### TypeScript SDK

- **Modellanbieter** · [Chat Completions](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/chat-completions.md) · [Workers AI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/cloudflare.md) · [OpenRouter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/openrouter.md) · [Vercel AI SDK](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/vercel.md)
- **Eingaben und Kontext** · [Anhänge](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/client-input.md) · [Kontext](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/context.md) · [Strukturierte Ausgabe](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/structured.md) · [HTTP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/http.md)
- **Ausführung** · [Ausführung](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/execution.md) · [Aufruf](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/invocation.md) · [Speicher](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/store-recipes.md) · [Nutzung](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/usage.md) · [Tool-Migration](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tool-migration.md)
- **UI** · [Bildschirmintegration](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/screen.md) · [Headless UI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/headless-ui.md) · [Restaurantbeispiel](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/restaurant.md)
