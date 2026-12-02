---
title: "JavaScript 打印机辅助函数"
sourceRevision: "a47430363f95bb9adeaae2a0268af55c3261e3615bc3290b092bfc7ee76718a4"
---
# JavaScript 打印机辅助函数

这些函数封装现有插件 API，保留其原生行为，且不依赖 Angular 或 Ionic。会话可以通过应用提供的存储回调记住上次连接。所有辅助函数共用一个队列，避免设备发现与连接检查重叠执行。

## 选择入口点

请先完成[安装](/docs/installation)，包括配置 SDK 和权限。辅助函数从同一个插件包导入。

| 任务 | 入口点 |
| --- | --- |
| 管理打印页面的设备发现结果、通知和资源清理 | `BrotherPrinterSession` |
| 在没有页面生命周期的情况下执行一次搜索 | `searchBrotherPrinters` |
| 复用上一次选择的目标，不可用时再搜索 | `prepareBrotherPrinters` |
| 仅检查手动输入的目标 | `checkBrotherPrinterChannel` |

如需直接调用插件，请参阅[搜索](/docs/search)、[打印](/docs/print)和[事件](/docs/events)。

## 不创建会话的搜索方式

- `searchBrotherPrinters(options, model?)` 将发现事件收集到数组中。它会先注册监听器再开始搜索，并在搜索成功或失败后移除监听器。没有结果时返回空数组；原生错误会继续向上传递。
- `prepareBrotherPrinters(options, model, previous?)` 会先检查型号和端口匹配的已保存通道。如仍可用，返回 `[previous]`，否则重新发现设备。USB 始终通过原生权限流程发现设备。如果可用性检查被拒绝，会向上传递错误，不会自动改为搜索。

- `checkBrotherPrinterChannel({ port, channelInfo })` 检查显式选中或手动输入的地址，无需发现元数据。它返回布尔值，不会搜索或切换到其他打印机。原生错误会向上传递。检查成功只能确认连通性，无法确认打印机型号或装入的纸张。

```ts
import {
  searchBrotherPrinters,
  BRLMPrinterPort, BRLMPrinterModelName,
} from '@rdlabo/capacitor-brotherprint';

const printers = await searchBrotherPrinters(
  { port: BRLMPrinterPort.wifi, searchDuration: 10 },
  BRLMPrinterModelName.QL_820NWB,
);
```


## 在打印页面中使用会话

1. 打开页面时创建会话并注册打印通知。
2. 调用 `prepare` 获取候选打印机。未找到设备时显示空结果，找到多个设备时让用户选择。
3. 将所选通道的 `port` 和 `channelInfo` 与机型、纸张和图像一起传给 `session.printImage`。原生打印选项见[打印](/docs/print)。
4. 在页面退出处理函数中调用 `dispose()`。释放页面前无需等待打印完成。

下例展示如何创建和清理会话。有关如何选择打印机并打印的完整示例，请参阅 [TypeScript 示例](https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/examples/plain-typescript.ts)。


每个打印页面使用一个 `BrotherPrinterSession`。连接辅助函数直接读取 Capacitor 平台信息，由会话管理设备发现结果、打印通知和资源释放。已释放的会话不能复用。对于不与页面生命周期绑定的操作，仍可使用无状态辅助函数。

```ts
import { BrotherPrinterSession, BRLMPrinterModelName, BRLMPrinterPort } from '@rdlabo/capacitor-brotherprint';

const session = new BrotherPrinterSession();
await session.listen({ onPrint: () => console.log('Printed') });
const printers = await session.prepare(
  { port: BRLMPrinterPort.wifi, searchDuration: 10 },
  BRLMPrinterModelName.QL_820NWB,
);
// 选择打印机，然后使用现有的原生选项调用 session.printImage。
// 在页面的退出处理程序中：
await session.dispose();
```

### 在页面关闭后继续执行的操作

释放会话时，`closed` 立即变为 true，`printers` 随即清空。排队中的搜索将被跳过，迟到的结果会被忽略。打印回调立即停止，释放操作会等待此会话的打印监听器句柄全部移除，包括尚在注册中的监听器。正在执行的原生搜索会先完成，再开始下一项连接操作；已经启动的原生打印继续运行。完成图像生成、存储或对话框操作等异步工作后，请先检查 `closed` 再展示界面。在已关闭的会话上调用 `search`、`prepare` 和 `printImage` 不会启动原生操作。插件不会自动重试打印。


## 记住连接

通过三个回调即可接入 localStorage、sessionStorage、Ionic Storage 或其他字符串存储。插件不会自行检测存储方式，也不依赖特定实现。

```ts
const session = new BrotherPrinterSession({
  storage: {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
    remove: (key) => localStorage.removeItem(key),
  },
  storagePrefix: 'labels:',
});
```

对于异步存储，使用相同的回调接口并返回相应的 Promise：

```ts
const session = new BrotherPrinterSession({
  storage: {
    get: (key) => storage.get(key),
    set: (key, value) => storage.set(key, value),
    remove: (key) => storage.remove(key),
  },
});
```

### 存储的数据与复用方式

`get` 返回字符串、null 或 undefined。回调可同步或异步完成。会话将连接信息序列化为 JSON，存储在 `${storagePrefix}last-printer` 键下（默认键为 `brotherprint:last-printer`）。不会保存图像、字体或纸张设置。在不同页面使用相同前缀即可复用连接。

`printImage` 在打印前保存所选端口、地址和配置的机型。这条记录仅表示尝试过连接，不能证明打印成功。省略第三个参数时，`prepare` 加载该记录并检查机型、端口和可用性；条件不满足时重新搜索。USB 总是重新搜索。显式指定的通道优先于存储记录，传入 `null` 将跳过已保存的连接。存储读写失败和无效 JSON 会被忽略，原生错误仍会向调用方抛出。在存储操作期间释放会话会阻止后续原生操作。

### 忘记已保存的连接

`await session.clearSavedPrinter()` 删除已记住的连接。如删除失败，错误会传给应用，以便提示用户。没有存储回调时，会话只保留当前页面的状态。无状态辅助函数仍可接收应用自行管理的上次连接通道。

## 检查手动输入的目标地址

对于手动输入的设备，请一并保留所选端口和地址。请勿根据地址中的标点推断蓝牙连接类型：iOS 的经典蓝牙使用序列号，BLE 使用 SDK 提供的本地名称。调用 `checkBrotherPrinterChannel`，仅在该通道可用时向同一通道打印。USB 设备发现和授权需使用 `prepareBrotherPrinters`。机型和标签设置由应用单独提供。


## 连接与型号工具

- `brotherPrinterPorts(model, isAndroid?)` 返回指定型号枚举支持的连接方式。省略平台参数时使用 `Capacitor.getPlatform()`。仅 Android 支持 USB，`wifi` 也适用于有线以太网。型号未知时返回空数组。
- `resolveBrotherPrinterPort(model, saved?)` 会优先保留已保存且受支持的连接。如果无法保留，在 Android 上优先为 QL-800/QL-810W 选择 USB，否则选择第一种受支持的连接。如果没有受支持的连接，则返回 `undefined`。
- `brotherPrinterPortLabel(port)` 返回通用显示名称 Wi-Fi、Bluetooth、Bluetooth LE 或 USB。端口未定义或未知时返回空字符串。
- `brotherPrinterModel(name)` 将发现的名称匹配到现有型号枚举，也支持 QL-820NWBc 等产品别名。名称未知时返回 `undefined`。

## 搜索顺序与错误

搜索、准备和显式连接检查共用一个队列。上一次原生操作和监听器清理完成后，下一次调用才会开始，即使上次调用失败也是如此。JavaScript 搜索超时不会提前释放队列。请勿同时使用辅助函数和直接的 `BrotherPrint.search()` 或连接检查调用；直接调用会绕过队列，而原生事件不含请求 ID。打印也在队列之外，调用 `printImage` 前请先等待连接准备完成。搜索保留端口匹配的所有结果，机型不同也会保留，不按型号名称排除设备。其他端口的结果会被丢弃，端口和地址均相同的结果会去重。`searchBrotherPrinters` 和 `session.search` 为保持兼容性保留了可选的机型参数，但未使用它。即使 SDK 返回的机型或地址为空，USB 结果仍会保留。连接选项不会扩大原生支持范围，详情见现有 README 和 SDK 安装说明。

使用无状态函数时，由应用管理加载状态、选择界面和缓存。将已保存的通道传给 `prepareBrotherPrinters`，选取一个返回的通道，再将其端口和地址传给现有的 `BrotherPrint.printImage()`。辅助函数不会重试打印。应用可保存选定通道，供下次准备打印机时使用。

可用 `searchDuration: 3` 进行短暂预搜索，或用 `10` 进行常规搜索。时长由调用方选择，不会触发自动重试。通过现有原生方法取消操作只会影响当前搜索，已排队的辅助函数调用仍会执行。无需创建控制器实例或单独调用方法清理监听器。

请参阅[纯 TypeScript 打印示例](https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/examples/plain-typescript.ts)。在源码仓库中运行 `npm test`，可测试辅助函数并对该示例进行类型检查。
