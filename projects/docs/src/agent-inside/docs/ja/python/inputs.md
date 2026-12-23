---
title: "入出力 · Python"
sourceRevision: bf65465766a762f6453ab516a7113f93a7ace759b4717b325974ff1b7091bc92
---

1 ターン分の `files` または `output` を `agent.run` に渡します。[チャットの例](agent.md)の `async with AsyncOpenAI() as client:` 内で、最初の `agent.run` 呼び出しとその結果を表示する部分を置き換えます。各呼び出しの完了を待つ間、クライアントは開いたままにします。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

[Attachment](../reference/python.md#attachment) 辞書を順番に並べたリストを渡します。カスタムプロバイダーにも同じフィールドが渡されます。Chat Completions は PDF にファイル名を使います。Google には表示名として渡されます。

| プロパティ | 型 | 必須 | 既定値 | 説明 |
| --- | --- | --- | --- | --- |
| `media_type` | string | はい | — | MIME タイプ。 |
| `data` | bytes | はい | — | ファイルの内容。 |
| `filename` | string | いいえ | なし | 指定する場合は空白以外の文字を含めます。 |

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    {"media_type": "image/jpeg", "data": photo_bytes},
    {"media_type": "application/pdf", "data": menu_pdf, "filename": "menu.pdf"},
])
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。Chat Completions アダプターは画像、WAV、MP3、PDF を送信します。Google アダプターはリクエストにバイト列を埋め込みます。プロバイダーの制限も引き続き適用されます。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

<a id="request-a-typed-reply"></a>

## output

`output` で最終回答の形式を指定します。ツールの出力スキーマはサービスが返すデータに適用されます。幅広いモデルに対応するには、すべてのフィールドを必須にして追加のプロパティを禁止します。

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if isinstance(answer.output, Seats):
    print(answer.output.count)
```

`files` と `output` は併用できます。回答を使う前に承認待ちの有無を確認します。不正な回答の場合、残りの予算内で回答だけを 1 回再生成します。不正な回答は保存されません。形式が正しくても内容の正確さは保証されません。処理記録は再生成を挟まずサービスから直接返ります。
