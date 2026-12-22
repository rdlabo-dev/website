---
title: "入出力 · TypeScript"
sourceRevision: 7260503c522f8342a4abdd8ea494845feb289206154218921b10fb5d39d2e2ff
---

1 ターン分の `files` または `output` を、`agent.run` または `thread.run` に渡します。以下の例では[設定済みのエージェント](agent.md)を使います。

## 画像を送信する

アプリから JPEG のバイト列を渡します。画像を受け取れるモデルを選んでください。

```ts
await agent.run('How many seats are in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }],
})
```

## 複数のファイルを送信する

画像、音声、文書を順番にまとめて渡します。`File`、型付きの `Blob`、または `{ mediaType, data: Uint8Array, filename? }` を使います。

```ts
await agent.run('Compare the two recordings with the agenda.', {
  files: [firstRecording, secondRecording, agendaPdf],
})
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。添付ファイルがあるときに AI SDK が未対応機能の警告を出した場合は、ファイルが欠落している可能性があるためターンを停止します。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

## 型付き応答を要求する

この例では `npm install zod@^4.5.4` で Zod をインストールしてください。

`output` で最終回答の形式を指定します。ツールの出力スキーマはサービスが返すデータに適用されます。幅広いモデルに対応するには、すべてのフィールドを必須にして追加のプロパティを禁止します。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

`files` と `output` は併用できます。回答を使う前に中断の有無を確認します。回答が無効な場合は残り予算内で回答だけを 1 回再試行し、無効な回答は保存しません。形式が正しくても内容が事実と合っているとは限りません。処理記録はサービスから直接返り、再生成は発生しません。
