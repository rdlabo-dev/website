---
title: "打印"
sourceRevision: "c85551486b1770461ea779061f08d54c6433e183fe4c02dd36c84d524427a0b8"
---
# 打印

`printImage` 将移除 MIME 类型前缀的 base64 图像发送到 Brother 打印机。请先完成[安装](/docs/installation)，通过[搜索](/docs/search)发现打印机，并在开始打印前注册[事件](/docs/events)以接收打印结果。

请提供真实图像，例如将应用中的 PNG/JPEG 编码并移除 `data:...;base64,` 前缀。从 `onPrinterAvailable` 获取并保留 `BRLMChannelResult` 后，使用其中的 `port` 和 `channelInfo`；按实际设备和[支持机型表](/docs/readme#supported-models)选取匹配的 `modelName` / `labelName`。

```typescript
import {
  BrotherPrint,
  BRLMPrinterLabelName,
  BRLMPrinterModelName,
} from '@rdlabo/capacitor-brotherprint';
import type { BRLMChannelResult, BRLMPrintOptions } from '@rdlabo/capacitor-brotherprint';

const printImage = async (printer: BRLMChannelResult, encodedImage: string) => {
  const options: BRLMPrintOptions = {
    modelName: BRLMPrinterModelName.QL_820NWB,
    labelName: BRLMPrinterLabelName.RollW62,
    encodedImage,
    numberOfCopies: 1,
    autoCut: true,
    port: printer.port,
    channelInfo: printer.channelInfo,
  };

  await BrotherPrint.printImage(options);
};
```

完整的页面示例见演示应用：

https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/demo/src/app/home/home.page.ts

<!-- !::printImage:: -->

<!-- !::BRLMPrintOptions:: -->
