---
title: "离线测试预订变更"
sourceRevision: d289462a74d17096cba6d8b9638069bdb68e2f537df9f024f767b0ec75549b6f
---

再次点击**批准**会不会多出一笔预订？可以用实际的智能体、本地预订列表和一个总是提议预订四人桌的模型来测试。只有应用能批准写入。

## 运行示例

将所用语言对应的文件复制到已安装 SDK 的项目中。运行示例时无需 API 密钥，也无需联网。

| 示例 | 环境要求 | 运行命令 |
| --- | --- | --- |
| [TypeScript](../examples/typescript/testing.mts) | Node.js 24、`@agent-inside/core`、`ai` 7 和 `zod` 4 | `node testing.mts` |
| [Python](../examples/python/testing.py) | Python 3.12 或更高版本以及 `agent-inside` | `python testing.py` |

所有断言通过后，两个示例都会输出 `One booking for four`。每次运行都会创建新的内存存储。在生产环境中恢复数据时，请使用 [TypeScript 存储](reference/typescript-storage.md)或 [Python 存储](reference/python-storage.md)，并将存储范围限定为当前登录用户及对应资源。

## 检查要点

1. 将预算设为 0 个 token 时，本轮会在生成前停止。使用默认预算时，模型会提议预订，并按脚本设定报告 7 个 token 的用量。用预先分配的线程 ID 恢复待审批的报价时，不会调用模型。撤销访问权限后就无法批准该报价。此时尚未创建预订。
2. 每位客人的价格从 20 涨到 25。批准旧报价后，会得到一个新的操作 ID，总价变为 100。此时仍未创建预订。
3. 拒绝更新后的报价，预订列表仍为空。
4. 使用同一个操作 ID 对新请求批准两次。两次调用都报告相同的结果，列表中只有一笔四人预订。

用自己的工具替换 `reserve`。将工具使用的服务连接到测试数据库，每次作出决定后检查已保存的数据行或服务回执。测试流程应保留访问权限检查、输入验证、预览和存储环节。示例中的应用会先恢复访问权限，再检查更新后的价格。

## 调整模型

TypeScript 示例使用 `ai/test` 中的 `MockLanguageModelV4`。其 `doGenerate` 方法返回工具调用。Python 示例则直接实现 [`generate`](reference/python-model-providers.md)。使用按脚本响应的模型可以检查应用和 SDK 的行为，但无法判断实际模型能否选对工具。

| 场景 | 如何调整 | 预期结果 |
| --- | --- | --- |
| 查询余位 | 先提议执行读取，再根据返回的时段作答。 | 核对用餐人数。确保发给模型的请求不含私有字段。 |
| 模型输出无效 | 省略必填的用餐人数。 | 服务不会收到任何写入请求。 |
| 预算耗尽 | 将 `tokenBudget` 或 `token_budget` 设为 0。 | 本轮会在调用模型或创建预订前停止，原因为 `token_budget`。 |
| 流中断 | 在批准前、模型仍在等待时关闭流。 | 未创建预订。若已取得写入操作的执行权，重试前应先恢复操作结果。 |

仓库中包含针对两个已安装 SDK 的离线测试。[完成设置](../CONTRIBUTING.md)后，运行 `npm run test:packages` 即可测试示例和以下场景。安装软件包时需要联网。

| 场景 | TypeScript | Python |
| --- | --- | --- |
| 通过应用、聊天和 MCP 查询 | [lookup.mjs](../test/lookup.mjs) | [lookup.py](../test/lookup.py) |
| 继续对话 | [thread.mjs](../test/thread.mjs) | [thread.py](../test/thread.py) |
| [模型输出格式错误](../test/cases.json) | [agent.mjs](../test/agent.mjs) | [agent.py](../test/agent.py) |
| 生成中断 | [stream.mjs](../test/stream.mjs) | [stream.py](../test/stream.py) |

只测试一个函数时，可以先从更简单的 [TypeScript](typescript/tools.md#test-a-tool) 或 [Python](python/tools.md#test-a-tool) 测试入手。
