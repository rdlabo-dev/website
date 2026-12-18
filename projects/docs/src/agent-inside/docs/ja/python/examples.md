---
title: "実行例"
sourceRevision: fa3ca7bea217bdbcf661833407f2b09623d92d00723257b6f50c4f80e8723ebf
---

在庫検索と復旧の例は [基本インストール](README.md)で動作します。チャットと MCP を併用する場合は [MCP の追加依存関係](mcp.md)をインストールします。在庫画面の例では `python -m pip install starlette httpx2` を実行してください。どの例もスクリプトで応答を制御するため、API キーは不要です。

| 試したいこと | リポジトリのルートで実行 | 確認する内容 |
| --- | --- | --- |
| [チャットと MCP](../../examples/python/shared.py) | `python -I examples/python/shared.py` | 公開されている営業時間を読み取り、プロンプトを取得し、チャットと MCP のどちらも 19 時または 20 時を返すことを確認します。 |
| [永続スレッド](../../examples/python/thread.py) | `python -I examples/python/thread.py` | 接続障害の後に SQLite を開き直します。次のターンでも 4 席という条件を覚えています。 |
| [在庫](../../examples/python/inventory.py) | `python -I examples/python/inventory.py` | 2 回の読み取りで赤 12 本、白 4 本が返ります。 |
| [在庫画面](../../examples/python/screen.py) | `python -I examples/python/screen.py` | 認証済みの店舗について JSON と SSE が同じカードを返します。Starlette と httpx2 が必要です。 |
| [復旧](../../examples/python/recovery.py) | `python -I examples/python/recovery.py` | 再起動後、失われた応答を復元します。SQLite に予約が 1 件あります。 |

## 検索処理を確認する

在庫のテストデータで赤の在庫数を変更し、例を再実行します。型付き関数がデータベースに本数を問い合わせます。スクリプトで制御するプロバイダーが SKU を選択し、結果を整形します。

## 復旧処理を確認する

予約がコミットされた後、ハンドラーがエラーを送出します。再起動後、ジャーナルは同一 ID の別のリクエストを拒否します。元のリクエストに対しては、モデルを呼び出さずに処理結果の記録を読み、`Reserved red.` を表示します。

この例では、スクリプトで用意したリクエストを常に承認します。実際の利用者に判断を求める場合は、[承認をプレビューに紐付けます](confirmation.md)。
