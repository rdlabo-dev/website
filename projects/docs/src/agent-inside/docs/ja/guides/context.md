---
title: "コンテキスト"
sourceRevision: c861c96a708713b4e154806899913e1a3a99c2ae896c23c3a53bd925f33d35c1
---

利用者が West 店の画面を見ながら「何席ありますか？」と質問します。モデルには店舗名が必要です。ツールには認証済みの利用者の権限が必要です。

| フィールド | 渡す内容 | モデルとレビュアーに見えるか |
| --- | --- | --- |
| `context` | 現在の呼び出し元のサービスと権限 | ツールが返さない限り見えません |
| `ephemeral` | 選択中の店舗など、このターンの公開情報 | はい |
| `instructions` | 「日本円で見積もる」などの信頼できるルール | はい |
| `prior` | 過去の質問と回答のペア（`agent.run` 用） | はい |

## TypeScript

```ts
await agent.run('How many seats?', { context, ephemeral: { venue: 'West' } })
```

## Python

```python
await agent.run("How many seats?", context=context, ephemeral={"venue": "West"})
```

## 会話履歴

アプリで管理する履歴には `prior` を使います。例は `[["Dinner?", "How many guests?"]]` です。スレッドと [HTTP](http.md) はそれぞれ独自の履歴を管理します。`context`、`instructions`、`ephemeral` はサーバー側で `handle` を呼び出すときに設定します。

これらのフィールドは会話履歴として保存されません。ただし、モデルが参照した情報が回答や呼び出し案に含まれることがあります。

## 制限

画面データと過去の会話は合わせて 16 KiB 以内に収めます。指示を含むガイダンスはシリアライズ後に 64 KiB が上限です。ツール定義を含むモデルリクエスト全体も、ファイル添付前の時点で 64 KiB 以内に収める必要があります。
