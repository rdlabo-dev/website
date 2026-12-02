---
title: "存储与浮层"
sourceRevision: "85f32ffe2725385a47b97cde37216eb654bd283d4e8c7c5466ce73cdd18ed3bb"
---
## 类型安全的存储

只需一次性调用 Ionic 存储功能即可。`KitStorageService`会延迟初始化存储功能，所有公共操作都会等待该初始化完成后再进行。因此，在服务创建后立即进行的写入操作不会被丢弃。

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

当找不到某个键时，`get<T>()`会返回`null`。而`kitClearStoragePreservingKeys()`则会在恢复所选值（如最后一次认证信息或主题设置）的同时，清除应用中的相关数据。

## 类型安全的浮层

使用 `provideKitOverlay()` 函数来配置应用自有的标签，并注入 `KitOverlayController` 组件。该工具并未对本地化文本进行硬编码处理。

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

组件属性是从 Angular 的 `input()` 字段中推断出来的，而数据则来自组件的静态 `modalReturn` 声明。请在每个模态框或弹出窗口旁边放置一个类型化的启动器，而不是直接调用 Ionic 控制器。

同一个控制器还提供了`presentPopover()`、`presentToast()`、`alertClose()`和`alertConfirm()`这些方法。当原生键盘可见时，模态选项`watchKeyboard: true`会弹出一个底部弹窗。
