---
title: "入出力 · TypeScript"
sourceRevision: 77662a8d99e3d20ac1661704e002f9db04cc605bb9e39a6e66833c374a8c65ef
---

1 ターン分の `files` または `output` を `agent.run` に渡します。この例では[設定済みのエージェント](agent.md)を使います。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

ファイルは `File`、型を指定した `Blob`、または以下のフィールドを持つオブジェクトとして順に渡します。ここで `photoBytes` は JPEG データ、`menuPdf` は PDF ファイルです。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `mediaType` | string | はい | — | MIME タイプ。 |
| `data` | Uint8Array | はい | — | ファイルの内容。 |
| `filename` | string | いいえ | ファイルの場合は `File.name` | 指定する場合は空白以外の文字を含めます。 |

```ts
await agent.run('Which dish on the menu is in this photo?', {
  files: [{ mediaType: 'image/jpeg', data: photoBytes }, menuPdf],
})
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。添付ファイルがあるときに AI SDK が未対応機能の警告を出した場合は、ファイルが欠落している可能性があるためターンを停止します。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

<a id="request-a-typed-reply"></a>

## output

この例では `npm install zod` で Zod をインストールしてください。

最終回答の形式を指定するには、`output` にオブジェクトスキーマを使います。SDK は生成前に JSON Schema の型を確認します。ツールの出力スキーマはサービスが返すデータに適用されます。幅広いモデルに対応するには、すべてのフィールドを必須とし、追加のフィールドを禁止します。

```ts
import { z } from 'zod'

const answer = await agent.run('Count the seats at two tables of four.', {
  output: z.strictObject({ count: z.int() }),
})
if (answer.status === 'completed') console.log(answer.output.count)
```

`files` と `output` は併用できます。回答を使う前に承認待ちの有無を確認します。不正な回答の場合、残りの予算内で回答だけを 1 回再生成します。不正な回答は保存されません。形式が正しくても内容の正確さは保証されません。処理記録は再生成を挟まずサービスから直接返ります。
