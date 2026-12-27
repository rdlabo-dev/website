---
title: "Kompatibilität der Abhängigkeiten"
sourceRevision: b18e1e46aeb5325de38ff858ab7d1e6453f8066f2e63d5c8413ea72a57c59cae
---

Die Paketmanifeste legen die unterstützten Versionen fest. Das TypeScript-SDK bindet die Anbieterschnittstelle des AI SDK und den MCP-Server an feste Versionen. Für die optionale Peer-Abhängigkeit von OpenAI akzeptiert es `^4.0.141`. Für Python sind die Versionen von Pydantic und dem optionalen MCP-SDK fest vorgegeben.

Führen Sie nach `npm run setup` den Befehl `npm run test:packages` aus, um die in der CI verwendeten Versionen zu testen. Mit `npm run test:packages -- --updates` wiederholen Sie die Tests der installierten Pakete mit neueren Versionskandidaten innerhalb derselben Hauptversion. Der zweite Befehl überschreibt die Versionsvorgaben von npm und uv in einem temporären Testprojekt und gibt die tatsächlich aufgelösten Versionen aus. Beide Durchläufe benötigen für die Installation Zugriff auf die Paketregistries. Die Modellantworten für die Tests stehen offline zur Verfügung.

## Getestete Laufzeitumgebungen

Verwenden Sie Node.js 24 für die Prüfungen des installierten TypeScript-Pakets. Das NestJS-Beispiel läuft auch unter Node.js 26 mit PostgreSQL. Es testet eine einzelne Integration in dieser Umgebung. Daraus lässt sich weder eine Mindestversion für Node.js ableiten noch eine Testabdeckung für alle Browser und Edge-Laufzeitumgebungen.

Die veröffentlichten Python-Wheels mit stabiler ABI erfordern CPython 3.12 oder neuer. Der [Workflow für Wheels](../.github/workflows/wheels.yml) erstellt die Pakete mit 3.12, prüft 3.15 und verifiziert unter 3.14 die Installation veröffentlichter Pakete. Zielplattformen für die Wheels sind Linux mit glibc 2.17 oder neuer (x86-64 und arm64), macOS ab Version 11 (arm64) und Windows (x64). Diese Angaben beziehen sich auf die Pakete. Die CI läuft auf ausgewählten Host-Images und testet nicht jede Betriebssystem- oder Interpreterversion.

## Lokale Prüfung am 26. Dezember 2026

Die Kombination der Versionskandidaten bestand die Tests der installierten Pakete unter macOS auf arm64 mit Node.js 24.17.0 und Python 3.12.16. Dazu gehörten Typprüfungen, 27 gemeinsame Testfälle und 50 API-Testfälle je Sprache, MCP sowie die sprachübergreifende Wiederherstellung von Threads.

| Abhängigkeit | Ausgangsversion | Kandidat |
| --- | --- | --- |
| AI SDK | 7.1.15 | 7.1.20 |
| AI SDK provider | 4.0.43 | 4.0.43 |
| OpenAI-Adapter | 4.0.141 | 4.0.144 |
| Google-Adapter | 4.0.146 | 4.0.149 |
| Anthropic-Adapter | 4.0.125 | 4.0.128 |
| MCP-Client und -Server für TypeScript | 2.5.0 | 2.6.0 |
| MCP Python | 2.4.0 | 2.4.1 |
| Pydantic | 2.14.4 | 2.14.4 |

Die Prüfung erfasst eine einzige Kombination aufgelöster Versionen. Auch bei einem erfolgreichen Durchlauf bleiben die veröffentlichten Anforderungen unverändert. Prüfen Sie jede geänderte Abhängigkeit, bevor Sie die festgelegte Version aktualisieren.
