---
title: はじめに
---

## チャットと MCP をオフラインで試す

「今夜、4 人で入れますか？」とチャットと MCP で尋ねます。どちらも同じ空席検索を 1 回呼び出します。好きな SDK を選んでください。モデルの応答はスクリプトで制御するので、API キーは不要です。

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach 53cc4a556f5aadfcffd7ca4561cdaab699c7591a
```

リポジトリのルートで実行します。

### TypeScript

Node.js 22+ · npm

```sh
npm ci
node examples/typescript/tables.mjs
```

### Python

CPython 3.12+ · Linux (x86_64, arm64), macOS arm64, Windows x86_64

```sh
# Rust をインストールし、リポジトリのルートで実行
python -m pip install './sdk/python[chat,mcp]'
python -I examples/python/shared.py
```

どちらの SDK でも次の時間が表示されます。

```text
Chat: 7 pm or 8 pm
MCP: 7 pm or 8 pm
```

## 実際のモデルに接続する

[TypeScript](/docs/typescript) · [Python](/docs/python) · [SDK の違い](/docs/sdk-differences)

## 見積もりから予約変更まで

2 人で 11,500 円の予約に対し、4 人なら 19,500 円と見積もっても、フォームに 3 人と下書きしても、予約は変わりません。3 人で 15,500 円の変更を確定するときはプレビューを再確認し、条件が変わっていれば改めて承認を求めます。権限と予約のバージョンを確認し、一意の操作 ID で処理結果と変更を同一トランザクションに保存して、再試行時の二重更新を防ぎます。

[開発ガイド](/docs/developer-guide)

## 関連ガイド

| トピック | TypeScript | Python |
| --- | --- | --- |
| ツール | [TypeScript · ツール](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tools.md) | [Python · ツール](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/tools.md) |
| モデルプロバイダー | [TypeScript · モデルプロバイダー](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/README.md) | [Python · モデルプロバイダー](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/providers/README.md) |
| MCP サーバー | [TypeScript · MCP サーバー](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/mcp.md) | [Python · MCP サーバー](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/mcp.md) |
| 会話 | [TypeScript · 会話](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/conversations.md) | [Python · 会話](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/conversations.md) |
| 承認と復旧 | [TypeScript · 承認と復旧](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/confirmation.md) | [Python · 承認と復旧](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/confirmation.md) |
| 実行例 | [TypeScript · 実行例](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/examples.md) | [Python · 実行例](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/examples.md) |
| API リファレンス | [TypeScript · API リファレンス](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/api.md) | [Python · API リファレンス](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/python/api.md) |

共通の仕組み · [アーキテクチャ](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/architecture.md) · [ツール仕様](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/tool-contract.md)

### TypeScript SDK

- **モデルプロバイダー** · [Chat Completions](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/chat-completions.md) · [Workers AI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/cloudflare.md) · [OpenRouter](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/openrouter.md) · [Vercel AI SDK](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/providers/vercel.md)
- **入力とコンテキスト** · [添付ファイル](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/client-input.md) · [コンテキスト](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/context.md) · [構造化出力](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/structured.md) · [HTTP](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/http.md)
- **実行** · [実行](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/execution.md) · [呼び出し](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/invocation.md) · [ストレージ](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/store-recipes.md) · [使用量](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/usage.md) · [ツールの移行](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/tool-migration.md)
- **UI** · [画面連携](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/screen.md) · [Headless UI](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/headless-ui.md) · [レストランの例](https://github.com/rdlabo-dev/agent-inside/blob/53cc4a556f5aadfcffd7ca4561cdaab699c7591a/docs/typescript/restaurant.md)
