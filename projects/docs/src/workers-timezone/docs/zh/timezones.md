---
title: "时区与日历日期"
sourceRevision: "dfd7bad05cce7cbbc2fc1b0ffb41741965c46545acfb777146249fcfd11e9784"
---
# 时区与日历日期

JavaScript 中的`Date`表示一个时间点。`BusinessDate`是一个日历字符串，例如`2026-07-01`；`BusinessDateTime`是一个本地挂钟时间，例如`2026-07-01 09:00:00`。这两种字符串都不包含时区信息。在将其转换回时间点时，需要使用明确的 IANA 时区。

## 配置

`initializeTimezone({ timeZone })` 设置当前模块实例的默认时区。可以重复提供同一规范化时区，但切换到另一个时区会抛出异常。请在模块求值时使用整个部署共用的静态配置进行初始化。未初始化时默认使用 `Asia/Tokyo`。

对于请求者、租户或用户特定的设置，请传入时区，而无需修改默认时区：

```ts
import { toLocalDateTime, localDateTimeToInstant } from '@rdlabo/workers-timezone';

const wallClock = toLocalDateTime(new Date('2026-07-01T13:00:00Z'), 'America/New_York');
// '2026-07-01 09:00:00'
const instant = localDateTimeToInstant('2026-07-01', '09:00:00', 'America/New_York');
// 2026-07-01T13:00:00.000Z
```

`TIME_ZONES`提供了用于自动补全的常见值，但并非完整的允许列表。Workers `Intl`运行时支持的其他 IANA 标识符在运行时也会被接受并验证。

## 夏令时切换

- 本地时钟重复同一时间时，选择较早的那个时刻。
- 如果本地时钟跳过该时间，则抛出 `RangeError`。
- `startOfDay` 和 `endOfDay` 返回该日可表示的第一个和最后一个整秒，包括跳过午夜或本地时钟重复日末时刻的情况。如果整天都被跳过，则会抛出异常。
- `addDays` 修改的是日历日期，不是给某个时刻加上固定毫秒数。本地的一天并不一定有 24 小时。`endOfDay` 不能作为精确到毫秒的闭区间上界。

构造无效的日历时间会抛出异常，不会沿用 JavaScript 将日期自动进位的行为。对于无效的纯日期输入，`normalizeBusinessDate` 返回 `null`。

## 数据库边界

此包不配置 MySQL。`@rdlabo/workers-mysql` 拥有独立的固定 `+09:00` 时间辅助函数；在此更改业务时区并不会改变这些辅助函数、mysql2 选项或 MySQL 会话时区。请保持即时存储和面向用户的日历转换分开。

请参阅[API](https://docs.rdlabo.dev/projects/workers-timezone/docs/api)和[迁移](https://docs.rdlabo.dev/projects/workers-timezone/docs/migration)。
