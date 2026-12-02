---
title: "implements-ionic-lifecycle"
sourceRevision: "4c1fb062c585d8c159cda16294cfe2ae245bcfa09ac55cc7bc30841ad42f6d2f"
---
# @rdlabo/rules/implements-ionic-lifecycle

> 此插件建议为 Ionic 生命周期方法实现对应接口。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。
> - ✒️ 在[命令行](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems)中使用`--fix`选项可以自动解决该规则所报告的一些问题。

Ionic 提供了一些框架级别的生命周期方法，例如`ionViewWillEnter`和`ionViewDidLeave`。当某个组件声明了这些方法时，它还需要实现相应的接口，比如`ViewWillEnter`、`ViewDidEnter`、`ViewWillLeave`和`ViewDidLeave`，这样 TypeScript 就能进行类型检查了。这条规则确保了这些方法的正确配对，并且可以自动修复`implements`声明中的错误。

## 规则详情

这条规则会检查那些被`@Component`注解过的类。它会查找那些名称来源于 Ionic 生命周期阶段的方法名的方法定义。

- `ionViewWillEnter` -> `ViewWillEnter`
- `ionViewDidEnter` -> `ViewDidEnter`
- `ionViewWillLeave` -> `ViewWillLeave`
- `ionViewDidLeave` -> `ViewDidLeave`

如果某个方法存在，但其对应的接口缺失，那么规则会报告这一情况。在修复缺失接口时，规则会将整个`implements`声明替换为与该方法对应的 Ionic 生命周期接口。这样就能去除那些不相关的接口，比如`OnInit`这样的接口。因此，在修复后，需要重新启用该类仍然需要的非 Ionic 接口。如果所有必需的接口都已经存在，那么就不会再报告或删除额外的生命周期接口。

- 此规则不检查非组件类。
- 如果类体为空，但该类实现了生命周期接口，那么规则会移除该类中`implements`关键字。
- 每组可修复的问题只报告一次，以免修复范围重叠。

## 示例

### 错误示例

```ts
@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage {
  ionViewWillEnter() {}
  ionViewWillLeave() {}
}
```

```ts
@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage implements ViewDidEnter, ViewDidLeave {
  ionViewWillEnter() {}
  ionViewWillLeave() {}
}
```

### 正确示例

```ts
import { ViewWillEnter, ViewWillLeave } from '@ionic/angular';

@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage implements ViewWillEnter, ViewWillLeave {
  ionViewWillEnter() {}
  ionViewWillLeave() {}
}
```

```ts
@Component({
  selector: 'app-scanner',
  standalone: true,
})
export class ScannerPage implements ViewDidEnter, ViewDidLeave {
  ionViewDidEnter() {}
  ionViewDidLeave() {}
}
```

## 选项

本规则没有选项。

## 何时启用

在任何使用 Ionic 或 Angular 框架的项目中，都应启用此规则。当生命周期方法被添加、重命名或删除时，该规则有助于确保`implements`条款的准确性。同时，该规则与 `--fix`参数配合使用也非常有效。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/implements-ionic-lifecycle.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/implements-ionic-lifecycle.ts)
