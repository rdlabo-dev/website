---
title: "示例"
sourceRevision: fa3ca7bea217bdbcf661833407f2b09623d92d00723257b6f50c4f80e8723ebf
---

库存和恢复示例只需[基础安装](README.md)。如需同时使用聊天和 MCP，请安装 [MCP 扩展](mcp.md)。要运行库存界面，请执行 `python -m pip install starlette httpx2`。这些示例使用预设回答，无需 API 密钥。

| 示例 | 在仓库根目录运行 | 预期结果 |
| --- | --- | --- |
| [聊天与 MCP](../../examples/python/shared.py) | `python -I examples/python/shared.py` | 读取公开营业时间，获取提示词，确认聊天和 MCP 都返回晚上 7 点或 8 点。 |
| [持久化线程](../../examples/python/thread.py) | `python -I examples/python/thread.py` | 连接失败后重新打开 SQLite。下一轮仍记得需要四个座位。 |
| [库存](../../examples/python/inventory.py) | `python -I examples/python/inventory.py` | 两次读取分别返回 12 瓶红葡萄酒和 4 瓶白葡萄酒。 |
| [库存界面](../../examples/python/screen.py) | `python -I examples/python/screen.py` | JSON 和 SSE 为通过身份验证的商店返回相同的卡片。需要 Starlette 和 httpx2。 |
| [恢复](../../examples/python/recovery.py) | `python -I examples/python/recovery.py` | 重启后恢复丢失的响应。SQLite 中只有一条预订记录。 |

## 检查查询

请更换库存系统中的红色库存数据，然后重新运行该示例。通过函数查询数据库来获取数量信息。而脚本则负责选择相应的SKU，并对结果进行格式化处理。

## 检查恢复过程

在处理器引发错误之前，预订操作就已经完成了。在重启之后，系统会拒绝具有相同ID的同一请求。对于原始的请求，系统会读取相关记录，然后打印出`Reserved red.`，而不会调用任何模型来处理该请求。

示例始终批准脚本中预设的请求。如需用户实际决策，请[将批准与预览功能绑定起来](confirmation.md)。
