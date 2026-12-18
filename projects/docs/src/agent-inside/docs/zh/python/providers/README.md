---
title: "选择连接方式"
sourceRevision: 6e371b72852323fad231f2ff12265f79737136a76af6401cf9fd7b505db4bb49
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

对于不同的端点，需要向`Agent(model=primary, reviewer=judge)`传递两个提供者。只有将对话内容以及相关证据发送给经过授权的审核人员才是正确的做法。为了重复使用HTTP连接，需要将`client=`与应用程序拥有的`httpx.AsyncClient`一起传递给`openai_compatible`。在所有操作完成后，应在应用程序中关闭该客户端。如果没有客户端，那么适配器会为每个请求创建一个新的客户端，然后再将其关闭。

```python
from agent_inside import Agent

async def ask(model, reviewer, question):
    agent = Agent(model=model, reviewer=reviewer)
    async for event in agent.stream(question):
        if event["type"] == "run.completed":
            result = event["result"]
            if result.status == "completed":
                return result.text
            raise RuntimeError(result.error_code or result.status)
```

只有最后一个流事件包含最终结果，之前的事件只提供进度元数据。如果可能提前退出迭代，请使用 `contextlib.aclosing`。取消 Python 任务仍会引发 `CancelledError`。关联恢复后的运行时，请再次传入受信任的不透明 `run_id`。操作标识应单独管理。需要确认时，检查 `status` 是否为 `interrupted`；提供商失败时，检查 `error`。仍可获取详细的 `finish_reason`。详情请检查 `error_code` 和 `retry_after_ms`。

## 实现提供方

这两种方法都可以是同步的，也可以是非同步的。你的适配器会调用模型，并将模型的响应结果转换为Python种数值形式。

- `generate(question, *, tools, history, tier, system)` 接收了以名称命名的工具。将地图 `tier` 映射到你的模型中，并将指令、对话以及工具传递给它。返回诸如 `{"calls": [{"name": "stock", "args": {"sku": "red"}}]}` 或 `{"text": "12 red bottles"}` 这样的结果。运行时会执行被接受的请求，并在下一次运行时在 `history` 中提供相应的结果。
- `review(question, proposal, *, tools, history, rubric)` 接收 **一个** 调用（`{"name": "stock", "args": {"sku": "red"}}`）或回答（`{"text": "..."}`）。请根据问题、评审标准和证据进行核对。`tools` 映射只包含当前提供的工具。带注解的读取操作包含 `outputSchema`。返回 `"accept"` 或表示需要修正的判定，例如 `"retry"`。`"arguments"` 仅用于调用。[SQLite 示例](../examples.md) 总是接受其固定提案。接入实际服务的适配器需要独立审核。

对于令牌限制而言，需要将每一轮的生成结果用`Metered(value, tokens)`包裹起来，然后再将其提交给`agent_inside`进行审核。如果没有完整的计数结果，那么总的token 数量就无法确定。有关输入类型、评判标准、价格、服务提供商的问题以及之前的轮次信息，请参考[具有约束力的参考依据](../../../runtime/README.md#use-the-installed-python-wheel)中的相关内容。
