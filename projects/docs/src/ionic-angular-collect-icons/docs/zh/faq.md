---
title: "FAQ"
sourceRevision: "80e12f546e0f4958b322488056b54fde485e3405ab7a51e8d2c30cb9035d7906"
---
- 可以在 main.ts 中运行 addIcons 吗？

是的。请查看这个问题：https://github.com/ionic-team/ionic-framework/issues/28445#issuecomment-1789028722

> 您可以在 main.ts 或 app.component.ts 中注册这些图标。之后，您可以在应用的任何地方使用它们。不过，由于图标需要提前加载，初始的包大小可能会增加。

- 支持单元测试吗？

当测试运行器不执行 `main.ts` 时，请从测试设置文件或各个测试中调用 `addIcons`。对于仍然使用 `src/test.ts` 的 Karma 风格项目，请在此处注册图标；对于 Vitest 或其他运行器，请使用该运行器的设置文件。

- 支持绑定图标名称吗？

不，我们并不计划支持这个程序。例如，这种代码在显示之前很难理解。

```ts
@Component({
  selector: "app-example",
  template: ` <ion-icon [name]="iconName"></ion-icon> `,
})
export class ExampleComponent {
  iconName = "add";

  ionViewWillEnter() {
    setTimeout(() => {
      this.iconName = "remove";
    }, 1000);
  }
}
```

如果您需要进行这种复杂的处理，请手动导入数据。

或者，如果您有有限数量的图标需要绑定，可以在模板中添加一个“提示”块。

```html
<!-- 这种写法会让 ionic-angular-collect-icons 收集这些图标，
     但此处的内容不会实际渲染。 -->
@if(false) {
<ion-icon name="home"></ion-icon>
<ion-icon name="people"></ion-icon>
}
```

这种方式虽有不足，但有助于保持流程自动化。

- 为什么不在每个组件中调用 addIcons？

为了尽量减少不同库之间的差异，我不希望每次运行时所有组件都发生更改。我希望差异尽可能小。
