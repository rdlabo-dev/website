---
title: "选择连接方式"
sourceRevision: 193f856a665f2368d66f614e8f72348116dc377df8d9a03315f42b7d3e446b7b
---

更换模型时可以保留[原有工具](../tools.md)。如果端点兼容 Chat Completions，可直接使用相应的适配器。若使用自定义传输方式，请实现 `generate` 和 `review`。

## 连接 Chat Completions 模型

在服务器上设置 [安装 `chat` 可选依赖](../README.md)，并将 `OPENROUTER_API_KEY` 和 `OPENROUTER_MODEL` 也进行配置。按照 [空桌查询](../README.md) 中的指示，将连接传递给 `Agent(model=model, tools=[tables])`。实时请求可能会产生费用。

```python
import os
from agent_inside.providers import openai_compatible

model = openai_compatible(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ["OPENROUTER_API_KEY"],
    model=os.environ["OPENROUTER_MODEL"],
)
```

模型必须支持函数调用、强制选择函数以及 `parallel_tool_calls=False`。每次审核都会使用包含运行时评审标准的独立请求。设置 `reviewer="another-model-id"` 即可使用同一端点的其他模型进行审核。请使用包含版本的可信 HTTPS API 根地址，适配器会追加 `/chat/completions`。

有关令牌的数量和成本信息，请参见[结果字段及其使用方式](../api.md#result)。

## 进度和独立审核

使用不同端点时，将生成和审核分别绑定到对应的提供方。仅向获授权的审核器发送对话和证据。要复用 HTTP 连接，请将 `client=` 和应用拥有的 `httpx.AsyncClient` 传给 `openai_compatible`。所有运行结束后由应用关闭该客户端。未提供客户端时，适配器为每个请求创建并关闭一个客户端。

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    class Provider:
        generate = model.generate
        review = reviewer.review

    agent = Agent(Provider())
    async for event in agent.run_streamed(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

只有最后一个流事件包含最终结果，之前的事件只提供进度元数据。如果可能提前退出迭代，请使用 `contextlib.aclosing`。取消 Python 任务仍会引发 `CancelledError`。关联恢复后的运行时，请再次传入受信任的不透明 `run_id`。操作标识应单独管理。需要确认时，检查 `status` 是否为 `interrupted`；提供商失败时，检查 `error`。仍可获取详细的 `finish_reason`。详情请检查 `error_code` 和 `retry_after_ms`。

## 实现提供方

两种方法均可同步或异步执行。适配器调用模型并将其响应转换为 Python 值。每轮的宿主指令包含在 `system` 和 `rubric["instructions"]` 中。请将其与用户消息分开。

- `generate(question, *, tools, history, tier, system)` 接收按名称索引的可用工具。声明仅限关键字传递的可选参数 `max_parallel_reads`，以接收运行时限制。上限为一时，内置 Chat Completions 适配器请求串行调用。将 `tier` 映射到模型，并向其传入指令、对话和工具。返回 `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` 或 `{"text": "12 red bottles"}` 等提案。运行时执行已接受的调用，在下一次生成时通过 `history` 提供结果。
- `review(question, proposal, *, tools, history, rubric)` 接收 **一** 次调用（`{"name": "stock", "args": {"sku": "red"}}`）或回答（`{"text": "..."}`）。根据问题、评审标准和证据核对。`tools` 映射仅包含当前提供的工具。带注解的读取工具包含 `outputSchema`。返回 `"accept"` 或要求更正的判定，如 `"retry"`。`"arguments"` 仅用于调用。实际部署的适配器需要独立审核。

提供方可实现 `classify(question)` 来选择层级。恢复时或本轮预算耗尽时，运行时跳过分类。在 `provider.rates` 上设置各层级的固定价格。

要限制 token，请用 `agent_inside` 中的 `Metered(value, tokens)` 包装每次分类、生成和审核。统计不完整时，token 总数未知。输入类型、判定、定价、提供方故障及之前的轮次请参阅 [绑定参考](../../../runtime/README.md#use-the-installed-python-wheel)。
