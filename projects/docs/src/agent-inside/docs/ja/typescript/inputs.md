---
title: "入出力 · TypeScript"
sourceRevision: a84fd69d6980aa4d56b7d587f46220269b912a07f24b228456f509c447e05dc2
---

1 ターン分の `files` または `output` を、`agent.run` または `thread.run` に渡します。以下の例では[設定済みのエージェント](agent.md)を使います。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

ファイルを 1 つ以上、順番に渡します。各要素には `File`、型を指定した `Blob`、または `{ mediaType, data: Uint8Array, filename? }` を使えます。`filename` または `File.name` を指定する場合は、空白以外の文字を含む文字列にします。ここでは `photoBytes` に JPEG が入っており、`menuPdf` は PDF ファイルです。

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。添付ファイルがあるときに AI SDK が未対応機能の警告を出した場合は、ファイルが欠落している可能性があるためターンを停止します。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

<a id="request-a-typed-reply"></a>

## output

この例では `npm install zod@^4.5.4` で Zod をインストールしてください。

最終回答の形式を指定するには、`output` にオブジェクトスキーマを使います。SDK は生成前に JSON Schema の型を確認します。ツールの出力スキーマはサービスが返すデータに適用されます。幅広いモデルに対応するには、すべてのフィールドを必須とし、追加のフィールドを禁止します。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.output) console.log(answer.output.count)
```

`files` と `output` は併用できます。回答を使う前に中断の有無を確認します。回答が無効な場合は残り予算内で回答だけを 1 回再試行し、無効な回答は保存しません。形式が正しくても内容が事実と合っているとは限りません。処理記録はサービスから直接返り、再生成は発生しません。
