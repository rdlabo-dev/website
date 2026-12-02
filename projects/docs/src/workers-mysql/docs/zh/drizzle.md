---
title: "Drizzle 与日期"
sourceRevision: "7e4a3e16ce927a27d41a8c6675fd9257c96bafc29feb868469261c8d8ed0b4e4"
---
# Drizzle 与日期

在导入 `/drizzle` 或 `/testing` 时，需要安装 `drizzle-orm`。它是一个可选的依赖项，因此应用及其模式使用相同的 Drizzle 类型标识。建议将其保持为单个副本，尤其是在使用本地包链接时。根导入不会加载 Drizzle。

该应用拥有模式定义，并负责创建 ORM。`DRIZZLE_ORM_OPTIONS`设置为`casing: 'snake_case'`；`workersDrizzleConfig`将相应的设置应用于 Drizzle Kit 配置。在未经审查生成的 SQL 之前，不要更改现有模式的 casing 设置。

## 默认连接设置

`hyperdriveConnectionOptions` 设置了 `disableEval: true`、`decimalNumbers: true` 和 `timezone: '+09:00'`。`createHyperdriveDatabase` 接受 `connectionOptions` 的覆盖设置。对于 Workers 来说，应保持 eval 的禁用状态。数字 DECIMAL 转换可能会丢失精度；因此应使用 `decimalNumbers: false`，并在需要精确十进制值时处理字符串。

## 固定使用 JST 的存储约定

`MYSQL_TIMEZONE`已修复为`+09:00`，与`@rdlabo/workers-timezone`配置以及 IANA 的历史偏移无关。它控制 mysql2 对 JavaScript`Date`值的转换，而不是 MySQL 会话的`time_zone`。服务器生成的`CURRENT_TIMESTAMP`值遵循会话的时区设置，因此需根据您的存储约定单独进行验证。

`jstTimestamp` 和 `jstDatetime` 提供直接传递 Date 对象的列类型。`jstDate` 通过 `toJstDate` 归一化 DATE 输入。这些工具不配置数据库服务器，也不会自动按照任意时区存储数据。采用非 JST 时区的部署应自行选择相匹配的列和连接行为，不应假定这些工具会采用业务时区。

`toJstDate` 会将已经格式化的 `YYYY-MM-DD` 字符串直接传递，而不进行日历日期的验证。请单独验证用户输入；这并不等同于时区中更严格的 `normalizeBusinessDate` 方法。

对于更新时间戳，`jstOnUpdateNow(fsp?)` 提供了与 `.$onUpdateFn(() => jstOnUpdateNow(6))` 一起使用的 SQL 表达式。请查看生成的迁移文件以及服务器时区设置。

请参阅[运行时](https://docs.rdlabo.dev/projects/workers-mysql/docs/runtime)、[工具链](https://docs.rdlabo.dev/projects/workers-mysql/docs/tooling)和[API](https://docs.rdlabo.dev/projects/workers-mysql/docs/api)。
