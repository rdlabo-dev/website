---
title: "initialize-timezone-at-module-scope"
sourceRevision: "b33ea72210b779dcc522c975bf0339ca4724f3452e5b925298c75f3fa8ef4404"
---
# @rdlabo/rules/initialize-timezone-at-module-scope

> 在模块作用域的单一明确位置初始化 @rdlabo/workers-timezone。

`initializeTimezone()`函数用于配置模块实例，不得被纳入请求、租户、回调或类生命周期中的任何操作。该函数的使用遵循`@rdlabo/workers-timezone`中定义的命名导入、别名导入以及命名空间导入的规范。

## 规则详情

允许以下位置：

- 直接位于模块顶层的表达式语句
- 直接位于模块顶层的变量初始化表达式
- 模块顶层导出变量的初始化表达式

文件中会报告各种函数、请求处理程序、内部模板、控制流块、类静态块、嵌套表达式以及默认导出内容等信息。一个文件可以完全省略初始化操作；不过，规则要求，当存在初始化操作时，允许的初始化位置最多只有一个。如果某个文件包含多个合法的初始化位置，那么所有这些位置都会被记录下来。

ESLint 每次只分析一个文件。该工具确保每个文件中最多只有一个明显的错误位置，而不会在整个应用中同时找到多个错误位置。

### 错误示例

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

export default {
  fetch() {
    initializeTimezone({ timeZone: 'Asia/Tokyo' });
  },
};
```

### 正确示例

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

export const timezone = initializeTimezone({ timeZone: 'Asia/Tokyo' });
```

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/initialize-timezone-at-module-scope.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/initialize-timezone-at-module-scope.ts)
