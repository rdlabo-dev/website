---
title: "运行时约定"
sourceRevision: "2abd218820f51c815c80bce214eb40a5d2aaa32afe36c5e8b4db1c673bb791be"
---
# 功能约定 API

兼容性的单位是一个**具有名称且已类型化的配置文件**，而不是每个 API 类别对应的基础类。一个配置文件会指定其 API 类型、声明的行为案例、实现方式以及测试内容。实现方式可以是本地的，也可以是委托式的；或者由 workerd 提供，而无需改变合约运行环境。

基础部分由以下三项组成：

| 组成部分                             | 职责                                                              |
| -------------------------------- | --------------------------------------------------------------------------- |
| `Feature<ID, API, Case>`         | 不可变的身份和案例名称；保留原有的 API 结构不变           |
| `FeatureImplementation<Feature>` | 需要实现所有必要的 API 功能，并且必须涵盖每一种可能的情况。             |
| `openFeature` / `runContract`    | 执行回滚操作，清理相关范围，为每个案例创建新的范围，并生成结构化的结果。 |

`FeatureImplementation` 是一个抽象类；生命周期状态由宿主而非子类持有。实现类需要实现 `create(scope)`，不得覆盖宿主的初始化或清理函数。返回的 API 内部可以自由定义类和方法。此处没有通用的 `execute(name, args)` 协议、全局注册表，也没有为绑定和引擎能力提供独立运行器。

## 添加功能

```ts
import {
  defineFeature,
  FeatureImplementation,
  openFeature,
  type FeatureScope,
} from "cf-workers-native/shared/contracts";
import {
  runContract,
  assertContract,
  type ContractSuite,
} from "cf-workers-native/shared/contracts/testing";

interface TextAPI {
  read(key: string): Promise<string | null>;
}
const text = defineFeature<TextAPI>()("example.text", ["missing"]);

class MemoryText extends FeatureImplementation<typeof text> {
  constructor() {
    super(text, { missing: { status: "supported" } });
  }
  create(scope: FeatureScope): TextAPI {
    const values = new Map<string, string>();
    scope.defer(() => values.clear());
    return { read: async (key) => values.get(key) ?? null };
  }
}

const contract: ContractSuite<typeof text> = {
  feature: text,
  cases: {
    async missing(api) {
      if ((await api.read("absent")) !== null) throw new Error("Expected null");
    },
  },
};
assertContract(await runContract(new MemoryText(), contract));

// 也可以在测试之外单独使用同一个宿主。
const session = await openFeature(new MemoryText());
try {
  await session.api.read("key");
} finally {
  await session.dispose();
}
```

实现方式决定了 API 的类型；调用者无法为`openFeature`选择不相关的结果类型。整个套件必须包含相同的功能定义。在`tests/types/features.ts`中的编译时测试会检查是否存在缺失的操作、错误的参数/结果、缺失或虚构的案例，以及不同的功能标识问题。类型检查命令会通过`@ts-expect-error`来检测这些问题；如果某个检查项被忽略，那么构建就会失败。运行时检查还会识别不匹配的功能对象以及不完整的功能实现。与其他 TypeScript API 一样，`any`或显式的不安全类型转换可以绕过静态类型检查中的限制。

每个配置文件应使用唯一的一个定义进行描述，并将其导入所有相关地方。标识符必须能够描述稳定的范围；当合同发生变更时，标识符也需要相应地进行调整，以避免产生冲突。配置文件中的案例名称代表的是行为上的保证，而不一定是方法的名称。配置文件必须明确说明该配置文件**无法**确定哪些内容。仅仅传递其中的一部分数据，永远无法确保与整个 Workers 服务的兼容性。

## 生命周期与要求

`create`操作可以是同步的，也可以异步进行。通过`scope.defer`方法可以立即注册所有资源，这一过程应在等待初始化过程之前完成，因为初始化过程可能会失败。主机会回滚部分初始化操作，并按照相反的顺序释放已成功注册的会话资源。即使某个清理操作失败，系统仍会尝试执行其余的清理操作；重复进行的清理操作则会共享相同的结果。在关闭某个功能时，会先触发`scope.signal`信号，然后再进行清理操作。如果同时发生初始化错误或清理错误，这些错误会被记录在一个 AggregateError 中。

功能作用域既不是请求作用域，也不决定数据寿命。除非外部数据库连接的所有权已明确转移，否则不要将其注册到清理逻辑中。持久化测试提供方必须使用隔离的命名空间并注册相应的清理操作，仅新建作用域无法重置外部服务。每次调用 `create` 时，实现都必须返回独立准备的 API。

在`create`方法中，要求实现的选项是可执行的检查项，而不是未经过验证的能力列表中的字符串数据。如果某个必需的环境设施不存在，则应该抛出`FeatureUnavailable`异常。引擎示例中会检查`WebAssembly.validate`函数，以此来判断某个功能的可用性，并确保其行为符合规范；不过，该示例并不提供或模拟 V8 引擎的功能。

`openFeature`在用于处理会话之前需要完成初始化操作。它不提供预初始化的取消机制、截止时间限制，也不支持任意操作的取消处理。具体的实现方式由应用负责，他们需要自行处理启动过程中的各种操作；测试框架中的超时机制仍然适用。某个功能的销毁操作并不会自动释放所保留的 API 对象。请求的取消和流处理功能则仍然由获取传输层负责处理。

## 结果与 CI 规则

`runContract` 为每种支持的情况都创建一个新的上下文环境，执行相应的操作，并始终会进行清理工作。结果中包含功能 ID、稳定的情况 ID、状态及原因，此外还会显示清理过程中的失败情况。

- `passed`：实际行为符合声明的预期。
- `failed`：设置/验证环节失败；清理操作也失败了，因此报告也会显示这一结果。
- `unsupported`：明确属于本实现方式所宣称的覆盖范围之外的情况，需要提供一个明确的理由来解释为何会出现这种情况。这种情况下，相关操作不会被执行，自然也不会被计为成功。
- `unavailable`：某个必需的环境功能缺失。在这种情况下，任何声称支持的功能都将无法通过验证。

遇到失败或不可用的用例、清理失败或报告中没有通过的用例时，`assertContract` 会拒绝。部分配置可以明确列出不支持的条目；要求全覆盖的 CI 应像演示程序那样，额外断言所有状态都是 `passed`。覆盖范围变更须接受审查，不能以此隐藏失败用例。测试仍由 Vitest 和 Playwright 运行，共享层不依赖测试框架。

## FetchRuntime

`cf-workers-native/capacitor` 导出 `FetchRuntime` 供自定义执行适配器使用。子类实现 `dispatch(request, env, ctx)`，可按需覆写 `ready` 和 `close(): void | Promise<void>` 来启动并清理自身拥有的资源。构造函数不会改写全局 fetch，可直接调用已绑定的 `fetch` 方法。请保留继承的 `fetch`、`drain` 和 `dispose`，以便复用 URL 边界、中止、响应验证、HEAD 归一化和清理行为。`drain` 跟踪后台工作，不跟踪响应体读取。直接执行模式下，释放操作无法强制停止任意处理程序代码。

在应用配置中，请使用`workersCapacitor`模块。那些可重复使用的 Fetch 和 KV 相关接口，是从`cloudflare/workers/testing`以及`cloudflare/bindings/kv/testing`这两个目录中提取出来的，它们被包含在某个包中。用于测试的 KV 接口提供者必须自行隔离并管理自己的命名空间；创建新的作用域并不能清除持久化存储中的数据。
