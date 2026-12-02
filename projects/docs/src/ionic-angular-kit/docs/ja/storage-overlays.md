---
title: ストレージとオーバーレイ
headingAliases:
  "%E5%9E%8B%E4%BB%98%E3%81%8Dstorage": "%E5%9E%8B%E4%BB%98%E3%81%8D%E3%82%B9%E3%83%88%E3%83%AC%E3%83%BC%E3%82%B8"
  "%E5%9E%8B%E4%BB%98%E3%81%8Doverlay": "%E5%9E%8B%E4%BB%98%E3%81%8D%E3%82%AA%E3%83%BC%E3%83%90%E3%83%BC%E3%83%AC%E3%82%A4"
---

## 型付きストレージ

Ionic Storage のプロバイダーを一度登録します。`KitStorageService` は最初の利用時に初期化され、すべての公開メソッドがその完了を待ちます。サービスの生成直後に書き込んでもデータは失われません。

```ts
import { importProvidersFrom, type ApplicationConfig } from '@angular/core';
import { IonicStorageModule } from '@ionic/storage-angular';

export const appConfig: ApplicationConfig = {
  providers: [importProvidersFrom(IonicStorageModule.forRoot({ name: '__mydb' }))],
};
```

```ts
import { inject, Injectable } from '@angular/core';
import { KitStorageService } from '@rdlabo/ionic-angular-kit';

@Injectable({ providedIn: 'root' })
export class TokenStore {
  readonly #storage = inject(KitStorageService);

  async save(token: string): Promise<void> {
    await this.#storage.set('token', token);
  }

  get(): Promise<string | null> {
    return this.#storage.get<string>('token');
  }

  remove(): Promise<void> {
    return this.#storage.remove('token');
  }
}
```

指定したキーが存在しない場合、`get<T>()` は `null` を返します。`kitClearStoragePreservingKeys()` はアプリのデータを消去した後、直近のログイン用メールアドレスやテーマなど、指定したキーの値を復元します。

## 型付きオーバーレイ

`provideKitOverlay()` でアプリの表示文言を設定し、`KitOverlayController` を注入します。翻訳はアプリ側で指定できます。

```ts
provideKitOverlay({
  labels: {
    close: $localize`Close`,
    cancel: $localize`Cancel`,
  },
});
```

```ts
export class DetailPage {
  declare static readonly modalReturn: DetailResult;
  readonly item = input.required<Item>();
}

export const launchDetailPage = (overlay: KitOverlayController, props: { item: Item }): Promise<DetailResult | undefined> =>
  overlay.presentModal(DetailPage, props, { backdropDismiss: false });
```

コンポーネントに渡すプロパティの型は Angular の `input()` フィールドから、閉じたときの戻り値の型はコンポーネントの静的な `modalReturn` 宣言から推論されます。各モーダルやポップオーバーの近くに、Ionic のコントローラーを呼び出す型付きの起動関数を用意してください。

同じコントローラーで `presentPopover()`、`presentToast()`、`alertClose()`、`alertConfirm()` も利用できます。モーダルのオプションに `watchKeyboard: true` を指定すると、ネイティブのキーボードを表示している間はボトムシートが画面の高さまで広がります。
