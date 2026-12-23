---
title: "Agent Inside ドキュメント"
sourceRevision: b22e1e4cfdf98ff50bce5888fea40911a61fad5c7297d7d73ecc9cf6948e49d5
---

<a id="guides-by-language"></a>
<a id="sdk-guides"></a>
<a id="api"></a>
<a id="typescript"></a>
<a id="python"></a>
<a id="models-and-structured-output"></a>

## アプリに合わせて始める

| 目的 | アプリで用意するもの | TypeScript | Python |
| --- | --- | --- | --- |
| 予約を変更し、承認処理を追加する | API キーもデータベースも不要 | [クイックスタート](typescript/README.md) | [クイックスタート](python/README.md) |
| ツールを定義して呼び出す | 関数、スキーマ、アクセス権の確認処理 | [ツール](typescript/tools.md) | [ツール](python/tools.md) |
| 質問する | モデルとそのモデルが使えるツール | [エージェント](typescript/agent.md) | [エージェント](python/agent.md) |
| プロバイダーに接続する | モデル ID とサーバー側の認証情報 | [モデル](typescript/models.md) | [モデル](python/models.md) |
| ファイルを添付する、または型付きの回答を求める | このターンで使うファイルまたは出力スキーマ | [入出力](typescript/inputs.md) | [入出力](python/inputs.md) |
| 会話を続ける | 呼び出し元に範囲を限定したストレージと返されたスレッド ID | [スレッド](typescript/agent.md#thread) | [スレッド](python/agent.md#thread) |
| 変更を確定する | プレビュー、書き込み処理、範囲を限定したストレージ、利用者の判断 | [承認](typescript/approval.md) | [承認](python/approval.md) |
| MCP でツールを公開する | 認証済みの呼び出し元と許可されたツール | [MCP](typescript/mcp.md) | [MCP](python/mcp.md) |

非公開のサービスや権限は[コンテキスト](guides/context.md)を通して渡します。書き込み後の応答が失われた場合は、再試行前に[保存済みの操作を確認](guides/recovery.md)してください。

## 基本概念

- [開発の背景](concepts/motivation.md)
- [1 つのツール、3 つの使い方](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [標準規格](concepts/standards.md)
- [ベンチマーク](concepts/benchmarks.md)

<a id="shared-guides"></a>

## ガイド

- [コンテキストと履歴](guides/context.md)
  - [ページ分割](guides/context.md#paging)
  - [呼び出しの監視](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[承認](guides/approval.md)
- [復旧](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[HTTP 経由のチャット](guides/http.md)
- [MCP の認可](guides/authorization.md)

## 使用例

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [TypeScript での予約](../test/booking.ts)
- [Python での予約](../test/booking.py)
- [NestJS と PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## 対応する実行環境

- **TypeScript** の例は Node.js 24 でテストしています。
- **Python** の wheel は Linux（glibc 2.17 以降、x86-64 または arm64）、macOS arm64、Windows x86-64 で標準の CPython 3.12 以降に対応しています。

<a id="sdk-reference"></a>

## API リファレンス

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## 移行ガイド

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
