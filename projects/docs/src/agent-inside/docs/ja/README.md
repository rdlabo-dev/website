---
title: "Agent Inside ドキュメント"
sourceRevision: 4f5e7c4feb6098828d18e4af510b5a8128229cd8a6745a209dd1fba1c78e385f
---

## 基本概念

- [開発の背景](concepts/motivation.md)
- [1 つのツール、3 つの使い方](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [標準規格](concepts/standards.md)
- [ベンチマーク](concepts/benchmarks.md)

<a id="shared-guides"></a>

## 共通ガイド

- [コンテキストと履歴](guides/context.md)
  - [ページ分割](guides/context.md#paging)
  - [呼び出しの監視](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[承認](guides/approval.md)
- [復旧](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[HTTP 経由のチャット](guides/http.md)
- [MCP の認可](guides/authorization.md)

<a id="guides-by-language"></a>
<a id="api"></a>
<a id="models-and-structured-output"></a>

<a id="sdk-guides"></a>

## TypeScript

- [ツール](typescript/README.md)
- [エージェント](typescript/agent.md)
- [モデル](typescript/models.md)
- [入出力](typescript/inputs.md)
- [承認](typescript/approval.md)
- [MCP サーバー](typescript/mcp.md)

## Python

- [ツール](python/README.md)
- [エージェント](python/agent.md)
- [モデル](python/models.md)
- [入出力](python/inputs.md)
- [承認](python/approval.md)
- [MCP サーバー](python/mcp.md)

## 使用例

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [TypeScript での予約](../test/booking.ts)
- [Python での予約](../test/booking.py)
- [NestJS と PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

<a id="sdk-reference"></a>

## API リファレンス

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## 0.3 への移行

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
