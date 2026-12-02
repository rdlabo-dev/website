---
title: "迁移"
sourceRevision: "797546168d7d52f3c5629004481f1eac86e55be46699566a1bc8b25142dc66dc"
---
# 迁移

已弃用的 v1 兼容 API，以及从 Ionic 上游版本迁移的注意事项。相关指南：[可用性](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)、[聊天](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/chat)、[错误处理](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/errors)、[设置](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/setup)。

## 已弃用的兼容 API

v1 API 仍可使用，但已弃用，请迁移到明确管理聊天与查询可用性的方法：

| 已弃用                                   | 替代项                                        |
| -------------------------------------------- | -------------------------------------------------- |
| `systemAvailability()`                       | `getAvailability()`                                |
| `download()`                                 | `downloadModel()`                                  |
| `prompt()`                                   | `createChat()` + `generateText()` / `streamText()` |
| `endSession()`                               | `deleteChat()`                                     |
| `addListener('systemAvailabilityChange', …)` | `addListener('availabilityChange', …)`             |
| `warmup({ sessionId })`                      | `warmup({ chatId })`                               |

`systemAvailability()` 与 `systemAvailabilityChange` 将[可用性](https://docs.rdlabo.dev/projects/capacitor-local-llm/docs/availability)中详细描述的 `Availability` 状态归并为旧版 `LLMAvailability` 契约的四个值（`available`、`unavailable`、`notready`、`downloadable`）。

为向后兼容，调用 `prompt()` 时不传 `sessionId` 仍会执行一次性生成。

## 从 Ionic 上游 v1 迁移

此分支不能完全原样替换上游版本。请将依赖和导入改为 `@rdlabo/capacitor-local-llm`，采用 `getAvailability()` 以及显式的 `createChat()`／`generateText()`／`deleteChat()` 生命周期，并处理详细状态和稳定的错误码。最低要求为 iOS 18.4 和 Android API 29。v1 入口已弃用，但仍作为过渡层保留，包括原有的四个可用性值。
