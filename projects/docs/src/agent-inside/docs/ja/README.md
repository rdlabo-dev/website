---
title: "Agent Inside 開発者ガイド"
sourceRevision: 7a9be0cc97c8563ee072e6a5e30cd41ea0d888641d20ba2df791c85ed2df603d
---

このガイドでは 0.3 の API を解説します。まずは既存の検索処理を 1 つ選び、アプリ内、チャット、MCP で使ってみましょう。

[Playground を開き](https://docs.rdlabo.dev/projects/agent-inside/playground/)、**Restaurant** で **5 人** を選択します。空き時間は 20 時だけになります。**MCP** に切り替えると、ツールが公開する入力と出力を確認できます。

## 言語別ガイド

| 目的 | TypeScript | Python |
| --- | --- | --- |
| 料金を計算する | [はじめに](typescript/README.md) | [はじめに](python/README.md) |
| 質問する | [チャット](typescript/README.md#ask-in-chat) | [チャット](python/README.md#ask-in-chat) |
| 変更内容をプレビューして承認する | [予約の例](typescript/drafts.md) | [予約の例](python/drafts.md) |
| 0.2 からアップグレードする | [移行ガイド](typescript/migration.md) | [移行ガイド](python/migration.md) |

## モデルと構造化出力

[TypeScript](typescript/models.md) または [Python](python/models.md) で、モデルを選択したり、ファイルを送信したり、型付きの応答を要求したりできます。

## MCP と認可

[TypeScript](typescript/mcp.md) または [Python](python/mcp.md) で、選択したツールを公開し、呼び出し元を検証します。

## 会話を続ける

単発のリクエスト、アプリの既存履歴、インスタンス間で共有するスレッドなど、用途に応じて[会話の保持期間を選びます](concepts/agent-loop.md#choose-a-conversation-lifetime)。

## 基本概念

- [ツール](concepts/tools.md) — 呼び出し元には何が見え、何ができますか。
- [エージェントループ](concepts/agent-loop.md) — 質問からツールの呼び出しまで、どのように処理が進みますか。
- [承認](concepts/approval.md) — 利用者はどの条件に同意しましたか。
- [復旧](concepts/recovery.md) — 応答が失われたとき、予約は変更されたのでしょうか。
