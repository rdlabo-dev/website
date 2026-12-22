---
title: "Agent Inside ドキュメント"
sourceRevision: e8ec373e65d25127d98b41e16a57a4b3f3a12c6b98d05b97d275cfcc3c31c6dd
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) · [TypeScript クイックスタート](typescript/README.md) · [Python クイックスタート](python/README.md)

## 基本概念

[開発の背景](concepts/motivation.md) · [1 つのツール、3 つの使い方](concepts/tools.md) · [Agent Harness](concepts/agent-loop.md) · [標準規格](concepts/standards.md) · [ベンチマーク](concepts/benchmarks.md)

## API

| | TypeScript | Python |
| --- | --- | --- |
| ツール | [`tool`](typescript/README.md) | [`@tool`](python/README.md) |
| エージェント | [`createAgent`](typescript/agent.md) | [`Agent`](python/agent.md) |
| MCP サーバー | [`createMcpServer`](typescript/mcp.md) | [`create_mcp_server`](python/mcp.md) |

<a id="guides-by-language"></a>

## ガイド

### モデルと構造化出力

- モデル — [TypeScript](typescript/models.md) · [Python](python/models.md)
- [コンテキスト](guides/context.md)
- 入出力 — [TypeScript](typescript/inputs.md) · [Python](python/inputs.md)

### 承認と復旧

- [承認の仕組み](concepts/approval.md) · [TypeScript で実装](typescript/drafts.md) · [Python で実装](python/drafts.md)
- [復旧](concepts/recovery.md)

<a id="http"></a>
<a id="mcp-and-authorization"></a>

### HTTP と MCP

[チャットのリクエストと応答](guides/http.md) · [MCP の認可](guides/authorization.md)

## SDK リファレンス

[TypeScript](api/README.md) · [Python](api/python.md)

## サンプル

[TypeScript での予約](../test/booking.ts) · [Python での予約](../test/booking.py) · [NestJS と PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 0.3 へのアップグレード

[TypeScript の移行](typescript/migration.md) · [Python の移行](python/migration.md)
