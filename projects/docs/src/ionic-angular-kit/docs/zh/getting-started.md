---
title: "快速入门"
sourceRevision: "a94e05c74443cfc8ea6e072bf44de0b92e19f89efbcd45e46492e0f544e2a943"
---
# @rdlabo/ionic-angular-kit

`@rdlabo/ionic-angular-kit`为 Ionic Angular 应用提供了类型化的数据存储、类型化的界面组件，以及适用于 Ionic Signal Forms 的适配器。产品特定的界面、领域规则以及翻译内容则保留在客户端应用中。

```sh
npm install @rdlabo/ionic-angular-kit
```

## 首次尝试：保存偏好设置

在现有的 Ionic Angular 应用中，请将 Ionic Storage 的 provider 并入现有的应用配置，并保留其他 provider。

```ts
import { importProvidersFrom, type ApplicationConfig } from '@angular/core';
import { IonicStorageModule } from '@ionic/storage-angular';

export const appConfig: ApplicationConfig = {
  providers: [importProvidersFrom(IonicStorageModule.forRoot({ name: '__mydb' }))],
};
```

然后添加这个独立组件：

```ts
import { Component, inject, signal } from '@angular/core';
import { IonButton } from '@ionic/angular';
import { disableHandler, KitStorageService } from '@rdlabo/ionic-angular-kit';

@Component({
  selector: 'app-preferences-demo',
  imports: [IonButton],
  template: `<ion-button type="button" (click)="disableHandler($event, save())">Save preference</ion-button>
    <p>{{ result() }}</p>`,
})
export class PreferencesDemo {
  private readonly storage = inject(KitStorageService);
  readonly result = signal('');
  readonly disableHandler = disableHandler;

  async save(): Promise<void> {
    await this.storage.set('theme', 'dark');
    this.result.set((await this.storage.get<string>('theme')) ?? '');
  }
}
```

在现有页面渲染 `<app-preferences-demo>`（将 `PreferencesDemo` 添加到该独立页面的 `imports`）。点击“Save preference”（保存偏好设置）后，会显示 `dark`。`KitStorageService` 会自动初始化存储，无需手动初始化。

## 要求

| 软件包                                         | 支持的版本 |
| ----------------------------------------------- | ----------------- |
| Angular                                         | 21.x–22.x         |
| Ionic Angular                                   | 9.x               |
| RxJS                                            | 7.8.x             |
| Capacitor Core, App, Haptics, Keyboard, Network | 7.x–8.x           |
| iOS/iPadOS 部署目标系统                    | 16.4 及以上版本     |

核心包中声明了`@ionic/storage-angular`以及 Capacitor Core、App、Haptics、Keyboard 和 Network 这些依赖模块。即使应用仅使用核心包中的部分功能，也仍需安装与之兼容的版本。使用 `/offline` 功能的原生应用还必须额外安装并配置`@capacitor-community/sqlite`模块，该模块需要与 Capacitor 的主版本保持一致；该模块由应用自行管理，并非由工具包自动安装。

Firebase、社交登录、Live Update、Preferences、Status Bar、应用内评分以及打印和 PDF 功能所用的包都是可选的对等依赖。只需安装所选次级入口用到的依赖，并遵循对应插件各自的兼容版本范围。部分可选插件仅支持 Capacitor 8。

`/auth-firebase/google`这个入口点使用了`@capawesome/capacitor-google-sign-in` 0.1.x 版本，因此需要使用 Capacitor 8 版本来运行。那些仍然使用 Capacitor 7 版本的应用可以继续使用核心的 Kit 模块以及其他兼容的入口点，但无法使用这个针对 Google 服务的入口点。

只需安装对应于已导入身份提供方入口的原生插件。`/auth-firebase/social` 已弃用，为向后兼容仍予保留。它重新导出 Apple 和 Facebook，因此两种插件均为必需。可在方便时将导入迁移到 `/auth-firebase/apple` 和 `/auth-firebase/facebook`；本次变更不会移除旧入口。`/auth-firebase/internal` 是这些入口使用的、独立于身份提供方的共享实现，不属于受支持的应用 API。

社交登录回调通过成功结果中已经过认证的 `user` 固定请求身份。`before`、`success`（以及 Google 的 `exchange`）失败后会调用 `error`、返回 `{ status: false }`，且一定会运行 `finally`。如果 `error` 或 `finally` 本身失败，调用会被拒绝。Apple 原生登录仅在 iOS 上运行，Web 使用 Firebase 弹窗。仅当原生适配器保留取消错误码时才会将错误归类为取消；未知原生错误归为 `other`，不要从本地化错误文本推断是否取消。

## 入口点

| 导入                                             | 职责                                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-kit`                        | 存储、覆盖功能、保护机制、HTTP 接口、实时操作、指令设置、键盘操作以及辅助工具。     |
| `@rdlabo/ionic-angular-kit/offline`                | **实验性方案。** 包括局部副本、输出盒、拉取、重放以及相关请求策略等配置。 |
| `@rdlabo/ionic-angular-kit/theme`                  | 持久保存浅色/深色主题，并同步原生状态栏                              |
| `@rdlabo/ionic-angular-kit/forms`                  | Angular Signal Forms 中的 Ionic 型错误文本以及相关的状态类说明                        |
| `@rdlabo/ionic-angular-kit/review`                 | 限制原生应用内评分请求的频率                                            |
| `@rdlabo/ionic-angular-kit/printer`                | DOM 转 PNG、Brother 标签及 PDF 辅助功能                                         |
| `@rdlabo/ionic-angular-kit/auth-firebase`          | Firebase 相关的依赖项配置以及认证流程                                |
| `@rdlabo/ionic-angular-kit/auth-firebase/apple`    | 通过 Apple 登录及关联账户（仅适用于本项目的 Apple 插件）                                         |
| `@rdlabo/ionic-angular-kit/auth-firebase/facebook` | 通过 Facebook 登录、关联和退出账户（仅适用于本项目的 Facebook 插件）                              |
| `@rdlabo/ionic-angular-kit/auth-firebase/google`   | Google 弹出式登录/原生登录方式、Firebase 会话链接功能，以及注销功能                  |
| `@rdlabo/ionic-angular-kit/auth-firebase/social`   | **已不再推荐使用，但为保持兼容性而保留下来。** Apple/Facebook 提供的辅助功能组件                 |
| `@rdlabo/ionic-angular-kit/app-update`             | Angular Service Worker 的原子更新切换                                   |
| `@rdlabo/ionic-angular-kit/live-update`            | Capawesome Live Update 就绪状态提供程序                                          |

次级入口点可以将可选的本地依赖项和 SDK 依赖项与核心软件包分离开来。

整个 `/offline` 入口均为实验性功能，不在 Kit 的 SemVer 兼容性保证范围内。在稳定之前，次版本或补丁版本均可能对公开 API、持久化模式和同步行为做出不兼容变更。使用时请将 Kit 固定到确切版本，每次升级前阅读迁移指南。

## 按需配置

大多数功能都提供了一个接口，该接口的回调方法可以用来保存路由信息、复制数据、存储凭证，以及处理应用中的各种副作用。可以从[存储和覆盖功能](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/storage-overlays)以及[表单功能](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms)开始使用这些功能。

## 文档

- [存储与浮层](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/storage-overlays)
- [表单](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms)
- [使用 ESLint 检查 Kit 集成](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/eslint)
- [身份验证与 HTTP](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/auth-http)
- [离线与实时功能](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/offline-realtime)
- [可选功能](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/optional-features)

<!-- rdlabo-docs-omit -->

**完整文档：** [https://docs.rdlabo.dev/projects/ionic-angular-kit](https://docs.rdlabo.dev/projects/ionic-angular-kit)

<!-- /rdlabo-docs-omit -->
