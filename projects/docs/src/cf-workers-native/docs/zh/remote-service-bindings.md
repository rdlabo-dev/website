---
title: "远程 Service Bindings"
sourceRevision: "de0a93fe79897195ebe6ca890158ab77d1b318b2dde7d93619ff17cc28cd532d"
---
# 通过远程 Service Bindings 分派请求

## 执行单元与状态

该单元负责在构建时生成 HTTP 分派逻辑：现有 Worker 的 fetch 处理程序在使用 R2、配置为远程的 KV、Service Bindings 或 Queue 生产者时，会通过此逻辑执行。仅使用 KV 的请求只有在路由被选为本地执行且绑定策略为本地时才使用本地存储。远程绑定方法在已部署的 Worker 内按原样执行。此功能不会在 Capacitor 中安装本地 R2、KV 同步机制、客户端 RPC 代理或队列消费者。

该组件的集成基准版本为 Miniflare `5.20261012.0-beta`版本，兼容日期为`2026-10-01`。虽然该组件支持浏览器集成，但并未获得原生传输技术的认证。

有关 Durable Objects、AI、Workflows、通用远程绑定名称和资源执行策略，请参阅[其他 Cloudflare 绑定和远程 ASSETS](cloudflare-bindings.md)。

## 配置

可以使用现有的“Worker”配置项及其相关的“Wrangler”配置，结合 Vite 或 esbuild 插件来使用。

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  execution: [{ method: "*", path: "/settings/*" }],
  kvExecution: { SETTINGS: "local", SHARED: "remote" },
});
```

这个示例假设已经存在 `/settings/` 目录下的注册信息，这些注册信息的实现细节以及所依赖的组件都已经被打包到了设备中。请根据应用的需求来调整相关设置；更多详细信息请参考[执行配置](cloudflare-bindings.md#choosing-execution)。

编译器能够识别`r2_buckets[].binding`、`kv_namespaces[].binding`、`services[].binding`以及`queues.producers[].binding`这些配置项，其中包括那些具有名称的 Wrangler 环境配置。该工具支持 JSON、JSONC 和 TOML 格式的数据描述。现有的 D1 和 Hyperdrive 绑定方式仍然被支持。只有名称会被纳入构建分析过程中；资源 ID、凭据以及连接字符串则不属于运行时客户端配置的范畴。

对于非标准配置的位置，需要提供`workerConfig`配置。具体的`r2Bindings`、`kvBindings`、`serviceBindings`和`queueBindings`数组仅能覆盖相应类型的配置。如果采用路由选择数组或全 Worker 本地执行方式，则需要将每个已发现的（或明确列出的）KV 名称的`kvExecution`设置为`local`或`remote`。如果缺少相关配置、名称未知或值无效，则构建将失败。默认情况下，所有请求都通过远程方式处理，且 KV 相关的配置也默认为远程方式。`kvBindings`列表记录了名称，而`kvExecution`则决定了这些名称的存储位置。对于 R2、Service Bindings、Queue 生产者、D1 和 Hyperdrive 等组件，服务器是必不可少的。那些同时存在于 KV 名称和服务器绑定中的名称，只会以服务器方式进行处理。

执行位置决定了绑定实例的归属：

- 如果显式选中的路由仅使用 KV、可在本地执行，且绑定配置为 `local`，则使用运行时的 `env`。未选中的路由仍在远程执行。
- 仅使用 KV 的路由如果用到任何 `remote` KV 绑定，请求便会分派给现有 Worker。此次请求的所有操作均使用远程环境。
- 同时使用 R2 和 KV 的路由作为一个整体请求分派。两种绑定都由原有 Worker 处理，并使用云端 KV。该处理程序不会有任何一部分在本地执行。
- 保守地回退到远程执行整个 Worker 时，所有路由都在远端运行，包括仅使用 KV 的路由。查看构建报告可确认该决定。

通过现有的功能 API 提供本地 KV 存储功能，使用与 Wrangler 相同的绑定名称。系统会自动识别相关名称，而无需手动指定设备存储实例。如果缺少`env`配置，系统不会自动切换到云端的 KV 存储。此外，不存在云端与设备之间的同步机制。`localBindings`仍然可用于其他明确指定的本地绑定；而 KV 存储则采用`kvExecution`方式进行处理。在`localBindings`中声明远程 KV 存储名称会导致构建错误。`local`策略允许本地执行任务，但不会覆盖其他服务器依赖项或全 Worker 模式下的备用方案。

```ts
import { openFeature } from "cf-workers-native/shared/contracts";
import { LocalStorageKV } from "cf-workers-native/cloudflare/bindings/kv";
const kv = await openFeature(new LocalStorageKV("my-app-settings"));
// 将 env: { SETTINGS: kv.api } 传给 workersCapacitor；SETTINGS 必须与 Wrangler 中的名称相同。
// 关闭时执行：await runtime.dispose(); await kv.dispose();
```

含有函数的绑定即使设置了 `prefer: "worker"` 也会直接执行。这沿用了[本地 KV 的执行约定](kv.md)，并不会将绑定作为 RPC 调用传给 Dedicated Worker。远程请求仍会在本地执行前选出，使用已部署 Worker 自己的绑定，而不会使用本地 `env` 实例。

```ts
const runtime = workersCapacitor({
  baseURL: "https://local.invalid/",
  prefer: "worker", // 本地 env 包含函数时，选择直接执行
  env: { SETTINGS: kv.api }, // 使用 Wrangler 中声明的绑定名称
  remote: {
    origin: "https://your-existing-worker.example",
    getToken: () => existingSession.accessToken,
    maxBufferedBodyBytes: 8 * 1024 * 1024,
  },
});
```

经过筛选的请求会按照原始的路径、查询方式、方法和数据体，直接由该源服务器处理，而不会在本地执行。那些被明确允许的独立路由请求则仍会在本地处理。如果无法证明分区的做法是安全的，那么整个工作线程就会被远程调度。有关具体的决策细节，请参考`workers-capacitor-server.json`文件。Wrangler 队列消费者配置强制要求使用全 Worker 模式进行任务处理，包括仅由消费者自身处理的任务；队列处理任务则必须保留在服务器上进行处理。应用内部绝不会启动任何队列处理任务的操作。

## 上传与内存

浏览器默认情况下，上传文件以及进行重定向操作时所缓冲的数据量最大为 8MiB。`maxBufferedBodyBytes`参数可以接受以字节为单位的非负数整数值；当值为零时，系统只允许上传空体数据。如果上传的数据量超过该限制，则上传操作会被取消。缓冲后的数据会被复制到有限大小的存储空间中，而不会保留那些可能更大容量的后台缓冲数据。对于手动或错误情况下的重定向操作，系统会直接处理流数据，而不是进行缓冲处理，以便能够重新播放这些数据。

这个限制条件针对的是传输缓冲区的大小，而不是应用的总内存容量、并发请求数量、调用方分配的二进制数据，或是Dedicated Worker 桥接层。在分配资源之前，请先考虑应用的大小和并发能力。对于较大的 R2 对象，可以在现有的 Worker 中实现多部分上传功能，从而将每个请求的处理时间控制在预算范围内。该适配器不会自动分割上传任务、重试失败的写入操作、终止被中断的多部分上传会话，也不会撤销因请求失败而产生的操作结果。

## 安全性与行为语义

在部署的 Worker 组件中，应保留身份验证、租户/对象所有权管理、验证机制以及速率限制和允许的操作列表。客户端选择器是一种优化和代码分离的手段，并非用于权限控制的边界。访问权限和 RPC 调用仍然在该 Worker 组件中完成；该功能不会创建任何公开的绑定/RPC 端点。服务 RPC 调用由现有的 HTTP 处理程序根据其所拥有的权限来执行。

原生 Cookie 和重定向机制使用的是相同的传输方式。不过，仍然需要保留 CSRF 检查机制；仅仅重新映射原始 URL 和参考 URL 是不够的，因为这并不能确保系统的可信性。此外，HttpOnly 属性也无法阻止被攻破的应用脚本发起经过身份验证的请求。请参阅[D1 安全协议](d1-transparent-migration.md#shared-transport-security-and-upload-limits)以获取更多详细信息。

Cloud KV 保留了其云级的一致性模型。队列支持至少一次交付机制：消费者必须能够幂等地处理重复的消息 ID。从“入队”操作获得成功的 HTTP 响应，并不意味着下游处理已经完成。网络故障或取消操作也不会导致“写入/入队”操作失败。客户端不会自动进行重试，也不会在离线状态下继续处理队列中的消息。

## 验证

运行 `npm run build` 和 `npm test`，然后在 `demo` 中运行 `npm run test:service-bindings`。最后一项以 Chromium/WebKit、Vite/esbuild、直接／Dedicated Worker 执行以及选择性／整个 Worker 构建的 16 种组合，运行真实的 workerd R2 桶、KV 命名空间、HTTP/RPC 服务及队列消费者。测试检查服务器状态、R2 的范围请求／条件请求／HEAD／分片／删除、KV 元数据、服务 HTTP/RPC、队列发送及批量投递、授权拒绝、发送前上传限制、离线本地路由与客户端构件排除。结果写入 `demo/artifacts/service-bindings/report.json`。

这些浏览器运行时会拦截所有通过 HTTPS 进行的请求，并将这些请求传递到本地的 Worker 中进行处理。Vite 开发环境在启动时会进一步验证在直接模式/Worker 模式下的本地以及 HTTP/RPC 路由配置。

使用现有原生测试工具复现：

```sh
node demo/tests/experiments/d1/native-server.mjs --services
# 保持服务器运行，在另一个终端中执行：
node demo/tests/experiments/d1/native-prepare.mjs --services
node demo/tests/experiments/d1/native-run.mjs ios <simulator-id> --services
node demo/tests/experiments/d1/native-run.mjs android <emulator-id> --services
```

在安装新的压缩包时，可以使用 `--refresh`参数，从而复用现有的服务原生消费者所使用的本地构建目录。此外，该工具会重用 D1 测试应用标识；请不要在同一设备上同时运行 D1 测试和服务原生测试。

## 各平台的参考资料

- [Wrangler 配置](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)
- [Cloud KV 的行为特征](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
- [HTTP 服务](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/)
- [服务 RPC](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/rpc/)
- [队列消息的投递保证](https://developers.cloudflare.com/queues/reference/delivery-guarantees/)
