---
title: "迁移"
sourceRevision: "9e3e7ddbb0bc8eba0b9220cfc682dfe62545a016605422c8bdb4d923d2d46b00"
---
# 迁移

从版本 `0.12.0` 开始，`@rdlabo/workers-hono-kit/business-time` 是一个已弃用的重新导出包。请直接安装 `@rdlabo/workers-timezone`，并更改导入路径。现有的函数名称仍然可用；新代码可以使用 `toLocalDateTime`、`localDateTimeToInstant` 以及 [API](https://docs.rdlabo.dev/projects/workers-timezone/docs/api) 中其他与时区无关的名称。

## 行为变更

默认设置仍然是 `Asia/Tokyo`，但并非所有输入都能得到完全相同的兼容输出：

- 转换使用 IANA 历史时区偏移，而非固定的 `+09:00`。因此转换东京的历史日期时，结果可能不同。
- 无效的纯日期值归一化为 `null`；构造无效日期时间时会抛出 `RangeError`，不会自动进位到其他月份。
- DST 重叠时选择较早的日期；跳过挂钟的时间点以及完全跳过日期会导致问题。

在从旧的固定偏移量实现迁移时，请将这些视为破坏性行为变更。在部署之前，请测试历史日期和验证边界。兼容性导入共享相同的底层模块；它并非独立的时区配置槽位。
