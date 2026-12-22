---
title: "Agent Inside"
sourceRevision: 6e5ddff43e0d1c155b948c4ceaff74c3545743d0f909683ae1b7ce1cc30f708d
---

ツールを一度定義すれば、アプリから直接呼び出したり、チャットで使ったり、MCP で公開したりできます。[Playground で試す](https://docs.rdlabo.dev/projects/agent-inside/playground/)。

## 基本概念

[開発の背景](concepts/motivation.md) · [Agent Harness](concepts/agent-loop.md) · [標準規格](concepts/standards.md) · [ベンチマーク](concepts/benchmarks.md)

## API

| API | TypeScript | Python |
| --- | --- | --- |
| ツール | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| エージェント | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| MCP サーバー | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

## 言語別ガイド

### モデルと構造化出力

[TypeScript](typescript/models.md) · [Python](python/models.md)

### 承認と復旧

[ホストが保証すること](concepts/approval.md) · [復旧](concepts/recovery.md) · [TypeScript](typescript/drafts.md) · [Python](python/drafts.md)

### HTTP

[Fetch と ASGI のハンドラー](guides/http.md)

### MCP と認可

[TypeScript と Python での OAuth 検証](guides/authorization.md)

## API リファレンス

[TypeScript](api/README.md) · [Python](api/python.md)

## サンプル

[TypeScript での予約](../test/booking.ts) · [Python での予約](../test/booking.py) · [NestJS と PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 0.3 へのアップグレード

[TypeScript](typescript/migration.md) · [Python](python/migration.md)
