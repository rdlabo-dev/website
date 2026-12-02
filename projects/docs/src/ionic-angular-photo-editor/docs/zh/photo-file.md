---
title: "PhotoFileService"
sourceRevision: "dc55e05c76a753f43a0bc9652feac6f554f3e2ffadff264be70c80199af3702e"
---
通过浏览器中的文件选择功能来加载照片；在原生平台上，则可以通过相机或相册来加载照片。请在执行[安装步骤](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/readme#installation)之后调用此函数。

## 在浏览器中选择并显示

由于`loadPhoto`操作总是通过图片编辑器来实现尺寸调整，因此需要使用`createImageEditor`函数。而对于仅适用于网页的应用来说，则可以省略`loadCamera`函数。

```typescript
import { Component, inject, signal } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { IonButton, IonImg } from '@ionic/angular';
import { providePhotoEditor, PhotoLoadError } from '@rdlabo/ionic-angular-photo-editor';
import { createTuiImageEditor } from '@rdlabo/ionic-angular-photo-editor/editor/tui';
import { PhotoFileService } from '@rdlabo/ionic-angular-photo-editor/file';

export const appConfig: ApplicationConfig = {
  providers: [
    providePhotoEditor({
      maxSize: 1000,
      createImageEditor: createTuiImageEditor,
    }),
  ],
};

@Component({
  selector: 'app-photo-pick',
  imports: [IonButton, IonImg],
  template: `
    <ion-button type="button" (click)="pick()">Select photo</ion-button>
    @if (previewUrl()) {
      <ion-img [src]="previewUrl()" alt="Selected photo"></ion-img>
    }
  `,
})
export class PhotoPickPage {
  private readonly photoFileService = inject(PhotoFileService);
  readonly previewUrl = signal('');

  async pick(): Promise<void> {
    try {
      const files = await this.photoFileService.loadPhoto({
        limit: 1,
        maxSize: 1000,
      });
      this.previewUrl.set(files[0] ?? '');
    } catch (error) {
      if (error instanceof PhotoLoadError && error.code === 'cancelled') {
        return;
      }
      throw error;
    }
  }
}
```

## 原生相机与相册

安装 `@capacitor/camera`，设置平台权限并注册 `loadCapacitorPhotoCamera`。在原生平台上，操作菜单会让用户选择使用相机或从相册选择照片。单次请求的 `labels` 会与 `providePhotoEditor({ labels })` 中的值合并，重复的项以请求值为准。

```typescript
import { providePhotoEditor } from '@rdlabo/ionic-angular-photo-editor';
import { createTuiImageEditor } from '@rdlabo/ionic-angular-photo-editor/editor/tui';
import { loadCapacitorPhotoCamera } from '@rdlabo/ionic-angular-photo-editor/file/capacitor';

export const appConfig = {
  providers: [
    providePhotoEditor({
      maxSize: 1000,
      labels: {
        camera: 'Camera',
        album: 'Album',
        cancel: 'Cancel',
      },
      createImageEditor: createTuiImageEditor,
      loadCamera: loadCapacitorPhotoCamera,
    }),
  ],
};
```

## loadPhoto(options?)

打开平台照片选择工具，返回标准化后的数据 URL。

| 选项    | 默认值                        | 说明                                    |
| --------- | ------------------------------ | ---------------------------------------------- |
| `limit`   | `1`                            | 最多可选择的图像数（仅适用于相册和 Web）。 |
| `maxSize` | 配置的 `maxSize` 或 `1000` | 在调整大小之后，最长的边缘长度以像素为单位表示。           |
| `labels`  | 配置的 `labels`            | 操作菜单按钮的文本（仅适用于 Capacitor）。     |

### 浏览器行为

在网页中，`loadPhoto()`函数会同步地创建一个隐藏的`<input type="file">`元素，将其附加到`document.body`上，并在与调用者手势相同的时机调用`click()`方法。这样就能保持 WebKit 系统对用户的临时激活效果。该输入元素没有固定的 ID；在用户完成选择或取消操作后，这个元素会被移除。

请勿在 `index.html` 中添加静态文件输入框。

### Capacitor 行为

从 `/file/capacitor` 中注册 `loadCapacitorPhotoCamera` 函数；而基础路径 `/file` 则仍然可以被仅基于浏览器的应用使用，无需使用 `@capacitor/camera` 模块。

### 错误

预期内的失败会抛出 `PhotoLoadError`：

| 代码           | 适用条件                                                     |
| -------------- | -------------------------------------------------------- |
| `cancelled`    | 用户已关闭选择器或操作界面。                |
| `invalid-type` | 所选文件并非图片文件（仅适用于网页展示）                 |
| `unavailable`  | 权限问题、插件故障、选择工具失败、文件读取失败，或者尺寸调整失败 |

## 默认标签（日语）

当没有全局或针对特定请求的`labels`被提供时：

| 键    | 默认值（日语）     |
| ------ | ---------------- |
| camera | カメラ撮影       |
| album  | アルバムから選択 |
| cancel | キャンセル       |

## providePhotoEditor(config?)

在 `app.config.ts` 中注册应用级默认配置。`PhotoFileService` 会从中读取这些适配器以及全局的 `maxSize` 和 `labels` 默认值。单次调用可传入同名值覆盖默认配置。调整尺寸需要 `createImageEditor`，原生选择器需要 `loadCamera`。缺少适配器时会抛出 `PhotoLoadError`，并带有 `code: 'unavailable'`。
