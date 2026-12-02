---
title: "用法"
sourceRevision: "4a48b43d8799faf79fbf099c4d85c02600523860fe22d539306f71653c235513"
---
在正式构建之前运行收集器。在[初始化](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/initialize)之后调用此操作。

```bash
npx @rdlabo/ionic-angular-collect-icons
```

### 在构建前自动执行

将收集器放在一个 npm 脚本中，这样生产构建时会更新 `src/use-icons.ts`：

```diff
  "scripts": {
    "ng": "ng",
    "start": "ng serve",
    "build": "ng build",
+   "prebuild": "npx @rdlabo/ionic-angular-collect-icons",
```

> [!WARNING]
> 如果不使用 npm 脚本，则无法在生产构建中使用此方法。

### 生产构建检查

1. 在模板中添加一个静态图标，例如 `<ion-icon name="home"></ion-icon>`。
2. 运行收集器，并在 `src/use-icons.ts` 中确认匹配的导出结果。
3. 运行 `npm run build`。

动态 `[name]` 绑定不会被收集。请手动注册这些图标，或参阅[常见问题](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/faq)中的绑定说明。
