---
title: はじめに
---

## Playground

上の **Playground** から、ブラウザーで TypeScript と Python を試せます。まずは **モックモデル** を選びます。インストールも API キーも不要です。Python は初回に実行環境をダウンロードします。SDK やデモを切り替えると新しい会話が始まります。

**Restaurant** で空席を、**Inventory** で在庫を確認できます。**Shared** では同じ権限で使えるツールを比較できます。**Walkthrough** → **プレビュー** の順に選ぶと、取り置き後の在庫が 12 本から 11 本になることを確認できます。**取り置き** を選ぶと確認を求められ、変更は保存されません。PC では仕切りをドラッグするか、仕切りにフォーカスして矢印キーで表示領域を調整できます。Enter キーで元の位置に戻せます。**Inspector** でツール呼び出しとレビューの判断を確認できます。**Chat** から **MCP** に切り替えると、モデルやツールを呼び出さずに公開される入出力を確認できます。**サーバー設定** でサーバーにツールを渡すコードを確認できます。**Chat** に戻ると会話と下書きが復元されます。

OpenRouter と Vercel AI Gateway では、会話やツールの結果をプロバイダーに直接送ります。1 回の送信で複数回の課金が発生することがあります。サンプルデータと利用上限を設定した一時キーを使ってください。

## チャットと MCP をオフラインで試す

「今夜、4 人で入れますか？」とチャットと MCP で尋ねます。どちらも同じ空席検索を 1 回呼び出します。好きな SDK を選んでください。モデルの応答はスクリプトで制御するので、API キーは不要です。

```sh
git clone https://github.com/rdlabo-dev/agent-inside.git
cd agent-inside
git checkout --detach b2cd0370bc8f2565cf1fe84f128f35be3dde54b9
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
| ツール | [TypeScript · ツール](/docs/typescript-tools) | [Python · ツール](/docs/python-tools) |
| モデルプロバイダー | [TypeScript · モデルプロバイダー](/docs/typescript-providers) | [Python · モデルプロバイダー](/docs/python-providers) |
| MCP サーバー | [TypeScript · MCP サーバー](/docs/typescript-mcp) | [Python · MCP サーバー](/docs/python-mcp) |
| 会話 | [TypeScript · 会話](/docs/typescript-conversations) | [Python · 会話](/docs/python-conversations) |
| 承認と復旧 | [TypeScript · 承認と復旧](/docs/typescript-confirmation) | [Python · 承認と復旧](/docs/python-confirmation) |
| 実行例 | [TypeScript · 実行例](/docs/typescript-examples) | [Python · 実行例](/docs/python-examples) |
| API リファレンス | [TypeScript · API リファレンス](/docs/typescript-api) | [Python · API リファレンス](/docs/python-api) |

共通の仕組み · [アーキテクチャ](/docs/architecture) · [ツール仕様](/docs/tool-contract)

### TypeScript SDK

- **モデルプロバイダー** · [Chat Completions](/docs/typescript-providers-chat-completions) · [Workers AI](/docs/typescript-providers-cloudflare) · [OpenRouter](/docs/typescript-providers-openrouter) · [Vercel AI SDK](/docs/typescript-providers-vercel)
- **入力とコンテキスト** · [添付ファイル](/docs/typescript-client-input) · [コンテキスト](/docs/typescript-context) · [構造化出力](/docs/typescript-structured) · [HTTP](/docs/typescript-http)
- **実行** · [実行](/docs/typescript-execution) · [呼び出し](/docs/typescript-invocation) · [ストレージ](/docs/typescript-store-recipes) · [使用量](/docs/typescript-usage) · [ツールの移行](/docs/typescript-tool-migration)
- **UI** · [画面連携](/docs/typescript-screen) · [Headless UI](/docs/typescript-headless-ui) · [レストランの例](/docs/typescript-restaurant)
