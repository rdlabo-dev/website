---
title: "no-implicit-timezone"
sourceRevision: "189b0a9b9a800d20239c75d63a7d48697dd9bb6310ff32df867340e66d49bc4e"
---
# @rdlabo/rules/no-implicit-timezone

> 防止在日期解析、构造、访问以及国际化格式处理过程中出现隐含的时区相关错误。

Cloudflare Workers 将 UTC 作为本地时区进行时间处理。因此，那些看似使用服务器本地时区的代码，在迁移后可能会改变日历日期或时间值。这条规则确保这类操作始终遵循明确的 UTC 或 IANA 时区边界。

## 规则详情

有一条规则涵盖了常见的逃生机制，因此应用无需自行发现并配置一系列与日期相关的规则。

| 会被报告的操作                                                       | 替代写法                                                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `new Date(year, month, ...)`                                             | 使用`Date.UTC(...)`进行 UTC 时间的计算，或者进行考虑时区的日期时间转换。                       |
| 可调用 `Date()` 方法                                                        | 创建时间点并显式设置显示格式                                               |
| 像`getDate()`和`setHours()`这样的局部获取/设置方法               | 时区转换，或者当需要使用 UTC 时对应的`getUTC*`/`setUTC*`接口。 |
| `toString()`, `toDateString()`, `toTimeString()`                         | 明确的格式设置                                                                      |
| 使用`Intl.DateTimeFormat`或`Date#toLocale*`时，如果没有明确指定`timeZone`参数，则会导致错误。 | 添加 `{ timeZone: '...' }` 或其他明确的时区选项                            |
| 类似 ISO 标准的日期时间字面量，不包含`Z`或`±HH:mm`格式                      | 添加一个偏移量，或者将它们解析为时区相关的本地时钟。                              |

`toISOString()`、`toJSON()`、`getTime()`、`valueOf()`等方法，以及用于表示日期的`YYYY-MM-DD`格式字符串都是被允许的。其中，`toISOString()`是许多 Instant 合约的正确表示方式，因此并没有被禁止使用。

需要执行类型检查。该规则会确保方法的接收者只能是内置的`Date`类型，因此那些具有如`getDate()`这样的方法的非相关对象不会被识别出来。诸如`any`、`unknown`这样的参数、动态使用的 Intl 选项（包括动态变化的`timeZone`值）、在`Intl.DateTimeFormat`或`Date#toLocale*`方法中分散在两个位置上的选项参数（其具体位置不确定）、动态生成的日期字符串、解构后的方法参数，以及分散的 Date 构造函数参数都不会被识别，这些参数属于静态分析无法覆盖的范围。即使是在固定选项参数之后出现的分散参数，仍然会被检查。如果`timeZone`字符串为空，则会被视为有效；但如果选项缺失、`null`值，或者全局变量`undefined`作为选项或`timeZone`值，则会被标记为异常。

该字符串检查功能适用于类似 ISO 格式的`YYYY-MM-DD[T ]HH:mm[:ss[.fraction]]`格式的时间戳字符串。它能够检测是否存在缺失的偏移量信息；不过，该工具并不适用于对日历日期或普通日期字符串的验证。

## 示例

### 错误示例

```ts
const local = new Date(2026, 0, 2, 9, 0);
const day = instant.getDate();
const label = instant.toLocaleString('ja-JP');
const parsed = new Date('2026-01-02T09:00:00');
```

### 正确示例

```ts
const instant = new Date('2026-01-02T00:00:00Z');
const epoch = instant.getTime();
const iso = instant.toISOString();
const utcDay = instant.getUTCDate();
const label = instant.toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
```

对于`@rdlabo/workers-timezone`模块，在业务日历的边界处，建议使用`toLocalDate`、`toLocalDateTime`以及`localDateTimeToInstant`这些方法。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-implicit-timezone.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-implicit-timezone.ts)
