---
title: "API"
sourceRevision: "5f74cb85b9aa62aaadfda42ab457b47ea4b26ca639d9f6798715bf267cc14f5c"
---
关于`@rdlabo/ionic-angular-photo-editor` v22.0.8 所导出的公共入口点的参考信息。可以从其专用的次级入口点导入各种组件、服务以及可选功能。

## 入口点

| 导入路径                                         | 主要导出项                                                     |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-photo-editor`                | 配置、共享类型、`PhotoLoadError`                        |
| `@rdlabo/ionic-angular-photo-editor/editor`         | `PhotoEditorPage`                                                     |
| `@rdlabo/ionic-angular-photo-editor/editor/tui`     | `createTuiImageEditor`                                                |
| `@rdlabo/ionic-angular-photo-editor/viewer`         | `PhotoViewerPage`                                                     |
| `@rdlabo/ionic-angular-photo-editor/file`           | `PhotoFileService`                                                    |
| `@rdlabo/ionic-angular-photo-editor/file/capacitor` | `loadCapacitorPhotoCamera`                                            |

## 配置与照片加载

#### `function` providePhotoEditor(config?: PhotoEditorConfig): EnvironmentProviders

该注册表设置包含了整个应用的图片加载相关默认参数，以及可选的编辑器与相机适配器相关设置。

#### `constant` PHOTO_EDITOR_CONFIG

包含解析得到的`maxSize`值、标签信息、图像编辑器工厂函数以及相机加载器的 Angular 注入令牌。

#### `interface` PhotoEditorConfig

| 属性                      | 类型                         | 说明                                              | 默认值     |
| ------------------------- | ---------------------------- | -------------------------------------------------------- | ----------- |
| **`maxSize`**             | `number`                     | 在调整大小之后，最长的边缘长度以像素为单位表示。                     | `1000`      |
| **`labels`**              | `Partial<PhotoFileLabels>`   | 相机、相册以及取消标签的覆盖设置。               | `undefined` |
| **`createImageEditor`**   | `PhotoImageEditorFactory`    | 用于编辑和调整大小的适配器。                   |             |
| **`loadCamera`**          | `PhotoCameraLoader`          | 用于选择原生相机和相册的适配器。      |             |

#### `class` PhotoFileService

来自`@rdlabo/ionic-angular-photo-editor/file`的导入功能。能够从浏览器和 Capacitor 中选取照片，并对这些照片进行整理处理。

| 成员                   | 类型                                                     | 说明                                              |
| ------------------------ | -------------------------------------------------------- | -------------------------------------------------------- |
| **`loadPhoto(options?)`** | `(options?: PhotoLoadOptions) => Promise<string[]>`      | 打开平台选择界面，返回标准化后的数据 URL 地址。 |

#### `interface` PhotoLoadOptions

| 属性          | 类型                       | 说明                                    | 默认值                        |
| ------------- | -------------------------- | ---------------------------------------------- | ------------------------------ |
| **`limit`**   | `number`                   | 从相册或浏览器中最多可选择的图像数。 | `1`                            |
| **`maxSize`** | `number`                   | 在调整大小之后，最长的边缘长度以像素为单位表示。           | 已配置`maxSize`或`1000` |
| **`labels`**  | `Partial<PhotoFileLabels>` | 仅为本次请求替换原生操作菜单中的标签。 | 已配置的标签信息              |

#### `class` PhotoLoadError

出现了打字错误，导致预期的照片选择操作失败。其只读属性`code`的值属于`PhotoLoadErrorCode`枚举中的某个错误代码。

#### `type alias` PhotoLoadErrorCode

`'cancelled' | 'invalid-type' | 'unavailable'`

#### `interface` PhotoFileLabels

| 属性         | 类型     | 说明          |
| ------------ | -------- | -------------------- |
| **`camera`** | `string` | 相机来源标签。 |
| **`album`**  | `string` | 相册来源的标签。  |
| **`cancel`** | `string` | 取消操作标签。 |

## 编辑器

#### `component` PhotoEditorPage

该组件源自 `@rdlabo/ionic-angular-photo-editor/editor` 项目，并通过 Ionic 模态框进行展示。

| 输入                         | 类型                           | 说明                                                | 默认值     |
| ----------------------------- | ------------------------------ | ---------------------------------------------------------- | ----------- |
| **`value`**                   | `string`                       | 图片链接或数据链接。是必填项。                           |             |
| **`requireSquare`**           | `boolean`                      | 必须先裁剪为正方形，才能继续编辑。         | `false`     |
| **`toolbarColorScheme`**      | `PhotoToolbarColorScheme`      | 工具栏在标题按钮后面的显示样式。是必需的。    |             |
| **`labels`**                  | `Partial<PhotoEditorLabels>`   | 编辑标签的覆盖功能。                                    | `undefined` |

#### `interface` PhotoEditorProps

`componentProps` 这个模式包含了与上面相同的 `value`、`requireSquare`、`toolbarColorScheme` 以及 `labels` 这些字段。

#### `interface` PhotoEditorResult

| 属性         | 类型       | 说明                       |
| ------------ | ---------- | --------------------------------- |
| **`action`** | `'save'`   | 表示保存成功。     |
| **`value`**  | `string`   | 已编辑图片的数据链接地址。     |

#### `interface` PhotoEditorLabels

字符串型字段：`save`、`close`、`back`、`apply`、`crop`、`rotate`、`cropCover`、`crop16x9`、`cropSquare`、`cropFree`、`filter`、`brightness`、`original`、`invert`、`sepia`、`vintage`、`blur`、`grayscale`、`sharpen`以及`emboss`。

## 查看器

#### `component` PhotoViewerPage

该组件源自 `@rdlabo/ionic-angular-photo-editor/viewer` 项目，并通过 Ionic 模态框进行展示。

| 输入                           | 类型                                              | 说明                                             | 默认值     |
| ------------------------------- | ------------------------------------------------- | ------------------------------------------------------- | ----------- |
| **`imageUrls`**                 | `string[]`                                        | 图像 URL 或数据 URL。是必需的。                      |             |
| **`index`**                     | `number`                                          | 最初选定的图像索引号。                         | `0`         |
| **`isCircle`**                  | `boolean`                                         | 以圆形形式显示图片。                             | `false`     |
| **`enableDelete`**              | `boolean`                                         | 会显示删除按钮。                             | `false`     |
| **`enableFooterSafeArea`**      | `boolean`                                         | 增加了 iOS 系统页面底部的安全区域填充效果。                      | `false`     |
| **`toolbarColorScheme`**        | `PhotoToolbarColorScheme`                         | 工具栏在标题按钮后面的显示样式。是必需的。 |             |
| **`imageAlt`**                  | `string \| ((url: string, index: number) => string)` | 用于无障碍访问的图像替代文本，或用于生成该文本的函数。                  | `''`        |
| **`labels`**                    | `Partial<PhotoViewerLabels>`                      | 自定义查看器的标签。                                 | `undefined` |

#### `interface` PhotoViewerProps

`componentProps` 这个模式包含了与 `PhotoViewerPage` 相同的字段。

#### `interface` PhotoViewerResult

| 属性         | 类型       | 说明                         |
| ------------ | ---------- | ----------------------------------- |
| **`action`** | `'delete'` | 标识了一个删除请求。         |
| **`index`**  | `number`   | 所选图片的索引。         |
| **`value`**  | `string`   | 该索引对应的 URL 或数据 URL。       |

#### `interface` PhotoViewerLabels

| 属性         | 类型     | 说明          |
| ------------ | -------- | -------------------- |
| **`close`**  | `string` | 关闭操作标签。  |
| **`delete`** | `string` | 删除操作标签。 |

#### `type alias` PhotoToolbarColorScheme

`'light' | 'dark'`

## 可选适配器

#### `function` createTuiImageEditor

该模块源自 `@rdlabo/ionic-angular-photo-editor/editor/tui` 项目。它提供了一个 `PhotoImageEditorFactory` 类，能够以一种懒加载的方式将 TUI 图片编辑器的实现加载到项目中，从而方便在 bundler 环境中使用。

#### `function` loadCapacitorPhotoCamera

该模块源自 `@rdlabo/ionic-angular-photo-editor/file/capacitor`。它提供了一个`PhotoCameraLoader`组件，能够异步加载 Capacitor 框架中的相机功能，这些功能会以懒加载的方式被包含在 bundler 中。

#### `type alias` PhotoImageEditorFactory

`(host: Element, options: PhotoImageEditorOptions) => Promise<PhotoImageEditor>`

#### `interface` PhotoImageEditorOptions

| 属性                 | 类型     | 说明                         |
| -------------------- | -------- | ----------------------------------- |
| **`cssMaxWidth`**    | `number` | 编辑器画布的最大宽度。        |
| **`cssMaxHeight`**   | `number` | 编辑器画布的最大高度。       |

#### `interface` PhotoCropRect

一个矩形对象，具有指定的`left`、`top`、`width`和`height`属性。

#### `interface` PhotoImageEditor

编辑器适配器所需的最小接口：

| 成员                   | 类型                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| **`applyFilter`**         | `(type: string, options?: Exclude<PhotoFilterOptions, null>) => Promise<unknown>`             |
| **`crop`**                | `(rect: PhotoCropRect) => Promise<unknown>`                                                  |
| **`destroy`**             | `() => void`                                                                                 |
| **`getCropzoneRect`**     | `() => PhotoCropRect`                                                                        |
| **`hasFilter`**           | `(type: string) => boolean`                                                                  |
| **`loadImageFromFile`**   | `(file: File) => Promise<{ newWidth: number; newHeight: number }>`                            |
| **`removeFilter`**        | `(type: string) => Promise<unknown>`                                                         |
| **`rotate`**              | `(angle: number) => Promise<unknown>`                                                        |
| **`setCropzoneRect`**     | `(ratio?: number) => void`                                                                   |
| **`startDrawingMode`**    | `(mode: string) => void`                                                                     |
| **`stopDrawingMode`**     | `() => void`                                                                                 |
| **`toDataURL`**           | `(options?: { multiplier?: number }) => string`                                              |

#### `type alias` PhotoCameraLoader

`() => Promise<PhotoCameraAdapter>`

#### `interface` PhotoCameraAdapter

| 成员           | 类型                                                                          | 说明      |
| ---------------- | ----------------------------------------------------------------------------- | ---------------- |
| **`getPhoto`**   | `(options: PhotoCameraOptions) => Promise<PhotoCameraImage>`                  | 使用相机拍摄。  |
| **`pickImages`** | `(options: PhotoCameraOptions) => Promise<{ photos: PhotoCameraImage[] }>`     | 从相册选择。 |

#### `interface` PhotoCameraOptions

| 属性          | 类型         | 说明                         |
| ------------- | ------------ | ----------------------------------- |
| **`quality`** | `number`     | 请求的图像质量。            |
| **`width`**   | `number`     | 请求的图片宽度。              |
| **`limit?`**  | `number`     | 可选的相册选择数量上限。     |
| **`source?`** | `'camera'`   | 可选的仅包含摄像机的源标记。 |

#### `interface` PhotoCameraImage

| 属性           | 类型     | 说明                 |
| -------------- | -------- | --------------------------- |
| **`dataUrl?`** | `string` | 图像数据链接。             |
| **`webPath?`** | `string` | 可浏览器访问的图片链接。 |

## 支持的图片类型

#### `interface` PhotoFilter

通过`name`、`type`、`option`、`data`、`width`和`height`这些参数来展示过滤器的预览效果。

#### `type alias` PhotoFilterOptions

`{ blur: number } | { brightness: number } | { noise: number } | { blocksize: number } | { color: string; distance: number; useAlpha?: boolean } | { mode: string; color: string; alpha?: number } | { maskObjId: number } | null`

#### `interface` PhotoFilterPreset

滤镜菜单预设，包括 `name`、`type` 和 `option`。

#### `interface` PhotoSize

二维像素尺寸，通过`width`和`height`来表示。
