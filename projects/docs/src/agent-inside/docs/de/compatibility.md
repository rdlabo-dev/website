---
title: "Kompatibilität in 1.x"
sourceRevision: c38defcb569a5ff9014dee617811e2dcba60774ad6928d9d50cb6095c863915a
---

Ab Version 1.0 beheben Patch-Releases Fehler und Minor-Releases können abwärtskompatible Funktionen hinzufügen. Bestehende Aufrufer, die die dokumentierte API verwenden, sollten nach einem Upgrade weiterhin funktionieren. Ein Major-Release mit Migrationsanleitung ist erforderlich, um einen Export zu entfernen, ein neues Argument verpflichtend zu machen, eine Standardeinstellung für Freigaben zu ändern oder einen geschlossenen Union-Typ für Ergebnisse oder Ereignisse um einen Fall zu erweitern. Nach einer Fehlerbehebung kann das SDK Anfragen ablehnen, die bereits gegen dokumentierte Validierungs- oder Berechtigungsregeln verstoßen haben.

## Öffentliche Importe

Die Referenzen für [TypeScript](reference/typescript.md) und [Python](reference/python.md) führen die öffentlichen Signaturen und Typen auf.

| TypeScript-Import | Exporte zur Laufzeit |
| --- | --- |
| `@agent-inside/core` | `createAgent`, `tool`, `memoryStorage`, `durableStorage`, `webStorage`, `AgentError`, `VersionConflictError` |
| `@agent-inside/core/cloudflare` | `workersProvider` |
| `@agent-inside/core/redis` | `redisStorage` |
| `@agent-inside/mcp` | `createMcpServer` |
| `@agent-inside/auth` | `protectMcp` |

| Python-Import aus `agent-inside` | Öffentliche Namen |
| --- | --- |
| `agent_inside` | Namen in `agent_inside.__all__`, darunter `Agent` und `tool` |
| `agent_inside.providers` | `chat`, `create_openai`, `create_google` |
| `agent_inside.redis` | `redis_storage` |
| `agent_inside.mcp` | `create_mcp_server`, `register_tools` |

Interne Module, generierte Dateipfade und native Bindings können sich von Version zu Version ändern. Prüfen Sie die [Kompatibilität der Abhängigkeiten](dependencies.md), bevor Sie ein Anbieter- oder MCP-SDK aktualisieren.

## Welche Fälle Aufrufer vollständig abdecken können

In beiden SDKs ist die Menge der möglichen Werte für `Result.status`, `StreamEvent.type`, `ProgressStage`, `AgentError.reason` und `AgentError.limitReason` (in Python `limit_reason`) abgeschlossen. Das Hinzufügen, Entfernen oder Umbenennen eines Falls erfordert ein Major-Release. Ein Minor-Release kann `Usage` oder eine HTTP-Antwort um optionale Metadaten erweitern. Verarbeiten Sie die vorhandenen Felder wie bisher und ignorieren Sie unbekannte Metadaten.

Für die Diagnose bleiben in 1.x die veröffentlichten Werte von `classification` und `compressionOutcome` stabil. Die internen Strategien für Routing und Komprimierung können sich ändern.

## Toolparameter in Python

Benötigt ein Tool den Kontext des Hosts, deklarieren Sie `context` als reinen Schlüsselwortparameter. Bei einem Lesezugriff können andere Namen wie `revision`, `action_id` und `storage` als fachliche Eingaben dienen. Ein direkter Lesezugriff ignoriert das vom Aufrufer übergebene Argument `storage` nur dann, wenn die Funktion keinen Parameter dieses Namens hat.

Deklarieren Sie für eine bei einem Agenten registrierte Aktion sowohl `revision` als auch `action_id` als reine Schlüsselwortparameter oder lassen Sie beide weg. Das SDK schließt diese Parameter und `context` vom Eingabeschema der Aktion aus. Der Dekorator reserviert `preview`, `storage`, `version`, `approval_timeout_ms`, `action`, `hash`, `expected_version`, `approve` und `reject`. Um einen bestehenden Namen für fachliche Eingaben zu reservieren oder in einen Hostparameter umzuwandeln, ist ein Major-Release erforderlich.

## Was bei einem Upgrade erhalten bleibt

- **Speicher.** Ein neueres 1.x-SDK kann Threads aus früheren 1.x-Versionen laden, wenn der authentifizierte Zugriffsbereich, der Toolvertrag und die Vertragsversion gleich bleiben. Bewahren Sie den internen Thread-Zustand unverändert auf und implementieren Sie atomare Versionsprüfungen in `ThreadStorage.save`. Über die Thread-Version lassen sich gleichzeitige Schreibzugriffe erkennen. Die App legt die Vertragsversion unabhängig von der SDK-Version fest. Lesen Sie vor Änderungen an Tools oder einem Rollback die Anleitung zur [Migration gespeicherter Threads](migration.md).
- **HTTP.** Verwenden Sie weiterhin die dokumentierten [Anfragen, Statuscodes und Antwortfelder](reference/http.md). Akzeptieren Sie zusätzliche optionale Antwortfelder. Steuern Sie den Programmablauf anhand strukturierter Statuswerte und [Fehlergründe](reference/errors.md). Meldungstexte können sich ändern.
- **Streaming.** Behandeln Sie `text` als vorläufig und löschen Sie den Text bei `reset`. Warten Sie auf das Ergebnis des SDK-Streams, um die endgültige Antwort und den Verbrauch der Runde zu erhalten. Verarbeiten Sie bei HTTP beide möglichen SSE-Abschlussereignisse (`result` und `error`). Keines davon enthält Verbrauchsdaten. Die Aufteilung in Blöcke, der zeitliche Ablauf und die Modellausgabe können variieren.
- **MCP.** Für eine ausgehandelte Protokollversion behält das SDK die Sichtbarkeitsprüfungen für Tools, die Zuordnung von Abfrageergebnissen und die Kontrolle des Hosts über Freigaben bei. Erfolgreiche Aktionsantworten enthalten `status` und `text`. Der Host authentifiziert weiterhin die Aufrufer und setzt beim Übernehmen von Änderungen die Zugriffsregeln durch. Siehe die Serververträge für [TypeScript](reference/typescript-mcp.md) und [Python](reference/python-mcp.md).
