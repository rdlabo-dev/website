---
title: "快速入门"
sourceRevision: "c99ebb703044cf6854453c7bf499a2e800f2c5827bee0dc3efb83b9e87a7afad"
---
# @rdlabo/ionic-angular-photo-editor

适用于 Ionic 和 Angular 应用的照片编辑与查看模块页面，支持浏览器文件选择功能，并可选配 Capacitor 相机/相册功能。

## 安装

```bash
npm install @rdlabo/ionic-angular-photo-editor tui-image-editor
```

## 在浏览器中选择并显示照片

请注册 TUI 的尺寸调整适配器（该适配器对于`loadPhoto`功能的尺寸调整非常重要）。然后选择一个文件，查看返回的数据 URL 即可。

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
      const files = await this.photoFileService.loadPhoto({ limit: 1 });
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

点击“Select photo”（选择照片）并选取图像，即可看到预览。原生相机和相册的设置见后面的 [PhotoFileService](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/photo-file)。

## 添加查看器或原生相机

为要添加的功能安装相应依赖：

```bash
# 查看器
npm install swiper

# 使用原生相机或从相册选择照片
npm install @capacitor/camera
```

对于原生相机访问功能，需要配置[相机权限](https://capacitorjs.com/docs/apis/camera#android-configuration)，并确保在[PhotoFileService](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/photo-file)中使用了相应的适配器。原生 iOS 应用则需要使用 iOS/iPadOS 16.4 或更高版本。

## 包入口点

| 导入路径                                         | 导出项                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-photo-editor`                | 类型：`providePhotoEditor`、`PHOTO_EDITOR_CONFIG`、`PhotoLoadError` |
| `@rdlabo/ionic-angular-photo-editor/editor`         | `PhotoEditorPage`                                                    |
| `@rdlabo/ionic-angular-photo-editor/editor/tui`     | 可选式模式下的`createTuiImageEditor`适配器                                |
| `@rdlabo/ionic-angular-photo-editor/viewer`         | `PhotoViewerPage`                                                    |
| `@rdlabo/ionic-angular-photo-editor/file`           | `PhotoFileService`                                                   |
| `@rdlabo/ionic-angular-photo-editor/file/capacitor` | 可选式的`loadCapacitorPhotoCamera`适配器                            |

只从各自的入口点导入相关组件和服务。共享类型与配置则应从根包中导入。

## 按编辑需求选择

| 目标                              | 指南                                                                                                                               |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 从相机或相册中加载照片 | [PhotoFileService](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/photo-file)                                     |
| 在模态窗口中进行裁剪和编辑操作          | [Photo Editor](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/editor)                                             |
| 通过模态窗口浏览图片          | [Photo Viewer](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/viewer)                                             |
| 自定义编辑器的颜色设置            | [主题](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/theme)                                                     |
| 从早期版本升级到当前版本   | [迁移指南](https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/docs/migration.md#rdlaboionic-angular-photo-editor) |

<!-- rdlabo-docs-omit -->

**完整文档：** [https://docs.rdlabo.dev/projects/ionic-angular-photo-editor](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor)

<!-- /rdlabo-docs-omit -->
