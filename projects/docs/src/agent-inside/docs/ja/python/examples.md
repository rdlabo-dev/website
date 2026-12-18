---
title: "実行例"
sourceRevision: e510b765ef63f6031774d54c77718ceb2ca3310ca6456b387dd2df3383a5bd62
---

[Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) を開き、**Python** と **Mock model** を選びます。API キーは不要です。

**Restaurant** では自動的に 4 人分の空席を検索します。**5 guests** を選び、**Inspector → Model** で 2 回の呼び出しを比較してください。引数 `guests` が 4 から 5 に変わり、空席のある時間は 20 時だけになります。

## 2 つの読み取りを比較する

**Shared** で **Stock red**（在庫 12 本）と **Shortage red**（20 本まであと 8 本）を比較します。どちらの読み取りでも、同じスタッフ権限をシミュレートしています。**Chat** から **MCP** に切り替え、同じツールとその公開用の入出力を比較します。**Server setup** を選ぶと、サーバーがツールを受け取る仕組みを確認できます。Python では MCP リクエストを送らずに読み取りの定義をプレビューします。続ける前に **Chat** に戻ってください。

## 訂正の流れを確認する

**Walkthrough** を選びます。最初の質問では赤の在庫本数を尋ねます。**Reviewer** には、青を検索する提案が却下され、赤に訂正されたことが表示されます。**Events** では、在庫ツールの実行が 1 回だけだったことを確認できます。**Reserve** を選ぶと、変更を保存する前に処理が止まる様子を確認できます。

## 検索処理を確認する

**Inventory** で **Red**（12 本）、**Blue**（8 本）、**Rosé**（0 本）を比較します。Python 関数はあらかじめ決めた在庫数を読み取ります。実際のアプリでは、同じ型付き関数から在庫データベースに問い合わせることができます。

## 復旧処理を確認する

[SDK をインストール](README.md)してから、リポジトリのルートで `python -I examples/python/recovery.py` を実行します。[SQLite の例](../../examples/python/recovery.py)では、予約のコミット後に応答が失われる状況を再現します。再起動後、元の操作 ID をジャーナルで検索します。同じ ID を使った別のリクエストは拒否します。元のリクエストには、モデルの呼び出しや予約を繰り返さずに、保存済みの処理結果を返します。

承認とジャーナルの処理の流れは[承認と復旧](confirmation.md)を参照してください。

## ローカルで実行する

SDK をインストールし、リポジトリのルートで次のコマンドを実行します。

- [MCP の追加依存関係](mcp.md)をインストールしてから、`python -I examples/python/shared.py` で[チャットと MCP クライアントで 1 つの関数を共有](../../examples/python/shared.py)します。
- `python -I examples/python/thread.py` で[永続スレッドを開き直します](../../examples/python/thread.py)。
- `python -m pip install starlette httpx2` を実行してから、`python -I examples/python/screen.py` で [JSON と SSE を比較](../../examples/python/screen.py)します。
