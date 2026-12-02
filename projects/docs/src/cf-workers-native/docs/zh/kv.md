---
title: "Workers KV"
sourceRevision: "a913662843c0a6ceea8859d7bd89a492ae797929673df489eca15c223c4759ea"
---
# 本地 KV 绑定

`LocalStorageKV`通过通用的功能主机实现了`kv.local.v1`接口。该 API 使用了 Workers KV 方法的命名方式，并进行了重载处理。WebView 的`localStorage`功能能够将每个值与其元数据以及有效期一起保存下来。应用会选择一个稳定的命名空间；而功能卸载时，也不会删除应用中的数据。

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";
import { openFeature } from "cf-workers-native/shared/contracts";
import { LocalStorageKV } from "cf-workers-native/cloudflare/bindings/kv";
import worker from "./worker";

const kv = await openFeature(new LocalStorageKV("my-app-settings"));
const runtime = workersCapacitor({
  worker,
  baseURL: "https://example.com/api",
  env: { KV: kv.api },
});
// 关闭应用时执行：runtime.dispose(); await kv.dispose();
```

该 Worker 可以将这种绑定作为导出的 `KVNamespace` 使用。同样的 Worker 也可以使用实际的 Workers KV 绑定方式。这种设置采用直接执行的方式：带有函数的绑定目前无法跨越隔离的 Worker 结构克隆边界。绑定相关的 RPC 操作则属于独立的传输任务；这种实现方式并不会改变共享的宿主或运行环境。

使用构建生成的分派逻辑时，默认网络模式会让 KV 操作留在已部署的 Worker。若要使用本地 KV，请通过 `execution` 数组显式选择相关路由（独立应用也可将整个 Worker 设为 `"local"`），再在构建插件中通过 `kvExecution: { KV: "local" }` 或 `kvExecution: { KV: "remote" }` 配置每个 Wrangler KV 名称。策略缺失或无效会导致构建失败。使用 `local` 时，按上文所示通过 `env` 提供实例；`remote` 会将仅依赖 KV 的路由分派给 Worker。如果 R2 或其他服务端依赖使处理程序在远端执行，则整个请求都使用已部署的 Worker 及其云端 KV。本地与云端的数据相互独立，详见[分派指南](remote-service-bindings.md)。

## 支持的 API

| 操作                   | 行为                                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `get(key, typeOrOptions?)`  | 默认/明确的文本格式、JSON 格式、ArrayBuffer 以及字节流格式的数据结果；如果某些键缺失，则返回 null。                                              |
| `get(keys, typeOrOptions?)` | 最多可包含 100 个键；结果可以是文本或 JSON 格式的数据，对于缺失的键则可以使用 null 表示。                                                               |
| `getWithMetadata`           | 仍然采用单条记录/批量读取模式，同时会附带元数据信息；如果某条记录无法读取，则会返回 `{value: null, metadata: null}`；如果批量记录中的某条记录无法读取，那么对应的结果就是 null。 |
| `put(key, value, options?)` | 字符串、ArrayBuffer、带有类型信息的字节视图或字节流；可选的 JSON 元数据，以及绝对的/相对的过期时间设置。                          |
| `delete(key)`               | 同时删除值、元数据以及过期信息；如果没有键的话，那也没关系。                                                                |
| `list(options?)`            | UTF-8 编码下的键排序方式、前缀的使用、限制范围（1–1000）、连续字符的处理方式、元数据管理以及过期机制                                                |

`expirationTtl`和未来的绝对`expiration`时间至少需要持续 60 秒。当这两个参数都存在时，TTL 会决定最终的过期时间。TTL 的计算在输入数据被收集并编码之后立即开始，就在数据发布之前。如果某个记录的过期时间早于发布时间，那么该记录会被拒绝发布，同时之前的值仍会被保留。在读取或列出数据时都会检查记录的过期时间，包括在新会话期间也是如此；过期的记录会被自动删除。如果进行覆盖操作且没有指定选项，那么之前的元数据以及过期时间也会被删除。游标是与命名空间和前缀绑定的本地标识，无法在 Cloudflare 系统中使用。游标在返回最后一个键之后才会恢复工作；删除之前的条目并不会跳过下一个键。在并发写入的情况下，列表操作并不具备事务性特性，即无法一次性获取所有数据。

## 实现中的保护措施

绑定实现自身会进行验证，无需依赖测试。无效的键、读取模式、选项、限制、过期时间、元数据和批量模式均会被拒绝。键的 UTF-8 长度须为 1–512 字节，且不能为 `.` 或 `..`；值最多 25 MiB，序列化后的元数据最多 1024 字节。浏览器实际存储配额可能小得多。可传入有效的 `cacheTtl`（至少 30 秒），但这不会启用本地读取缓存。遇到未知选项字段会报错。

字节流采用 Base64 编码方式进行存储，且在发布任何记录之前都会先检查其大小是否合适；解码后的数据块不会被保留，也不会被合并到第二个完整的字节缓冲区中。如果输入数据失败或过大，旧的记录仍然会被保留下来。值、有效期以及元数据都会被序列化后一起写入存储系统；而配额或安全相关的错误则会在没有内存备份的情况下继续存在。返回的数据以及元数据都是独立的副本。如果`localStorage`功能不可用，则会抛出`FeatureUnavailable`异常；而属性访问相关的错误则会被继续传播下去。

可选的第二个构造函数参数可以提供一个已存在的`Storage`后端，用于进行确定性测试。这里不会引入任何通用的存储注册表或持久化生命周期抽象层。运行时检查以及后端故障测试仍然位于`tests/unit/kv.test.ts`文件中。

## 兼容性与持久化范围

从 `cf-workers-native/cloudflare/bindings/kv/testing` 导出的 `kvContract` 在实际的本地 workerd 绑定和本地适配器上执行 18 项共享行为测试。较小的 `kv.text.v1` 配置仍可使用 `kvTextContract`。契约提供方需管理独立的空测试命名空间并负责清理，切勿针对应用数据运行这些测试。过期边界与失败路径由其他测试覆盖；workerd 测试套件还会等待实际的最短 TTL 到期。

该配置文件并未实现全球范围的数据复制、最终一致性、区域级缓存机制、生产速率限制或云同步功能。它也不声称能够完全复制 Cloudflare 的内部错误处理机制、分布式排序方式或性能表现。批量响应大小的限制是基于本地序列化规则设定的，并非对 Cloudflare 内部处理机制的复制。KV API 使用的是 TypeScript 语言实现的，并未使用 V8 引擎。

存储按 WebView 的源站隔离。清除应用或浏览器数据、卸载、存储驱逐和更改源站均可能使数据无法访问；不保证密钥加密或操作系统级持久性。Web Storage 底层使用同步调用，对外提供 Promise API。二进制值用 Base64 编码，大值会增加内存和配额开销。流式读取每次拉取最多解码 48 KiB，到达 EOF 或取消后释放编码字符串，但 Web Storage 仍会一次返回整个编码记录。流式写入保留已编码片段直到原子写入存储。记录使用带版本的存储前缀，不提供从早期未发布的纯文本原型迁移的功能。

原生测试在 iOS/Android 模拟器的 WebView 中使用打包资源。Chromium/WebKit 还会验证重新加载文档后的数据持久性。这些测试不保证真机或应用升级后的持久性。

参考 Cloudflare 的[读取 KV](https://developers.cloudflare.com/kv/api/read-key-value-pairs/)、[写入 KV](https://developers.cloudflare.com/kv/api/write-key-value-pairs/)和[列出键](https://developers.cloudflare.com/kv/api/list-keys/)文档。批量读取元数据时缺失条目的形状以及键开头 U+FEFF 的保留行为，均已对照真实 workerd 验证。单键文本读取会保留开头的 BOM，单键 JSON 读取会拒绝以 BOM 开头的 JSON。批量读取则会移除 BOM，包括在解析 JSON 前移除。get 与 getWithMetadata 都复现并测试了这种单键与批量读取的差异。
