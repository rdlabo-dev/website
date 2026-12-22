---
title: "入出力 · Python"
sourceRevision: 9993bfe9527e32f44ea4095dba4b1d85b1a77175bc9a85fcfb8c01a4b1d2fe98
---

1 ターン分の `files` または `output` を、`agent.run` または `thread.run` に渡します。以下の例では[設定済みのエージェント](agent.md)を使います。

## 画像を送信する

アプリから JPEG のバイト列を渡します。画像を受け取れるモデルを選んでください。

```python
await agent.run("How many seats are in this photo?", files=[("image/jpeg", photo_bytes)])
```

## 複数のファイルを送信する

画像、音声、文書を順番にまとめて渡します。MIME タイプとバイト列のペアを使います。

```python
await agent.run("Compare the two recordings with the agenda.", files=[
    ("audio/wav", first), ("audio/mpeg", second), ("application/pdf", agenda)
])
```

SDK を呼ぶ前に、アプリ側でファイル数、サイズ、許可する内容を制限します。モデルとレビュアーがすべての形式に対応していることを確認してください。Chat Completions アダプターは画像、WAV、MP3、PDF を送信します。Google アダプターはリクエストにバイト列を埋め込みます。プロバイダーの制限も引き続き適用されます。

このターンの生成とレビューでは、推論のたびにファイルが渡されます。スレッドに保存される会話には、ファイルから推測した情報が含まれることがあります。添付ファイル自体は保存されません。必要に応じて改めて渡してください。JSON のチャットエンドポイントはテキストのみ受け付けます。

## 型付き応答を要求する

`output` で最終回答の形式を指定します。ツールの出力スキーマはサービスが返すデータに適用されます。幅広いモデルに対応するには、すべてのフィールドを必須にして追加のプロパティを禁止します。

```python
from pydantic import BaseModel, ConfigDict

class Seats(BaseModel):
    model_config = ConfigDict(extra="forbid")
    count: int

answer = await agent.run("Count the seats at two tables of four.", output=Seats)
if answer.output is not None:
    print(answer.output.count)
```

`files` と `output` は併用できます。回答を使う前に中断の有無を確認します。回答が無効な場合は残り予算内で回答だけを 1 回再試行し、無効な回答は保存しません。形式が正しくても内容が事実と合っているとは限りません。処理記録はサービスから直接返り、再生成は発生しません。
