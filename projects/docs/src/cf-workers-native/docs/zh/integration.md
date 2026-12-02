---
title: "集成 Capacitor"
sourceRevision: "1915798ff91011d23d9112d443021b39438de8d45ebbc9771d9c1ffc4423ea6c"
---
# 将现有 Workers 应用与 Capacitor 集成

对于已经存在的[iOS](native-embedding.md#ios)或[Android](native-embedding.md#android)应用，可以使用相应的嵌入指南来进行操作。该指南适用于 Capacitor 应用，包括如何在启动移动应用时创建 Capacitor 应用，或者如何使用一般的 Capacitor 插件。

使用 Capacitor 将您现有的 Workers 页面转换为适用于 iOS 和 Android 设备的应用。添加移动端版本功能，连接 Worker 组件，并利用 Capacitor 来实现原生界面和插件功能。同时，保持您的云端构建、渲染处理、路由系统、业务逻辑以及认证功能的完整性。

可自行按照下文的[操作流程](#workflow)执行，也可以将[集成提示词](#prompt-to-give-your-ai-assistant)交给能够访问应用仓库的 AI 助手。

主要的成功标准在于能够实现一个功能完备的本地化应用，同时所需的集成工作要尽可能少，而不是需要全新的应用架构。可以继续使用现有的 HTML 文档、链接和表单。SPA 转换、新的客户端路由机制、App Shell 的重新设计、SSR/API 的分离以及 hydration 技术的应用都不是必需的。

## 开始之前

这条路径是为那些拥有 Workers 网页应用并希望添加移动版本的开发者准备的。Capacitor 提供了相关的原生项目支持；而 cf-workers-native 则负责连接现有的 Worker 页面以及与之进行交互。

请提前准备以下内容：

- 请提供您应用的源代码以及已编译好的网页版本。作为第一个示例，可以使用[Hono / Express 页面](../demo/rendering/README.md)或[Void + D1](../demo/void/README.md)。
- 已部署的**测试用** Worker URL，用于访问云端页面、数据和身份验证服务。将 D1 和服务端凭据保留在该 Worker 上。
- Node 以及平台开发工具：可以使用 macOS 上的 Xcode 来进行 iOS 开发，或者使用 Android 平台的工具链来进行 Android 开发。请按照[Capacitor 的环境配置指南](https://capacitorjs.com/docs/getting-started/environment-setup)来设置环境，同时也要注意所使用框架的版本要求。
- 这些是用于移动项目的应用名称和标识符。首次运行时，使用模拟器或仿真器即可。

第一个里程碑是：在应用中展示一个已存在的页面，提供一个可以导航的链接，以及能够成功完成某个表单或数据操作的界面。接下来需要验证整个流程的正常运行情况，包括登录机制以及会话管理功能，这些功能都需要在[验收检查清单](#6-verify-the-existing-application-in-capacitor)中进行验证。对于网络认证功能，可能需要进行移动设备回调配置的相关设置；请在你的应用中完成这一部分的测试。

本指南要求使用移动应用构建工具以及原生项目设置。签名、账户管理、提交申请以及审核等工作，都应在应用开发完成后进行。

## 给 AI 助手的提示词

```text
Follow https://github.com/rdlabo-dev/cf-workers-native/blob/v0.1.8/docs/integration.md
to bring this app to iOS and Android with cf-workers-native.
Preserve its pages, routes and authentication; verify it on the target platforms.
```

请提供目标平台的信息、应用 ID/名称，以及如果有的话，还可以提供现有的测试用 Worker 地址。助手会从仓库中自动提取相关条目、框架和脚本等配置信息，只会询问那些尚未提供的产品选项，或者那些助手无法自动提取的信息。

## 操作流程

请按照以下安全和验证步骤进行操作。对于云部署和应用发布来说，需要用户的明确授权。

1. 请检查应用的配置，选择原生 HTML 渲染方式，或者仅支持数据获取功能的集成方案。
2. 在应用中安装 Capacitor 和此软件包。
3. 配置原生构建方式，并连接现有的 Worker 组件。
4. 请确认系统行为未发生变更；仅修复那些已确认存在的不兼容问题。
5. 请检查安全措施，并确认实际的应用流程是否正确。

## 1. 检查应用并选择集成方式

首先，需要参考[框架集成清单](build-setup.md#frameworks)。不过，Angular SSR 在 Workers 上的支持尚未得到验证；仅具备构建工具的支持还不足以证明该框架的真正可用性。对于 Void 模块，则应遵循其生成的配置指南以及版本要求来进行开发。

阅读关于“Worker”的相关说明，编写脚本、配置 Wrangler，设置页面路由、中间件以及认证相关代码。将这些决策记录在实施计划中，而不是单独制作一份进度报告：

- 哪些路由会生成 HTML、JSON 文件以及静态资源？
- 在渲染之前，哪些页面需要使用 D1、其他绑定、 secrets 或会话信息呢？
- 哪些依赖项可以本地执行，而哪些则需要通过已部署的 Worker 来运行？
- 是什么机制来验证 API 调用的合法性？所有权和授权又是如何在其中得到保障的？
- 导航功能是否会请求更多的服务器渲染内容？是否需要处理嵌套布局、重定向、框架相关数据以及各种变更操作，而不仅仅是首页的内容而已。
- 哪些资产和运行时 API 需要在本地可用？

请保留现有的云构建版本。只需将 Vite 或 esbuild 的集成功能添加到 Capacitor 构建中即可。不要添加 Node HTTP 服务器、更换原生控制器、嵌入 iframe，也不要将任何库内部传输文件导入到应用代码中。

请选择能够保留原有应用功能的、最小的集成方案。

- **现有的前端调用 Worker API 的情况：** 可以直接保留当前的前端界面，并在挂载之前仅初始化与 Fetch 相关的运行时功能。无需进行任何渲染方面的迁移操作。
- **返回 HTML 的 Worker 组件（Hono/TSX、Workers Express、OpenNext）：** 使用`render`方法来实现原生文档渲染功能。在支持的情况下，保留其路由处理和渲染逻辑。
- **依赖云端的请求：**配置远程执行并查看构建报告。现有处理程序可以保持原样。当无法安全拆分时，可将整个 Worker 交由远端执行。这不要求从远端获取每个客户端资源。可将能够安全分发的框架公开资源一起打包，并单独验证资源请求。

## 2. 安装 Capacitor 和本包

使用 Capacitor8 以及兼容的平台包。根据[Capacitor 的安装指南](https://capacitorjs.com/docs/getting-started)来准备平台 SDK。在应用包中（如果 Capacitor 已有配置的话，可以直接使用该配置）：

```sh
npm install @capacitor/core@8 @capacitor/ios@8 @capacitor/android@8
npm install -D @capacitor/cli@8 typescript
npx cap init
```

对于下面的 Vite 示例，如果`vite@7`尚未作为开发依赖被安装，请将其添加到依赖列表中。建议保留现有的支持性的 esbuild 配置，而不是使用 Vite。

设置应用自身的 ID、名称以及 `webDir: "www"`。iOS 使用 Swift Package Manager，本库未集成 CocoaPods。按确切版本号安装 npm Preview 版本。`latest` 标签也可能指向 0.x Preview 版本：

```sh
npm install --save-exact cf-workers-native@0.1.7
```

如果需要使用其他版本的基础代码，可以从该仓库的下载目录中创建一个压缩包即可。

```sh
# 在 SDK 的本地仓库中执行：
npm install
npm pack

# 在应用包目录中执行：
npm install /path/to/cf-workers-native/cf-workers-native-0.1.7.tgz
```

`npm pack`会通过`prepack`函数来执行 SDK 的构建过程。请安装生成的压缩包，而不是直接使用源代码目录中的文件；因为源代码目录中的安装可能会创建指向 SDK 树的根目录的符号链接，尤其是在应用位于该目录内部的情况下。上述压缩包的文件名采用了当前的源代码版本。

已安装的包名为`cf-workers-native`；下载目录可以保留仓库的名称不变。之前发布的`workers-capacitor@0.1.1`预览版使用的是旧的包名，并且没有包含这里所展示的依赖项。可以使用[文档中描述的 JS/原生依赖项配置](native-embedding.md#dependency-setup)，或者保持源代码构建时的依赖项保持在同一版本上。

### 从旧 npm 包迁移

如果您的应用已经依赖了`workers-capacitor`这个依赖项，那么在安装该包之前，请先卸载这个依赖项。同时保留这两个依赖项会导致 Capacitor 重复识别并注册同一个原生插件。在应用包中，应使用版本为 0.1.7 的版本。

```sh
npm uninstall workers-capacitor
npm install --save-exact cf-workers-native@0.1.7
```

将运行时依赖项从`workers-capacitor`更改为`cf-workers-native/capacitor`，并将其他包的路径前缀改为`cf-workers-native`。使用现有的构建命令重新生成移动端 Web 资产的文件，然后运行`npx cap sync`以重新生成原生插件依赖项。新应用可以直接按照上述步骤进行安装。

在构建原生目标之前，请先查看[原生 SDK 要求以及 Android Gradle 相关规则](development.md#capacitor-native-demo)。这些规则应该被添加到应用的`android/app/build.gradle`文件中。

将 Capacitor 相关的项目或原生模块保留在应用的包中，而不是放在库的源代码树里。重用现有的依赖项和脚本，而不是不必要的重新构建第二个应用。

## 3. 配置并构建原生应用

对于由 Worker 渲染的应用，需要将这些文件与现有的 Worker 文件一起添加到项目中。

```text
src/worker.ts             Existing Worker entry
capacitor/index.html     Runtime bootstrap only
capacitor/main.ts        Runtime initialization
capacitor/vite.config.ts Separate native build
capacitor.config.ts      webDir: "www"
```

```html
<!-- capacitor/index.html -->
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Application</title>
  </head>
  <body>
    <script type="module" src="/main.ts"></script>
  </body>
</html>
```

```ts
// capacitor/vite.config.ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: here("."),
  base: "/",
  plugins: [
    workersCapacitorPlugin({
      worker: here("../src/worker.ts"),
      workerConfig: here("../wrangler.jsonc"),
    }),
  ],
  build: { outDir: here("../www"), emptyOutDir: true, target: "es2022" },
});
```

这个例子使用了 Vite 框架。如果项目已经使用了 esbuild 进行构建，那么可以直接使用[esbuild 设置](build-setup.md#esbuild)来进行配置。不要仅仅为了替代现有的构建方式而引入 Vite 框架。对于与浏览器兼容的 JavaScript 代码，可以使用传统的 ESM 方式，不过这种方式无法自动处理文档资源的配置问题。

根据实际应用调整路径。OpenNext 的入口是生成的 `.open-next/worker.js`；请先构建此文件。如需使用远程 ASSETS，应显式配置。其他设置请参阅[绑定指南](cloudflare-bindings.md)。

```ts
// capacitor/main.ts — 配置本地文档
import { workersCapacitor } from "cf-workers-native/capacitor";
const runtime = workersCapacitor({
  baseURL: "https://your-worker.example.com/",
  render: "/",
});
await runtime.ready;
```

对于远程路由或全 Worker 远程执行场景，目标地址默认采用`new URL(baseURL).origin`格式。只有当实际使用的目标地址与逻辑上的源地址不一致时，才需要设置`remote.origin`。而诸如`remote: { getToken: async () => getExistingSessionToken() }`这样的认证选项则不需要重复输入 URL 地址；会话管理仍然由应用自行处理。

`baseURL` 中的路径仍用于界定哪些请求会被拦截，不会作为前缀附加到请求上。仅本地执行的构建仍在本地运行。远程目标必须使用 HTTPS。如果现有集成的逻辑 `baseURL` 使用占位符，请将它替换为已部署的 URL，或继续显式指定 `remote.origin`。现在，省略该配置时会使用 `baseURL` 的源站，不会因缺少配置而失败；如果显式指定的值无效，则会被拒绝。应用自身的源站在 iOS 上仍为 `capacitor://localhost`，Android 上通常为 `https://localhost`。请参阅 [URL 约定](runtime.md#url-contract)。

`render`选项用于选择原生文档的渲染方式，包括链接和表单的渲染过程；不过这个选项并非专门用于表单处理的选项。对于已经独立构建的前端应用，可以省略`render`选项，在挂载用户界面之前先初始化仅支持 Fetch 功能的运行时环境，然后使用仅基于 API 的`baseURL`，例如`https://your-worker.example.com/api/`。将前端应用放在 API 边界之外。该插件的相关配置应设置为相应的 API Worker；同时，还需要查看其远程调度相关的报告。

构建并安装应用（每个原生平台只需添加一次）：

```sh
npx vite build --config capacitor/vite.config.ts
npx cap add ios
npx cap add android
npx cap sync
npx cap run ios
# 也可以运行 npx cap run android
```

在每次同步之前先进行构建操作。文档渲染使用的是预打包的资源，而不是 Vite 开发服务器提供的资源。关于资源的生命周期和处理方式，请参考[原生渲染部分](native-rendering-api.md)。

## 4. 保留现有行为并修复实际遇到的兼容性问题

在提议应用的重构之前，请先构建并运行现有的入口点。使用[远程绑定指南](cloudflare-bindings.md)来配置该入口点与现有 Worker 的连接关系。`remote.origin`参数（或者当省略时使用的`baseURL`参数）用于指定目标地址；该参数并不负责路由的解析工作。构建插件会生成从应用及其配置出发的调度指令。

请检查客户端初始化过程以及 SSR 输出情况。如果一个客户端库通过`window.location.origin`来获取 HTTP(S)端点，那么在页面加载完成之前，该库可能会拒绝接受 iOS 平台下的`capacitor://`协议。使用 Better Auth 时，[flare-stack-blog 插件](../demo/tests/upstream/flare-stack-blog/README.md)会表现出类似的问题。如果该库支持明确的 HTTPS 端点，请务必验证这一配置，同时确认认证、Cookie 设置和路由机制是否正确；仅通过远程 Worker 执行是无法改变页面来源的。切勿伪造来源信息或禁用认证检查，以确保初始化过程能够顺利通过。

| 现有应用                | 建议的首选集成方式                                                             | 需要验证的边界                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 使用 Hono / TSX 返回 HTML           | 保持 `export default app`、模板、路由和表单的配置不变；使用 `render` 函数进行处理。                   | 兼容的处理器可以在没有监听的 HTTP 服务器的情况下进行本地渲染。               |
| Workers Express                     | 保留 Workers Fetch Handler 入口和现有路由                               | “Supported Workers Express”与那些随意创建的 Node.js 服务器应用有所不同。 |
| 先执行 D1 查询，然后再进行 SSR 操作。            | 将查询结果与 HTML 响应数据合并在一起；将请求发送给现有的 Worker 进程来处理。 | D1 的情况仍然较为罕见；不需要进行任何 SQL 到 JSON 数据的转换操作，也不需要创建新的 JSON 接口。      |
| 用于保护页面的会话中间件 | 保留中间件及由服务器管理的会话                                            | Cookie/共享状态依赖关系可以实现全 Worker 的远程执行。        |
| Next.js / OpenNext                  | 构建现有的云输出文件，并选择`.open-next/worker.js`文件进行使用。                      | 云依赖关系使得所有生成的 Worker 进程都能保持远程运行状态。                   |
| 云端 ASSETS                        | 配置 `assetsExecution: "remote"`                                                  | 尚未实现本地 ASSETS；请保留现有的云端资源处理方式。        |

默认情况下，`execution: "network"`模式会保留服务器上现有的 Worker 组件。在基本集成生效之前，无需用户手动选择路由。当需要本地执行时，可以通过`execution`数组来明确指定要使用的路由实现以及保留的依赖项，从而将这些组件传输到设备上。Hono 注册机制以及[限定的 OpenNext 生成构建配置文件](opennext.md#route-execution)支持这种选择方式。这种构建方式能够保持服务器的边界性，在无法确定是否需要分离组件的情况下，仍然可以将整个 Worker 组件保留在远程状态。请查看`workers-capacitor-d1.json`或`workers-capacitor-server.json`文件；如果选择了一些组件但并没有配置相应的本地处理程序，则会触发警告。

路由模式是用来选择要处理的注册信息，而不是传入的 URL 地址。Hono 会使用其预定义的模式；而支持的 OpenNext 配置文件则允许使用固定的路由路径。例如，`/app/*`这个模式包括了`/app`本身以及所有与其匹配的子路径；这些模式也可以允许未来的注册请求。在使用`method: "*"`之前，请先确认该模式适用的范围。切勿从 GET 请求、HTML 输出、REST API 前缀或是否存在已知的绑定关系来推断某个资源的分发权限。独立应用可以明确使用`execution: "local"`模式，这样就能直接处理所有 Worker 任务，而无需进行路由分析。但切勿使用此模式来绕过受保护的边界。更多详细信息请参考[执行配置](cloudflare-bindings.md#choosing-execution)。

例如，一个用于验证用户身份、查询 D1 并返回 SSR HTML 页面的页面，可以将整个处理流程保留在已部署的 Worker 系统中。设备会渲染该响应，并采用应用现有的交互模型来进行操作。不过，这种方式需要网络连接；因此，D1 的功能无法在本地使用。更多相关信息请参考[D1 调度](d1-transparent-migration.md)和[OpenNext 示例](../demo/opennext/README.md)。远程执行是一种有效的保留应用功能的方法，而不是一种需要重新设计的不完全迁移方案。

### Next.js：区分页面渲染与数据操作

`dynamic(..., { ssr: false })` 会禁用该 Client Component 的服务端预渲染，并由其 JavaScript 在 WebView 中渲染。整个页面的服务端处理仍然有效；该选项不会将数据库查询移到设备上，也不会自动创建远程 API。请参阅 [Next.js 延迟加载](https://nextjs.org/docs/app/guides/lazy-loading)。

在提出修改建议之前，请先确认每个查询实际执行的地点。

| 现有查询的执行位置                                     | 应保留的行为                                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useQuery`、SWR 或其他客户端代码调用 HTTP API          | WebView 负责执行客户端代码；而 API 则负责处理与服务器的通信操作。请保留现有的端点地址以及认证机制不变。                         |
| 父级 Server Component 或 `getServerSideProps` 查询 D1 | 即使子组件使用 `ssr: false`，查询仍依赖服务器。请使用受支持的远程请求分派方式。                             |
| 将直接访问 D1 的代码导入客户端                  | 此操作无法在 WebView 中执行。设置为`ssr: false`后，该操作并不会被转换为 HTTP 请求；因此在进行修正之前，需要先找出导致问题的边界问题。 |

对于已经采用客户端渲染→API 请求→D1 这种架构的应用，请保持原有的架构不变。不要添加额外的 API 层，也不要强制使用 SSR 机制，或者更换其查询库以整合 Capacitor 功能。如果查询操作使用的是 Server Actions 或其他框架传输方式，而不是普通的 HTTP API，那么请务必根据文档中的限制条件来使用这些传输方式，而不是假设它们具有相同的支持能力。

不要仅根据标志、HTTP 200 响应或响应体中的字符串来推断实际的 SSR 情况。在页面脚本执行之前，请确保预期的内容以文档元素的形式存在；脚本内的文本或序列化后的 RSC 数据不会被渲染成 HTML。单纯的初始 HTML 并不能区分构建时预渲染与请求时 SSR 的区别。请检查框架的构建元数据，确认是否有预渲染的路由，并通过文档元素中存在的与请求相关的数据来验证请求时的最终渲染结果。如果没有这样的证据，那么就需要报告初始 HTML 的渲染情况。然后，在启用 JavaScript 的情况下进行测试，观察 API/框架的响应情况。一个页面可以同时包含服务器渲染的布局以及仅由客户端处理的数据区域。请记录每个区域以及被测试路由的渲染结果，而不是使用一个适用于整个应用的通用 SSR 标签来表示。

可以通过 Vite 的`publicDir`功能将公共客户端资源打包在一起，或者在构建之前将这些资源复制到 esbuild 的输出目录中。文档托管服务会在本地提供这些路径，即使服务器处理程序仍然位于远程位置。只复制那些不需要服务器授权或中间件的文件；Cloudflare 的资产管理文件不会在本地生效。请参阅[OpenNext](opennext.md#bundle-client-assets-alongside-remote-pages)和[Void](void.md)的相关配置。确保服务器版本与客户端版本保持兼容，包括已安装的老版本应用。

组件渲染与 Worker 的调度是两种不同的决策过程。构建集成过程不会将`ssr: false`视为本地路由指令。即使生成的 OpenNext Worker 包含与云相关的依赖项，它仍然可以选择通过远程方式来处理初始文档和 API 请求。请查看构建报告，并测试实际的请求处理情况；仅仅依靠客户端渲染的界面是无法确保应用能够正常启动或在离线状态下继续运行的。

### 仅靠配置无法解决时

需要重现该故障现象，并确定其是由配置问题、库中的文档所规定的最大限制，还是应用的假设导致的。首先应纠正配置问题。如果确实需要修改应用，那么请仅针对导致故障的行为进行修改，并确保云端的行为保持不变。

- **仅针对“Origin”字段的 CSRF 检查：** 被检测到的头部信息会被保留下来；在 iOS 平台上，只有当请求来自经过验证的本地主节点时，才会检测到“Origin”字段的缺失。其他请求则可以忽略这一检查。请继续启用 CSRF 保护机制，比如令牌验证等；切勿禁用这一保护措施。
- **外部认证重定向处理：** 远程传输系统会拒绝来自其他源地的重定向请求。如果应用有此需求，建议使用明确的[外部浏览器认证集成](../demo/authentication/README.md)；不过，为了避免出现此问题，不建议直接替换应用原有的身份提供者。
- **密码密钥/WebAuthn**：在远程渲染 HTML 页面时，仍需保留本地文档的源地址。浏览器认证成功并不能确保实现原生注册或 PRF 功能。需要验证依赖方的域名、平台凭证的整合情况以及应用与域名的关联关系；切勿绕过源地址的验证。[pknotes 测试案例](../demo/tests/upstream/pknotes/README.md)详细说明了当前的技术限制。
- **不支持的运行时环境或框架行为：**请参考[兼容性清单](compatibility.md)以及[OpenNext 限制条款](opennext.md)。在更换依赖项或更改渲染方式之前，请先验证出现问题的功能是否仍然可以正常运行。成功的导入或 SSR 响应并不能保证框架的完全支持。

必须明确报告那些尚未解决的限制问题。不要通过虚假的数据、虚假的成功信息或自动重试机制来掩盖这些问题，因为这些手段可能会再次引发写入错误。

### 后续可选优化：在本地完成首次渲染

只有在应用需要本地化处理，或者基本集成完成后需要适度改进的情况下，才应考虑采用本地渲染方式。兼容的 SSR 技术可以在本地 Worker 环境中运行，从而在客户端交互或数据加载之前生成 HTML 页面。保留 SSR 功能是非常有意义的；本地化处理并不意味着仅针对客户端进行渲染。

如果这种渲染方式需要等待远程数据，那么将本地渲染的 App Shell 与经过身份验证的数据请求分离就是一种可能的应用重构方式。不过这种操作并不是自动完成的，属于超出默认集成功能的操作。在声称能够提升性能之前，请先保留模板、导航功能以及授权机制，同时评估有用内容和可用控件的数量。对于 Next.js 来说，仅通过“hydration”并不能消除服务器依赖关系；请参阅[OpenNext 的局限性](opennext.md)。不要仅仅为了完成本指南而将云应用转换为静态导出模式，或者添加新的 API 功能。

### 声明仅在服务器上使用的文件

在 Capacitor Vite 或 esbuild 插件中使用`serverOnly`选项，以禁止分发特定的源代码模块或文件。

```ts
workersCapacitorPlugin({
  worker: "./src/worker.ts",
  execution: [{ method: "GET", path: "/public" }],
  serverOnly: ["./src/server/signing.ts", "./secrets/test-key.pem"],
  remoteBindings: ["SIGNING_KEY"],
});
```

这些声明指的是相对于 Vite 根目录或 esbuild 的`absWorkingDir`路径的精确文件路径；当然，也可以使用绝对路径。目录和通配符并不属于这些声明的一部分。符号链接别名会指向相同的受保护文件。`remoteBindings`用于声明服务器绑定名称；而`serverOnly`则用于保护那些不需要访问绑定的文件。这两种声明都不包含任何敏感信息，也不会获取生产环境中的凭证信息。

`network`选项仍然会排除 Worker 代码的范围。如果`local`选项下的代码包含已声明的依赖项，那么该选项就会失败。在路由权限设置中，已声明的依赖项会保持 Worker 代码处于远程状态：当前实现方式较为保守，会保留整个 Worker 代码在一个文件中，而不会尝试将代码分散到不同的文件中。当使用`serverOnly`选项时，生成的框架会采用较为保守的通用分析方式。路由权限设置永远不会覆盖文件禁止规则。

独立的直接/传递式客户端导入操作、`workerFiles`、Vite 公共目录中的文件复制（包括符号链接），以及普通的 Vite/esbuild 资产导入操作，都不允许包含任何被声明的文件。Vite 还会检查内联 CSS/HTML 资产以及静态`new URL(..., import.meta.url)`引用的内容，包括其别名。如果检测到违规情况，构建将会失败，而不是仅仅检查文件的内容。这条规则同样适用于在生成的Dedicated Worker 中进行的操作。

这项功能界定生产构建中可以分发的文件，不会全面扫描密钥。其覆盖范围包括这些插件读取的文件，以及打包工具通过内置导入和资源处理机制读取的文件。若自定义插件或外部脚本注入、复制数据却未提供源文件信息，或者预编译产物已内含转换后的文件内容，又或者在构建后加入文件，均须单独审查相应产物。打包工具的 define 和客户端 `env` 不会被扫描以发现未声明的密钥。除非显式声明，仅用于验证的公钥和公开配置仍然允许分发，变量名中包含 `KEY` 本身也不会导致拒绝。

`demo/tests/build/server-only.test.ts` 中的可运行测试夹具会构建一个导入私有模块的 Worker，验证允许分发的移动端 JavaScript、源码映射和文件中都没有该模块的标记，并检查两个适配器是否都能拒绝客户端导入或复制此模块。运行 `npm run build` 后，执行 `cd demo && npx vitest run --config tests/vitest.build.config.ts tests/build/server-only.test.ts`。请将真正的服务器凭据保存在服务端存储或绑定中，用户凭据则在运行时通过下文的现有身份验证流程获取。

## 5. 安全性：设备不属于受信任的服务器环境

### 构建时移除的内容

在构建过程中，通过生成的远程边界结构，服务器处理程序及其未使用的辅助功能代码，包括相关的 SQL 语句，都会被从客户端模块图中移除，然后再生成源代码映射。全 Worker 远程模式则省略了应用的实现过程。这是一种**构建阶段排除操作**，并不是对原始源代码或运行时 SQL 语句的删除操作。详情请参阅[代码移除说明](d1-transparent-migration.md#code-removal-and-execution-boundaries)。

该机制无法发现所有硬编码的密钥。手动复制到公开资源中的文件、`workerFiles`、打包工具的 define、客户端 `env`、日志以及无关客户端导入均可能暴露敏感数据。请检查打包的 JavaScript、源码映射及资源。请勿通过单独导入原始服务端模块来绕过移除机制。

### 对远程操作进行身份验证和授权

对于私有数据和写入操作，Worker 必须验证会话或令牌，并授权每项操作。用户 ID 应从经过验证的身份信息中获取，而不是从不可信的请求字段中获取。数据库查询操作应由授权用户或租户进行。请测试用户 A 是否无法读取或修改用户 B 的数据记录。

CORS、隐藏的端点、SQL 语句的移除功能、由设备提供的 ID，以及嵌入式的共享 API 密钥，这些都不属于认证机制的一部分。如果已有认证机制，那么应该继续使用现有的认证方式；这个库可以处理凭证的传输，但不会生成身份验证信息或执行任何策略相关的操作。至于那些公开的读取端点，也可以保持公开状态，同时设置适当的限制措施。

### 无需登录界面时使用匿名用户

对于不需要身份验证的应用来说，Firebase Anonymous Authentication是一个不错的选择。该功能无需用户注册即可生成 UID 号；同时还能保留现有的会话信息，而无需在每次启动应用时都创建新账户。更多详情请参考[Firebase 匿名登录指南](https://firebase.google.com/docs/auth/web/anonymous-auth)。

通过 `remote.getToken` 方法连接已初始化的主机端认证实例：

```ts
remote: {
  origin: "https://your-worker.example.com",
  getToken: async () => {
    const user = auth.currentUser; // 在启动前已初始化 Firebase 身份验证
    if (!user) throw new Error("Authentication required");
    return user.getIdToken(); // 通过 SDK 刷新已过期的令牌
  },
}
```

这是用于实现连接的伪代码，并非完整的 Firebase 适配器。只有在应用没有现有的认证机制，而匿名登录符合其访问策略时，才应使用此伪代码。在决定是否允许匿名登录之前，应先恢复现有的会话状态；在认证完成之前应阻止对受保护的资源的访问，并明确处理可能出现的错误情况。如果应用已经拥有公共的加载界面，那么认证过程无需阻塞该界面。此伪代码不需要额外添加任何新的 App Shell 组件。

请确保在主机中存储令牌，而不是在隔离的 Worker 环境中存储。原生文档页面与运行时主机拥有独立的 JavaScript 上下文；因此，页面端的 Firebase 实例并不自动成为主机实例。在 Android 系统中，主机是单独启动的。仅存储在初始 UI 界面中的令牌是无法使用的。可以在主机中恢复凭据，从而避免重复的交互式登录过程；或者将提供者令牌替换为现有 Worker 环境中的 HttpOnly 会话令牌；[外部浏览器示例](../demo/authentication/README.md)展示了后一种方法的实现方式。

服务器必须遵循 Firebase 的 [ID 令牌验证要求](https://firebase.google.com/docs/auth/admin/verify-id-tokens)，使用兼容 Workers 的验证器检查签名、过期时间、签发者和目标项目。仅读取 JWT 声明不足以验证令牌。Firebase Security Rules 不保护 D1，须在 Worker 中实现授权。

匿名身份并不能证明某人是真实的人、可信的设备，或官方应用的合法安装。任何人都可以创建临时账户。但应限制临时账户的使用权限，并收取较高的费用来处理相关操作；如果数据需要在丢失本地凭证的情况下仍然保留，则应该提供账户关联功能。可以考虑使用[App Check](https://firebase.google.com/docs/app-check)来进行滥用行为监控，这与用户身份验证是分开进行的。本库并不提供任何形式的原生验证或 App Check 验证服务。

[Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)是一种适用于需要权限控制的用户群体的替代方案，比如内部应用。它并非一种简单的访客身份识别服务。切勿将共享的 Access 服务令牌密钥嵌入到分布式应用中。

### 打包的代码和数据可被提取

可以检查 Capacitor 组件的状态。请不要将 Cloudflare 的管理令牌、服务账户的私钥、数据库凭据或特权服务令牌嵌入到 JavaScript 代码中、应用的本地资源中、`.env`文件中的设置，或者打包的文件里。虽然混淆处理可以隐藏一些信息，但并不能真正保护这些秘密数据。公共客户端标识符/配置信息与服务器凭据是分开的，因此不能将其用作信任的证明。

用户凭证需要具有有效期，同时还需要有撤销机制以及相应的退出处理功能。此外，凭证存储方式也必须符合平台的要求。使用操作系统提供的安全存储方式可以有效降低风险，但并不能确保被入侵的设备仍然具有安全性。应避免存储令牌和私密信息；在账户发生变化时，应清除与用户相关的缓存数据。远程 Worker 只能返回调用者有权获取的数据。

在远程 HTML 环境中，其客户端脚本会在应用的 WebView 内部执行；插件调用也是从那里发起的，而不是在远程 Worker 中。需要验证在导航后，从渲染页面中输出的自定义插件调用、结果信息以及原生事件的处理情况。在 iOS 系统中，会为 Capacitor 创建一个独立的文档控制器，因此，在原始主机上手动注册的插件实例和监听器不会自动继承到新的版本中。而在 Android 系统中，仍然使用原来的 WebView 界面。在[原生接受场景](../demo/tests/README.md#native-plugin-calls-from-remote-pages)中，会检查自动注册的插件包，包括导航和重新启动后的调用结果、原生事件以及错误情况。新的文档会注册新的监听器；而旧的监听器则不会在文档替换后继续生效。至于任意自定义的插件生命周期以及手动注册的行为，则不在上述覆盖范围之内。

原生文档可以访问 Capacitor 插件，因此必须转义不可信内容，不要把任意 HTML 作为应用代码渲染。使用 cookie 身份验证时，请保留 CSRF 防护。桥接层保留观测到的 Origin 和 Fetch Metadata 请求头。如果 iOS 的主框架表单缺少 Origin，桥接层仅在能验证本地 WebKit 安全源时才会恢复它。来自沙箱或来源不明的请求不会获得该源。其他原生请求仍可能不带 Origin；应继续实施 CSRF 防护，且不能将 Origin 用作身份验证。外部源重定向会被拒绝，OAuth/SSO 需要显式集成外部浏览器。详见[远程传输边界](d1-transparent-migration.md)。

## 6. 在 Capacitor 中验证现有应用

接受意味着现有的应用可以通过新的输入和配置来运行，而每次应用代码的更改都需要有充分的理由，即必须证明这些更改确实会导致兼容性问题。请比较原生流程与现有的云应用；不要将重新设计流程或提升性能作为整合的条件。

通过真实的用户流程来测试目标 iOS 和 Android 平台。

- 启动应用，查看现有的初始页面、脚本、样式、图片以及交互功能。只有当应用确实需要使用这些功能时，才进行相关功能的测试。
- 点击链接、返回页面、填写表单，以及执行同源重定向。在适用的情况下，测试应用对深度链接的响应情况。
- 进行身份验证，读取私有数据，仅更新一次数据，然后重新启动应用并注销。确认数据库的状态以及会话的行为是否正常，包括是否能够避免与先前账户的数据相互干扰。
- 拒绝使用缺失、过期或伪造的凭证，同时禁止跨用户的访问行为。务必确保对基于 Cookie 认证的操作实施 CSRF 保护机制。
- 断开后端连接或模拟延迟。说明所选执行模式何时需要网络，验证失败是否会被明确报告，并确认不会误报成功或重复写入。整个 Worker 均在远端执行的应用无需支持本地启动。
- 请检查构建报告以及打包好的资产文件：本地/远程部署配置与所选配置一致，排除了那些被禁止使用的服务器相关 SQL 语句和辅助功能；同时，也没有嵌入任何具有特殊权限的凭证信息。
- 请运行应用现有的云测试，以确认集成部分并未改变服务器的行为。浏览器测试并不能替代传统的导航/会话测试。

请报告所添加的集成文件、每次必要的应用更改及其原因、执行的命令、测试的平台、执行的范围以及剩余的限制条件。需要区分模拟器/仿真器的测试结果与物理设备的测试结果，同时明确区分远程执行与本地兼容性的测试。如果不存在可用的测试后端或原生 SDK，请说明哪些内容是可以被验证的，哪些则无法被验证，而不是简单地声称测试已经完成。

## 如何在屏幕上显示现有 Worker 页面

通过`render`方法，该库将 Worker 的响应结果作为对 WebView 文档请求的响应。WebView 会将这些 HTML 代码渲染成页面，执行其中的脚本代码，并加载相关的资源。应用无需将 HTML 代码插入到现有的 DOM 结构中，也无需在 iframe 中显示这些 HTML 内容。

```text
WebView opens /notes at the app's local origin
  → the library receives the document request
  → generated dispatch selects local or remote execution
      local:  the existing Fetch handler runs on the device
      remote: the request goes to the existing deployed Worker
  → response status, headers and HTML body return through the document bridge
  → WebView renders the page
```

两种执行路径使用相同的文档响应机制。依赖 D1 的页面可以将身份验证、查询和 SSR 全部留在已部署的 Worker 上；兼容且独立的页面则可以在本地渲染。无法安全拆分时，构建可能选择在远端执行整个 Worker。这是按请求分派执行位置，并不会在两个运行时之间逐项迁移 D1 操作。

点击普通链接时，同一机制会发起下一个文档请求。受支持的表单提交和同源重定向同样保留文档导航行为。框架使用客户端交互或水合时，可继续使用现有客户端脚本。打包好的资源不会经过 Worker 路由器，其他请求按各自的路由配置处理。考虑重新设计之前，应先保留现有页面模型。

在 iOS 平台上，该桥接方式使用的是`WKURLSchemeHandler`；而在 Android 平台上则使用的是 Service Worker。可见的页面会使用应用本地的 URL（在 iOS 平台上通常是`capacitor://localhost`，在 Android 平台上则是`https://localhost`），而 Service Worker 则负责处理实际的 HTTP 请求。这是一种原生文档渲染方式，并非通过远程浏览器标签页或本地 HTTP 服务器来实现。有关表单、重定向、资源加载以及生命周期相关的限制信息，请参阅[原生渲染指南](native-rendering-api.md)。需要注意的是，这种方式并不能保证能够兼容所有浏览器或框架功能。
