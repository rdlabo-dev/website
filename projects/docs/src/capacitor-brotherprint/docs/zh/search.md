---
title: "搜索"
sourceRevision: "66e07f7b0a82ececde7b70dd8a6384bb8afd47d69828de846b4b41dc5b785f74"
---
# 搜索

完成[安装](/docs/installation)后可搜索附近的 Brother 打印机。搜索结果通过 `onPrinterAvailable` 事件返回。请在调用 `search` 前注册监听器，并保留发现的 `BRLMChannelResult`（尤其是 `channelInfo` 和 `port`），然后继续[打印](/docs/print)。全部事件见[事件](/docs/events)。

## search

注册 `onPrinterAvailable` 监听器，保留发现的通道，然后开始 Wi-Fi 搜索。`search` 调用本身返回 `void`。

```typescript
import type { PluginListenerHandle } from '@capacitor/core';
import {
  BrotherPrint,
  BrotherPrintEventsEnum,
  BRLMPrinterPort,
} from '@rdlabo/capacitor-brotherprint';
import type { BRLMChannelResult } from '@rdlabo/capacitor-brotherprint';

let discovered: BRLMChannelResult | undefined;
let availableHandle: PluginListenerHandle | undefined;

const searchWifiPrinters = async () => {
  if (!availableHandle) {
    availableHandle = await BrotherPrint.addListener(
    BrotherPrintEventsEnum.onPrinterAvailable,
    (printer) => {
      discovered = printer;
      console.log('channelInfo', printer.channelInfo);
    },
    );
  }

  await BrotherPrint.search({
    port: BRLMPrinterPort.wifi,
    searchDuration: 15, // 秒
  });
};

const stopSearching = async () => {
  try {
    await BrotherPrint.cancelSearchWiFiPrinter();
  } finally {
    await availableHandle?.remove();
    availableHandle = undefined;
  }
};
```

在搜索按钮的处理函数中调用 `searchWifiPrinters`，离开页面时等待 `stopSearching` 完成。

在 iOS 上，`bluetooth` 会先列出已连接的 MFi 打印机。如果没有已连接的打印机，应用会显示系统蓝牙配件选择器，供用户选择并配对打印机。选择器回调后，搜索 Promise 完成；选择器出错时，Promise 被拒绝。等待超过 `searchDuration` 秒（默认 15 秒，最短 1 秒）或调用 `cancelSearchBluetoothPrinter()` 也会使等待失败。随后到达的选择结果会被忽略。Apple 没有提供关闭此选择器的 API，请先手动关闭再重试。如果旧选择器仍然打开，打开新选择器的请求会立即被拒绝。如果系统一直没有显示或关闭选择器，请重启应用再试。

迁移到 `SceneDelegate` 时（包括升级到 Capacitor 8.5 时），还应将场景窗口赋给系统配件选择器使用的 `AppDelegate.window`。创建场景窗口后，设置 `(UIApplication.shared.delegate as? AppDelegate)?.window = window`。缺少这个引用时，即使搜索已经开始，选择器也可能不会显示。

对于支持 BLE 的打印机，请使用 `port: BRLMPrinterPort.bluetoothLowEnergy`。在 iOS 上，此方式使用 `startBLESearch`，不会打开蓝牙配件选择器。将发现的打印机的 `channelInfo`（BLE 本地名称）原样传给 `isChannelAvailable` 或 `printImage`。BLE 搜索出错时，搜索 Promise 会被拒绝。QL-820NWB 和 QL-820NWBc 不支持通过 BLE 打印；这两种型号请使用 `bluetooth` 或 `wifi`。

在 Android 上，以 `bluetooth` 调用 `search` 之前，先在系统设置中配对打印机。SDK 仅列出已配对的打印机，不提供 iOS 式配件选择器。Bluetooth 和 BLE 搜索结束时 Promise 会兑现，SDK 出错时会拒绝。Android 12 及以上版本会请求附近设备权限；Android 11 及更早版本会为 BLE 请求位置权限。缺少蓝牙权限时，`isChannelAvailable` 返回 `false`。

`searchDuration` 适用于 `wifi`、`bluetoothLowEnergy`，以及 iOS 上 `bluetooth` 配件选择器的等待时间。`usb` 仅适用于 Android。Wi-Fi 或 BLE 搜索即使未发现打印机也会正常完成。iOS 配件选择器出错、操作取消或等待超时都会使搜索被拒绝。取消操作也会拒绝正在进行的 iOS 蓝牙初始扫描，避免迟到的结果打开选择器。签名见 [API](/docs/api#brlmsearchoption)。

在 Android 上，经典蓝牙搜索会返回已配对的设备。如果只希望显示报告自身类别为蓝牙成像设备/打印机的设备：

```typescript
await BrotherPrint.search({
  port: BRLMPrinterPort.bluetooth,
  searchDuration: 15,
  bluetoothPrintersOnly: true,
});
```

`bluetoothPrintersOnly` 默认为 `false`，会保留未筛选的结果。iOS 和其他端口（包括 BLE）会忽略此选项。筛选条件与设备名称无关，也不区分是否为 Brother 产品，因此结果中仍可能出现其他厂商的打印机。启用后，系统会排除未报告蓝牙设备类别或类别不是打印机的设备。

## isChannelAvailable

如果已保存上一次连接的 `BRLMChannelResult`，请先检查通道是否仍可用，再执行[打印](/docs/print)。

```typescript
import { BrotherPrint } from '@rdlabo/capacitor-brotherprint';
import type { BRLMChannelResult } from '@rdlabo/capacitor-brotherprint';

const checkChannel = async (lastPrinter: BRLMChannelResult) => {
  const { result } = await BrotherPrint.isChannelAvailable(lastPrinter);
  if (!result) {
    await BrotherPrint.search({
      port: lastPrinter.port,
      searchDuration: 15,
    });
  }
};
```

<!-- !::isChannelAvailable:: -->

<!-- !::isChannelAvailableResult:: -->

<!-- !::BRLMChannelResult:: -->

## cancelSearchWiFiPrinter / cancelSearchBluetoothPrinter

使用这些方法可在超时前停止当前搜索，例如在离开页面时取消搜索。

```typescript
import { BrotherPrint } from '@rdlabo/capacitor-brotherprint';

await BrotherPrint.cancelSearchWiFiPrinter();
await BrotherPrint.cancelSearchBluetoothPrinter();
```

取消方法的签名见 [API](/docs/api#cancelsearchwifiprinter)。
