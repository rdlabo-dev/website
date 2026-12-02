---
title: "兼容性与限制"
sourceRevision: "eabce73d3a2453218f8df88a57e0edc701428356d16b61eb18fd6b8065336747"
---
# 兼容性与限制

目标系统是 Cloudflare Workers，而不是独立的 Node.js 进程。该 Node.js 配置使用了 workerd `1.20261012.1`版本，兼容日期为`2026-10-17`，没有使用任何额外的标志。其他日期和标志则不在该配置中涉及。WebView 并不包含 workerd 或 V8 引擎；iOS 系统使用的是自己的 JavaScript 引擎。

发布采用[优先验证远程执行应用的门槛](../CONTRIBUTING.md#remote-first-application-release-gate)。默认网络策略将服务端实现留在已部署的 Worker 上。移动应用通过验证，并不表示已实现与 Workers 或 Node.js 的完全兼容。本地 API 的完善独立推进，目前仍有以下限制。

## 原生宿主

| 宿主              | 范围                                                                                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS 嵌入功能     | 0.1.7 `WorkersIOS` 是 SwiftPM 系列产品，适用于 UIKit/SwiftUI 环境。在移除 UIKit 控制器之前，应先关闭相关窗口；使用 SwiftUI 时，界面会自动关闭。                                                 |
| Android 系统嵌入技术 | Maven Central SDK `io.github.rdlabo:cf-workers-native-android:0.1.7`。需要 WebView 支持 `MULTI_PROFILE`；一次只允许一个 SDK 页面，持久化的 SDK cookie 与宿主 cookie 隔离。 |
| Capacitor         | 已集成现有的 Capacitor8 功能，并已通过 8.5.3 版本的测试；请使用此路径来加载一般的原生插件。                                                                                          |

npm 预览版的名称是`cf-workers-native`；请使用与官方版本完全匹配的本地依赖项，这些依赖项可以在[依赖项列表](native-embedding.md#dependency-setup)中找到。请使用文档中规定的兼容的 JavaScript/本地依赖项集；这些依赖项并未包含在早期的`workers-capacitor@0.1.1`版本中。这两种版本都会在 30 秒后检测到启动失败的情况。它们共享相同的运行环境和构建工具，因此仍然受到某些 API/框架限制的影响。关于平台的行为细节，请参考[嵌入方式及生命周期管理](native-embedding.md)；关于特定主机环境下的验证信息，请参考[验证范围](native-embedding.md#verification)。

## Node.js

整个 Node 的兼容性尚未完全实现。成功导入某个模块并不会使得该模块具有与原始模块相同的功能、验证机制、状态管理、调度方式或引擎行为。

整个模块的状态仍为**进行中**，包括现有契约已通过的模块。发布验证仅覆盖已实施的场景，未测试的操作并未因此获得认证。下列缺失 API、已知差异和待验证的操作在发布后仍待处理。

| 功能领域                                              | 行为与限制                                                                                                                                                                                                                                                                        |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| path, querystring, string_decoder, buffer, timers | 实现固定的 Workers 配置文件功能。Workers 的接口实现仍然保持固定不变；例如，matchesGlob 函数会继续执行原有的拒绝操作。                                                                                                                                                                     |
| HTTP 和 net                                      | 采用内存服务器调度机制；无需在操作系统上运行监听服务器。出站 TCP/TLS 通信需要依赖原生传输协议来实现。                                                                                                                                                                                              |
| fs / fs/promises                                  | 支持只读嵌入文件及每个请求独立的内存 `/tmp`，包括写入、文件描述符和 FileHandle 操作。与 Workers 一样，不支持 Watch。完整的文件系统语义仍在审查中。                                                                                            |
| module                                            | 内置的注册表功能有限；使用 createRequire 时，仅支持 VFS JSON 格式的数据加载。可执行的模块必须被打包在一起；不支持任意的动态解析方式。                                                                                                                                                   |
| process, console, util / util/types / sys         | 该过程包括配置设置、环境文件的加载以及标准流的处理；而“abort”“reallyExit”和“getBuiltinModule”这些功能则尚未实现。此外，引擎的 introspection 功能、调用点的追踪功能，以及主机对象的检测功能，都与 Workers 的功能并不相同。                                                                      |
| crypto 和 zlib                                   | 已选配置覆盖随机数、Hash/HMAC/PBKDF2/HKDF/scrypt、秘密密钥与非对称密钥、签名、素数，以及 Brotli/Zstd 流式处理。X509Certificate 解析、字段与检查依照固定版本 Workers 的限制实现。其他算法及完整的加密和编解码行为一致性仍待补齐。   |
| TLS 和 HTTP 的内部工作原理                            | 直接 TLS 与 STARTTLS 使用经过身份认证的原生传输，并区分 close_notify 与连接截断。STARTTLS 会像 Workers 一样提前发出 secureConnect 通知，但应用 I/O 仍须等待证书验证。完整的类与状态验收仍待完成。 |
| WebSocket                                         | OwnedWebSocket 和 WebSocketPair 实现了对 WS/WSS 的原生支持，能够接受、关闭连接，并支持数据压缩和附件处理。附件大小的限制有明确的边界；整个 API 的接受功能仍然开放。                                                                   |
| 流（Streams）                                           | 在所有宿主上，自有实现都提供字节流，并复现已测试的 Workers tee 取消和 pipeTo 中止行为。整个模块仍待验收。                                                                                                                            |
| async_hooks                                       | 经过转换的异步函数能够保留其作用域内的存储数据。而未经转换的原生异步回调则会被拒绝执行；此外，动态代码的执行以及请求源隔离功能也并未得到完全支持。                                                                                                               |
| diagnostics_channel                               | 已实现了同步的通道/存储合约；异步传播则受到异步钩子限制的影响。                                                                                                                                                                                  |
| worker_threads                                    | 提供 Workers 桩实现和本地 MessagePort 行为，不提供 Node 线程。在受信任事件的标记、宿主对象序列化和全局对象身份上仍有差异。                                                                                                                                                   |
| DNS                                               | 已实现 DNS-over-HTTPS。尚不支持为 Service Binding 和 Hyperdrive 覆盖合成地址。                                                                                                                                                                                      |
| events                                            | [WebView 事件支持范围](../src/compat/events/README.md)包括 EventEmitter、中止与迭代辅助函数、经过转换的 AsyncResource 传播和进程警告投递。原生异步行为与 V8 内省仍受限制。                                                                             |
| 其他模块                                     | 虽然已经实现了一些相关的实现方式以及共享契约机制，但整个模块的接受度仍然有待提高。仅仅保证命名空间的相等性是不够的。                                                                                                                                                          |

[WebSocket 数据附件的边界限制](../src/browser/websocket/README.md)仅适用于那些依赖于引擎内部表示方式的序列化数据。这一限制并不免除对支持的数据类型、快照隔离机制、常规数据大小限制、TLS 认证以及网络行为的约束。

具体的缺失或多余的导出内容信息保存在[surface-gaps.json](../demo/tests/experiments/node-compat/surface-gaps.json)文件中，这些文件与[固定的导出内容](../demo/tests/experiments/node-compat/exports.json)相对应。这些文件被视为最终确认的依据；本指南并不会重复列出所有导出内容。请运行`npm run build`，然后再运行`npm run test:node-inventory --prefix demo`来进行验证。行为契约的相关代码位于`src/compat`目录下，每个实现方案都对应着相应的行为契约代码。

### 完成情况评估

进口审核时会将导出名称以及对应的 JavaScript 类型与已注册的 Workers 配置文件进行比对。如果审核通过，则意味着没有新的功能出现缺陷；但这一审核并不能确保整个模块之间的兼容性。特别是，如果某个函数被对象替代了，那么即使导出名称保持不变，这也仍然属于功能缺陷。

在执行`npm run build`之后，需要运行`npm run test:node-completion --prefix demo`，以重新生成`demo/artifacts/node-inventory/completion.json`文件。该报告涵盖了 Chromium 和 WebKit 版本中所有的依赖模块，能够区分那些存在表面差异的模块与那些虽然存在关联但未被认证过的模块，并记录下下一步的调查依据。如果缺少某些引擎、模块、类型审计数据或配置文件与报告内容不匹配，那么生成报告就会失败。可选的报告生成标志 `--require-complete`会排除仅包含表面差异的证据；因此，不应使用该标志来将报告生成功能用于生成兼容性证书。

剩余工作可按原因分为以下几类：

- **尚待实现的部分：** `crypto`、`zlib` 以及虚拟文件系统的剩余语义仍需逐项实现并验证。目前缺失并不代表技术上无法实现。
- **尚待对齐的行为：** 其余的流生命周期和模拟 DNS 行为还需要专门的适配器和契约，仅导出相应名称并不足够。
- **引擎边界：** 代理和 Promise 的内省、原生异步延续钩子以及可信 MessagePort 的身份标记均存在可观察的差异。构建时转换或原生桥接需要明确范围，并单独验证。
- **Workers 桩实现：** 保留固定版本运行时中实际的空操作或拒绝行为。不要仅因桌面 Node 暴露了某项能力就为它实现支持。
- **尚待验证的部分：** 即便已对齐导出项，也必须验证整个模块的操作、原型及原生环境下的行为后，才能视为完成。

编解码器选项的 getter 可以在原生处理前修改输入或字典，这些常规修改会保留。可调整大小的 ArrayBuffer 与可增长的 SharedArrayBuffer 视图会像 Workers 一样在转换时创建快照。如果选项 getter 转移了固定长度的 ArrayBuffer，则存在更窄的引擎边界：Workers 在缓冲区分离后仍能保留原生后备存储，而 JavaScript 无法恢复紧邻转移前发生的修改。本地快速编解码器遇到这种情况会抛出 `TypeError`，不会悄悄压缩空数据。请避免在选项 getter 中转移输入或字典缓冲区。其他编解码选项和生命周期行为仍应满足约定。

请运行以下命令来进行测试：`npm run test:node-boundaries --prefix demo`，以测试反例；同时运行`npm run test:events --prefix demo`，以测试 Workers 事件的基线及实现情况。`node:events`的处理流程是通过[WebView 事件接口](../src/compat/events/README.md)来完成的；关于事件通知和微任务调度方面的处理则与该接口共享。这些测试会对比普通 Vite/esbuild 导入模块在页面内以及专用 Workers 中的表现。引擎的检查以及未转换的原生异步处理机制仍然保持清晰明了；不过，遵循这一接口规范并不能保证所有 Workers/Node 模块都能得到正确的处理。

[其他兼容性配置](../src/compat/expansion/README.md)涵盖 console 桩实现、sys/util 别名、部分加密操作、请求级 `/tmp`、秘密密钥 KeyObject、Brotli/Zstd/CRC32、文件系统元数据、流取消、模块元数据以及 HTTP 辅助函数。运行 `npm run test:node-expansion --prefix demo`，对照固定的 Workers 版本执行实时差异测试。CI 会将其与现有的事件测试一起运行。原生验证先用 `npm run test:events:native:prepare --prefix demo` 准备安装好的使用方应用，再运行 `npm run test:node-expansion:native --prefix demo -- ios <simulator-uuid>` 或 `npm run test:node-expansion:native --prefix demo -- android <emulator-serial>`。原生报告在 `demo/artifacts/node-inventory/native-expansion/` 下记录待测版本的哈希及已安装压缩包的标识。

Workers 中不具备实际功能的模块不会因此获得设备能力：没有 VM 隔离环境、创建进程、V8 堆访问、UDP 套接字或操作系统终端。`node:test` 公开的是 Workers 的模拟 API，不提供 Node 的完整测试运行器。

## Workers API 与绑定

- 不支持 `passThroughOnException`、本地 WorkerEntrypoint/RPC、Cache API 或 HTMLRewriter。本地也不模拟定时任务、队列或工作流的生命周期。
- 仅部分支持 `cloudflare:workers`。隔离分派器更新当前全局环境共享的 `env` 代理，直接执行模式不会填充它。它不按请求隔离，首次分派之前也没有值；优先使用 Fetch Handler 参数。DurableObject 仅提供构造函数外壳，并不提供本地 Durable Objects 运行时。
- `Request.cf`文件会保留用户输入的值；它不会生成 Cloudflare 所需的元数据。
- [本地 KV 存储](kv.md)使用设备存储，无需通过云复制或绑定 RPC 来实现数据同步。
- D1、Hyperdrive、R2、Service Bindings、Queue 生产者以及[其他云服务](cloudflare-bindings.md)均通过已部署 Worker 的 HTTP 处理程序远程执行，不提供这些服务的本地实现。不支持本地 ASSETS，请显式配置远程资源策略。

## 原生网络通信

HTTP/1.1 框架、重定向操作以及响应解析功能均通过 JavaScript/Wasm 来实现。原生代码则负责处理 TCP/TLS 协议相关逻辑，以及 WebView 的生命周期管理。每个 HTTP 请求都会使用`Connection: close`方式进行传输；在发送请求后不会自动进行重试操作。

- HTTPS 要求通过 Content-Length 或分块编码确定消息边界。字节桥接层无法区分经过认证的关闭与传输截断，因此会拒绝以 EOF 定界的 HTTPS。明文 HTTP 支持 EOF 定界。
- 传输层会解析尾部字段，但不会将它们作为 Fetch 响应头公开。此 HTTP/1.1 传输层不支持 HTTP/2、协议升级或 CONNECT。
- 套接字单次读写上限为 64 KiB。所有信息性响应头、最终响应头与尾部字段的文本合计最多 64 KiB。读取量由消费方需求决定。
- 在浏览器中执行时仍受浏览器 CORS、请求头与 cookie 策略限制。原生传输层不保证与浏览器相同的 SameSite 或 CSRF 防护。
- 操作系统终止应用时，后台工作也可能中断。部分场景已在真机上测试，但仍需分别验证自己的应用在设备上的行为、WebView 崩溃恢复与内存压力。

## 文档渲染

远程 HTML 渲染是在应用本地地址进行的——在 iOS 平台上为`capacitor://localhost`，在 Android 平台上为`https://workers-sdk.local`；通常情况下，在 Capacitor Android 应用中则使用`https://localhost`。远程执行方式可以将服务器代码和云服务保留在 Worker 中运行；同时，这种方式不会将 WebView 变成目标网站的本地地址，也不会提供所有浏览器级别的认证功能。需要注意的是，这里强调的是渲染效果，而不仅仅是 HTML 页面的正常显示。

### 应用集成的限制

| 功能                                        | 当前支持范围                                                                                                                                                                                                                                    | 集成建议                                                                                                                                                                                                                                                                                         |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Better Auth 推断客户端基准 URL   | 该应用在 iOS 平台上无法成功初始化，原因是 Better Auth 拒绝了`capacitor://localhost`这个域名。而 Android 平台的 HTTP(S)请求则不会遇到这种问题。                                                               | 一个明确的 HTTPS 认证端点可以初始化客户端，但完整的登录/ Cookie 验证流程尚未完成。不要认为仅仅设置了这个端点就完成了迁移过程。请参考[相关文档](../demo/tests/upstream/flare-stack-blog/README.md)。                                               |
| 通行密钥 / WebAuthn 与 PRF                    | 在两种测试平台上，使用原生按键进行注册功能均无法正常工作。Chromium 浏览器的虚拟认证功能也并未提供原生支持。                                                                                               | 原生凭证的整合、应用/域的关联关系，以及 PRF 的可用性都需要进行单独的验证。远程渲染无法绕过依赖方的原始验证机制。原生支持的实现暂时无法实现，不过技术上来说也不是不可能。请参阅[认证边界相关说明](../demo/tests/upstream/pknotes/README.md)。 |
| Void React Pages                               | Void 框架的 1.1.12 版本涵盖了远程 D1 流程的处理方式，并且明确允许使用公开的 GET 请求方式进行数据访问。这些功能在 iOS 模拟器和 Android 模拟器中都能正常运行，包括 SSR 和 hydration 技术。不过，其他由 Void 框架支持的、需要全 Worker 模式进行处理的场景则尚未经过验证。 | 在 iOS 系统中，请使用 1.1.12 或更高版本的插件来进行自定义导航操作。详情请参阅[Void 的集成与验证范围说明](void.md)。                                                                                                                                                                                                |
| 外部浏览器 OAuth 认证                         | 这个示例验证了合成式本地证书、公共 HTTPS 证书颁发机构、PKCE 机制、回调处理以及会话交换等功能的使用情况，其中还使用了真实的 iPhone 设备进行测试。不过，该示例并未涉及真实服务提供方的政策设置、刷新令牌的存储方式，以及冷启动状态下的会话恢复机制。                 | 在可能的情况下，请使用提供商的原生 SDK。系统浏览器中的 Cookie 不会自动与 WebView 共享。详情请参阅[认证示例](../demo/authentication/README.md)。                                                                                                                     |
| Analytics Engine 和其他仅在云端提供的服务 | Analytics Engine 在 Cloudflare 上执行，没有本地数据集实现。运行 Counterscale 的线上场景需要已开通的账户、事件数据和具有分析读取权限的令牌。                                                                 | 将特权令牌保存在后端，并对设备请求进行认证。默认的 CI 认证机制并不包含实时分析功能。详情请参阅[Counterscale 配置](../demo/tests/upstream/counterscale/README.md)。                                                                                    |
| 图像优化与设备性能提升      | OpenNext 测试环境涵盖了本地工作环境下的使用情况，同时也在实际 iPhone 设备上进行了 Cloudflare IMAGES 的渲染测试。性能测试数据来自单次调试运行的结果；实际 iOS 设备上的内存使用情况则未被测量。                                                   | 在提出性能相关声明之前，请先确认生产环境的配置情况，并测试在各种物理设备上的启动时间和内存占用情况。详情请参阅[OpenNext 的缺陷列表](opennext.md#current-gaps)。                                                                                                                  |

这些第三方插件能够执行特定的用户操作流程，而无需编辑应用的源代码；不过，这些插件并不能代表所有功能或未来版本的表现。大多数情况下，这些插件会使用本地 WorkerD 作为远程后端接口，并采用 HTTPS 协议进行通信。而 Live Analytics Engine 以及 OpenNext 公共-HTTPS D1/Images 场景则被明确列为特殊配置情况。在将结果应用于生产环境之前，请务必参考[相关场景说明](../demo/tests/README.md#application-acceptance)。

有关导航、表单上传、重定向、信任机制以及生命周期相关限制的详细信息，请参考[原生文档说明](native-rendering-api.md#scope-and-limits)。关于浏览器 Service Worker 的比较结果，明确要求 WebKit 在重新播放 POST 请求时忽略相关数据，并返回`redirected: false`用于表示重定向操作并未发生。其他所有要求仍然需要得到满足；这些要求旨在反映浏览器的局限性，而非不支持的功能。iOS 使用了不同的原生方案桥接方式。因此，浏览器测试的结果并不能替代 iOS/Android 系统的验证工作。
