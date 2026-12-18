---
title: Erste Schritte
sourceRevision: 4749aee56c728c02a2899e42f99682e74e6870b5af7a1fbc669ee6c390f48b1b
---

## Playground

Öffnen Sie oben **Playground**, um TypeScript oder Python im Browser auszuprobieren. Mit **Mock model** benötigen Sie weder eine Installation noch einen API-Schlüssel. Python lädt die Laufzeitumgebung beim ersten Start herunter. Beim Wechsel des SDK oder der Demo beginnt ein neues Gespräch.

Prüfen Sie freie Tische mit **Restaurant**, fragen Sie Bestände mit **Inventory** ab oder vergleichen Sie Werkzeuge mit denselben Berechtigungen in **Shared**. **Walkthrough** hält vor dem Speichern an. **Inspector** zeigt Werkzeugaufrufe und Prüfentscheidungen. Wechseln Sie von **Chat** zu **MCP**, um öffentliche Ein- und Ausgaben ohne Modell- oder Werkzeugaufrufe zu prüfen. **Serverkonfiguration** zeigt, wie der Server die Werkzeuge erhält. In **Chat** finden Sie das Gespräch und Ihren Entwurf wieder.

Bei OpenRouter und Vercel AI Gateway werden Gespräch und Ergebnisse direkt an den Anbieter gesendet. Eine Nachricht kann mehrere kostenpflichtige Aufrufe auslösen. Verwenden Sie Beispieldaten und einen temporären Schlüssel mit Ausgabenlimit.

## Chat und MCP offline testen

Fragen Sie im Chat und über MCP nach einem Tisch für vier Personen heute Abend. Beide rufen dieselbe Suche je einmal auf. Wählen Sie eines der SDKs. Das Modell folgt einem Skript und benötigt keinen API-Schlüssel.

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 68ece5524c6bd95062dfa792d58ed1ec4c67f9af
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
| Tools | [TypeScript · Tools](/docs/typescript-tools) | [Python · Tools](/docs/python-tools) |
| Modellanbieter | [TypeScript · Modellanbieter](/docs/typescript-providers) | [Python · Modellanbieter](/docs/python-providers) |
| MCP-Server | [TypeScript · MCP-Server](/docs/typescript-mcp) | [Python · MCP-Server](/docs/python-mcp) |
| Gespräche | [TypeScript · Gespräche](/docs/typescript-conversations) | [Python · Gespräche](/docs/python-conversations) |
| Freigabe und Wiederherstellung | [TypeScript · Freigabe und Wiederherstellung](/docs/typescript-confirmation) | [Python · Freigabe und Wiederherstellung](/docs/python-confirmation) |
| Beispiele | [TypeScript · Beispiele](/docs/typescript-examples) | [Python · Beispiele](/docs/python-examples) |
| API-Referenz | [TypeScript · API-Referenz](/docs/typescript-api) | [Python · API-Referenz](/docs/python-api) |

Gemeinsame Konzepte · [Architektur](/docs/architecture) · [Tool-Vertrag](/docs/tool-contract)

### TypeScript SDK

- **Modellanbieter** · [Chat Completions](/docs/typescript-providers-chat-completions) · [Workers AI](/docs/typescript-providers-cloudflare) · [OpenRouter](/docs/typescript-providers-openrouter) · [Vercel AI SDK](/docs/typescript-providers-vercel)
- **Eingaben und Kontext** · [Anhänge](/docs/typescript-client-input) · [Kontext](/docs/typescript-context) · [Strukturierte Ausgabe](/docs/typescript-structured) · [HTTP](/docs/typescript-http)
- **Ausführung** · [Ausführung](/docs/typescript-execution) · [Aufruf](/docs/typescript-invocation) · [Speicher](/docs/typescript-store-recipes) · [Nutzung](/docs/typescript-usage) · [Tool-Migration](/docs/typescript-tool-migration)
- **UI** · [Bildschirmintegration](/docs/typescript-screen) · [Headless UI](/docs/typescript-headless-ui) · [Restaurantbeispiel](/docs/typescript-restaurant)
