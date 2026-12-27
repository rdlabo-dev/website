---
title: "Agent Inside ドキュメント"
sourceRevision: "42ef17c8ee77d4cdab3d01a8c37ac0dc29520a74b3ce88f8f964f2ca978b60be"
---

## クイックスタート

「今夜 4 人で入れますか？」に答える `tables` を一度定義し、アプリ、チャット、MCP で使います。

- [TypeScript で始める](typescript/README.md)
- [Python で始める](python/README.md)

## ガイド

- ツール — 既存の関数を再利用し、アクセスを制御する
  - [TypeScript](typescript/tools.md)
  - [Python](python/tools.md)
- エージェント — アプリにチャットを追加する
  - [TypeScript](typescript/agent.md)
  - [Python](python/agent.md)
- ストレージ — 会話を保存して再開する
  - [TypeScript](typescript/storage.md)
  - [Python](python/storage.md)
- 承認 — 保存前にユーザーが変更内容を確認できるようにする
  - [TypeScript](typescript/approval.md)
  - [Python](python/approval.md)
- MCP の認証と認可 — ユーザーを識別し、予約へのアクセス権を確認する
  - [TypeScript](typescript/authorization.md)
  - [Python](python/authorization.md)

## API リファレンス

### コア

- ツール
  - [TypeScript](reference/typescript-tools.md)
  - [Python](reference/python-tools.md)
- エージェント
  - [TypeScript](reference/typescript-agent.md)
  - [Python](reference/python-agent.md)
- ストレージ
  - [TypeScript](reference/typescript-storage.md)
  - [Python](reference/python-storage.md)
- 承認
  - [TypeScript](reference/typescript-approval.md)
  - [Python](reference/python-approval.md)
- 入出力
  - [TypeScript](reference/typescript-inputs.md)
  - [Python](reference/python-inputs.md)
- モデルとルーティング
  - [TypeScript](reference/typescript-models.md)
  - [Python](reference/python-models.md)
- [エラー](reference/errors.md#when-a-turn-stops)
- [コンテキストと制限](reference/context.md)
- [ログ記録](reference/logging.md)

### MCP

- サーバーの作成とツールの登録
  - [TypeScript](reference/typescript-mcp.md)
  - [Python](reference/python-mcp.md)
- OAuth の設定
  - [TypeScript](typescript/authorization.md#protect-the-mcp-server-with-oauth)
  - [Python](python/authorization.md#protect-the-mcp-server-with-oauth)

### HTTP

- [HTTP プロトコル](reference/http.md)

### アダプター

- モデルプロバイダー
  - [TypeScript](reference/typescript-model-providers.md)
  - [Python](reference/python-model-providers.md)
- ストレージアダプター
  - [TypeScript](reference/typescript-storage-adapters.md)
  - [Python](reference/python-storage-adapters.md)

### SDK リファレンス

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

## 使用例

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- 予約
  - [TypeScript](../examples/typescript/booking.mts)
  - [Python](../examples/python/booking.py)
- MCP サーバーとクライアント
  - [TypeScript](examples/typescript-mcp.md)
  - [Python](examples/python-mcp.md)
- [ブラウザーからのチャット](examples/http.md)
- ストレージ
  - SQLite
    - [TypeScript](examples/typescript-storage.md)
    - [Python](examples/python-storage.md)
  - [Redis と Valkey](../examples/storage/README.md#redis-and-valkey)
  - [Cloudflare Durable Objects](../examples/storage/README.md#cloudflare-durable-objects)
- [NestJS と PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 基本概念

- [Agent Inside を作った理由](concepts/motivation.md)
- [1 つのツール、3 つの使い方](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [標準規格](concepts/standards.md)
- [ベンチマーク](concepts/benchmarks.md)

## 移行ガイド

- [保存済みのスレッドを移行する](migration.md)
- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## 対応環境

- TypeScript
  - SDK は ES モジュール（ESM）形式で配布しています。
  - エージェントの実行には WebAssembly が必要です。
- Python
  - 標準の CPython 3.12 以降
  - ビルド済みの wheel
    - glibc 2.17 以降を搭載した Linux（x86-64 または arm64）
    - macOS 11 以降（arm64）
    - Windows（x86-64）
