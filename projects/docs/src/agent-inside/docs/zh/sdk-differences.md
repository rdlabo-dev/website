---
title: SDK 差异
sourceRevision: 88660f3877779d421436ac0c1a293e9202957cf64b5ce805ac515e089a85e2e4
---

两个 SDK 都可以查询空位并在写入前请求批准。请根据应用和存储方式选择。

| 任务 | TypeScript | Python |
| --- | --- | --- |
| 共享查询 | 复用 Core 的读取操作 | 通过可选依赖 `mcp` 复用带类型的读取操作 |
| 审核相关读取 | Core 可根据可用读取操作生成[字段摘要](typescript/tools.md#reviewing-related-reads) | 在函数文档字符串中说明来源。Python 不会生成这些摘要 |
| 限制访问 | 使用目录权限或宿主选定的工具，并检查目标 | 使用 `authorized_tools` 或由宿主选择读取操作。将服务绑定到调用者 |
| 通过 MCP 写入 | 执行受保护操作时消耗宿主的批准凭证 | 在应用内写入。MCP 仅支持读取 |
| 模拟变更 | 允许目录预览或注册 `previewOf(action)` | 显式提供已获授权且无副作用的查询。日志预览可辅助审批 |
| 审批与恢复 | 使用版本化执行、加锁的存储和业务回执 | 使用 `contract_version`、稳定的操作 ID 和原始日志 |
| 继续对话 | 使用线程 | 传入之前的对话轮次 |

未完成的操作应继续使用原 SDK 和存储。两个 SDK 都不提供跨宿主数据库和外部服务的事务。

两个 SDK 使用相同的[审批测试数据](../test/fixtures/tool-contract/approval.v1.json)验证[共用工具契约](tool-contract.md)。存储要求见 [TypeScript](typescript/confirmation.md) 和 [Python](python/confirmation.md)。
