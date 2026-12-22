---
title: "入出力 · Python"
sourceRevision: 340a9c73ac0c32d13ca92414026ca7e7295bf1835785426368f7e32d24d77b8e
---

1 ターン分の `files` または `output` を `agent.run` または `thread.run` に渡します。[チャットの例](agent.md)では、最初の `agent.run` 呼び出しとその出力処理を `async with AsyncOpenAI() as client:` の中で置き換えます。各呼び出しの完了を待つ間はクライアントを開いたままにします。

<a id="send-an-image"></a>
<a id="send-multiple-files"></a>

## files

ファイルを 1 つ以上、順番に渡します。各 MIME タイプとバイト列をペアにします。ファイル名を指定するには、`("application/pdf", menu_pdf, "menu.pdf")` のように空白以外の文字を含む文字列を 3 番目の要素として追加します。独自のアダプターも同じ 2 要素または 3 要素を受け取ります。Chat Completions は PDF にファイル名を使います。Google には表示名として渡されます。

```python
await agent.run("Which dish on the menu is in this photo?", files=[
    ("image/jpeg", photo_bytes), ("application/pdf", menu_pdf)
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
if answer.output is not None:
    print(answer.output.count)
```

`files` と `output` は併用できます。回答を使う前に中断の有無を確認します。回答が無効な場合は残り予算内で回答だけを 1 回再試行し、無効な回答は保存しません。形式が正しくても内容が事実と合っているとは限りません。処理記録はサービスから直接返り、再生成は発生しません。
