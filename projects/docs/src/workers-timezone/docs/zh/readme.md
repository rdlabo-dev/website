---
title: "快速入门"
sourceRevision: "7ddab3baad7d1397670e02d7421025a93a0483102b2ed14a1c6ce28d2f0ec543"
---
# @rdlabo/workers-timezone

适用于 Cloudflare Workers 的时区感知日历及本地时钟工具。Workers 使用 UTC 时间点。此包让应用为每个隔离环境选定一个 IANA 时区，并在时间点与本地日期之间转换时处理夏令时（DST）。

请尝试[转换演示](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart)。我们建议将此库与[ESLint 检查](https://docs.rdlabo.dev/projects/workers-timezone/docs/eslint)结合使用，以检测隐式的时区使用情况。

## 安装

```sh
npm install @rdlabo/workers-timezone
```

## 快速入门

```ts
import { TIME_ZONES, initializeTimezone, localDateTimeToInstant, toLocalDateTime } from '@rdlabo/workers-timezone';

initializeTimezone({ timeZone: TIME_ZONES.NEW_YORK });

toLocalDateTime(new Date('2026-07-01T13:00:00Z'));
// '2026-07-01 09:00:00'

localDateTimeToInstant('2026-07-01', '09:00:00');
// 2026-07-01T13:00:00.000Z
```

在模块评估过程中仅初始化一次，绝不会根据请求或租户进行多次初始化。未初始化的默认时区为`Asia/Tokyo`；对于用户特定的行为，可以在转换时明确指定时区。

## 文档

- [时区与日历日期](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones)——配置、夏令时（DST）和数据库边界。
- [API](https://docs.rdlabo.dev/projects/workers-timezone/docs/api) — 转换、日历操作、类型以及兼容名称。
- [迁移](https://docs.rdlabo.dev/projects/workers-timezone/docs/migration) — 从工具包到行为变化的过渡。

这些指南描述了此版本。如需安装版本，请使用相应的发布标签。

<!-- rdlabo-docs-omit -->

## 开发

```sh
npm install
npm run typecheck
npm test
npm run build
```

## 许可证

MIT

<!-- /rdlabo-docs-omit -->
