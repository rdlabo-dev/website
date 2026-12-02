---
title: "读卡器生命周期"
code: ["reader-lifecycle/reader-lifecycle.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"reader-lifecycle.ts":[1,1]}},{"id":"监听软件更新","activeLine":{"reader-lifecycle.ts":[2,35]}},{"id":"监听状态变化和输入请求","activeLine":{"reader-lifecycle.ts":[35,63]}},{"id":"设置读卡器显示内容","activeLine":{"reader-lifecycle.ts":[63,78]}},{"id":"取消发现","activeLine":{"reader-lifecycle.ts":[78,80]}},{"id":"断开与重连","activeLine":{"reader-lifecycle.ts":[80,112]}},{"id":"错误处理","activeLine":{"reader-lifecycle.ts":[112,119]}}]
sourceRevision: "c0445e582e658702f633046abd82122b3502fad7909f9f90e9125a4537ad1fd7"
---
请确保读者软件的最新更新、状态信息以及显示内容都能得到妥善管理，这样就能避免终端操作过程中出现中断的情况。

## 监听软件更新

读者可以在需要时开始更新自己的设备。关注可用的更新信息，选择是否安装这些更新，并在安装过程中实时了解安装进度。

限制：

- 如需模拟更新（`SimulateReaderUpdate.UpdateAvailable` 或 `Required`），请在 `discoverReaders` **之前**调用 `setSimulatorConfiguration`。在 Web 上，`setSimulatorConfiguration` 不执行任何操作。
- `StartInstallingUpdate`、`ReaderSoftwareUpdateProgress` 和 `FinishInstallingUpdate` 适用于蓝牙和 USB 读卡器。首次连接时，如有**强制**更新，系统会自动安装，安装发生在 `ConnectedReader` **之前**，也早于 `connectReader()` 成功返回。顺序为 `StartInstallingUpdate` → `ReaderSoftwareUpdateProgress`（重复）→ `FinishInstallingUpdate` → `ConnectedReader` → `connectReader()` 成功返回。请在界面上显示进度，避免让用户以为连接已卡住。
- `ReportAvailableUpdate` 表示可选更新已就绪。请在商家方便等待时调用 `installAvailableUpdate`。不要在结账期间安装可选更新。
- `progress` 是介于 `0` 和 `1` 之间的浮点数。
- 当 SDK 允许时，`cancelInstallUpdate`可以取消正在进行的安装操作。对于网络安装/取消操作来说，其实并不需要任何特殊的处理步骤。
- iOS 上的 Tap to Pay 也会通过其读卡器委托报告安装开始、进度和结束。Android 上的 Tap to Pay 交互方式（UX）另有说明，详见 [Tap to Pay](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/tap-to-pay)。

<!-- !::installAvailableUpdate:: -->

<!-- !::cancelInstallUpdate:: -->

<!-- !::setSimulatorConfiguration:: -->

## 监听状态变化和输入请求

对于没有显示屏的读者来说，可以通过监听器来获取电池电量、阅读器的各种事件信息、显示提示信息以及输入提示内容，并将这些结果显示在移动设备上。

`BatteryLevel`、`ReaderEvent`、`RequestDisplayMessage`和`RequestReaderInput`这些函数适用于蓝牙和 USB 读取器。电池电量信息会在连接时更新，并且每隔 10 分钟会更新一次。

## 设置读卡器显示内容

对于带显示屏的读卡器，请在调用 `collectPaymentMethod` 前显示购物车内容，并在完成后清空显示屏。Web 端的联网读卡器也支持这些调用。

<!-- !::setReaderDisplay:: -->

<!-- !::clearReaderDisplay:: -->

<!-- !::Cart:: -->

<!-- !::CartLineItem:: -->

## 取消发现

用户离开扫描页面或等待超时后，请调用 `cancelDiscoverReaders`。成功取消时，原生平台会发出 `CancelDiscoveredReaders` 事件。即使当前没有正在进行的搜索，Promise 也会兑现。

iOS 上的 Bluetooth 发现可能持续很久，并不断触发 `DiscoveredReaders`。请将取消操作与 `bluetoothScanWaitTime` 或自定义超时配合使用。Web 上 `cancelDiscoverReaders` 不执行任何操作。

<!-- !::cancelDiscoverReaders:: -->

## 断开与重连

`disconnectReader` 断开当前读卡器的连接。如果没有已连接的读卡器，Promise 仍会兑现。

`DisconnectedReader` 的行为：

- 所有类型的读卡器都会响应 `disconnectReader()` 触发该事件，此时**不含** `reason`。
- Bluetooth 和 USB 读卡器完成断开时，还会发出一次**带有** `reason` 的事件。因此，用户主动断开会收到**两次**事件：先确认调用，再报告实际断开及其原因。

**不要**将 `ConnectionStatusChange` 视为意外断开。应使用 `UnexpectedReaderDisconnect` 通知用户。可以再次调用 `discoverReaders` 进行重连，但务必提供超时机制或 `cancelDiscoverReaders`。

对于 Tap to Pay 和蓝牙读卡器，如果希望 SDK 在意外断开后重试，请在 `connectReader` 中设置 `autoReconnectOnUnexpectedDisconnect: true`，然后监听以下事件：

- `ReaderReconnectStarted` 包含 `reader` 和 `reason`
- `ReaderReconnectSucceeded`
- `ReaderReconnectFailed`

`cancelReaderReconnection` 取消正在进行的重连。在 Web 上，`rebootReader` 和 `cancelReaderReconnection` 均不执行任何操作。

<!-- !::getConnectedReader:: -->

<!-- !::rebootReader:: -->

<!-- !::cancelReaderReconnection:: -->

## 错误处理

收款或确认失败时会发出 `Failed` 事件。如果原生 SDK 提供了 `message` / `code` / `declineCode`，相应的 Promise 也会携带这些相同的字段被拒绝。

`UnexpectedReaderDisconnect`表示终端在调用`disconnectReader()`之后仍然继续使用读取器。对于蓝牙和 USB 连接，可以通过检查`DisconnectedReader`中的`DisconnectReason`字段来了解具体原因，可能的取值包括`POWERED_OFF`、`BLUETOOTH_DISABLED`、`CRITICALLY_LOW_BATTERY`等。
