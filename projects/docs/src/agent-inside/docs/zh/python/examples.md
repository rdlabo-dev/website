---
title: "示例"
sourceRevision: e510b765ef63f6031774d54c77718ceb2ca3310ca6456b387dd2df3383a5bd62
---

打开 [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)，选择 **Python** 和 **Mock model**。无需 API 密钥。

**Restaurant** 会自动查询四人桌的可用时段。选择 **5 guests**，在 **Inspector → Model** 中比较两次调用。`guests` 参数从 4 变为 5，只剩晚上 8 点的时段可用。

## 比较两次读取

在 **Shared** 中比较 **Stock red**（12 瓶）和 **Shortage red**（距离 20 瓶还差 8 瓶）。两次读取都使用相同的模拟员工权限。从 **Chat** 切换到 **MCP**，比较相同的工具及其公开的输入和输出。选择 **Server setup** 查看服务器如何接收这些工具。Python 会预览读取工具的定义，不会发送 MCP 请求。请切回 **Chat** 再继续。

## 查看纠正过程

选择 **Walkthrough**。第一个问题询问红色瓶子的数量。**Reviewer** 显示了被驳回的蓝色瓶子查询提案，以及改为查询红色瓶子后的结果。**Events** 显示库存工具只运行了一次。选择 **Reserve**，观察请求如何在保存任何变更前停止。

## 查看查询过程

在 **Inventory** 中比较 **Red**（12）、**Blue**（8）和 **Rosé**（0）。Python 函数读取一组固定的数量。在应用中，同一个带类型的函数可以查询库存数据库。

## 查看恢复过程

[安装 SDK](README.md) 后，在仓库根目录运行 `python -I examples/python/recovery.py`。[SQLite 示例](../../examples/python/recovery.py)模拟预订提交后响应丢失的情况。重启后，在日志中查找原始操作 ID。对于使用同一 ID 的不同请求，应予以拒绝。对于原始请求，返回已保存的回执，无需调用模型或再次预订。

有关审批和日志处理流程，请参阅[确认和恢复](confirmation.md)。

## 在本地运行

安装 SDK 后，在仓库根目录运行以下命令。

- 安装 [MCP 扩展](mcp.md)后，运行 `python -I examples/python/shared.py`，让[聊天和 MCP 客户端共用一个函数](../../examples/python/shared.py)。
- 运行 `python -I examples/python/thread.py` [重新打开持久化线程](../../examples/python/thread.py)。
- 执行 `python -m pip install starlette httpx2` 后，运行 `python -I examples/python/screen.py` [比较 JSON 和 SSE](../../examples/python/screen.py)。
