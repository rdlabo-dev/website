---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "954c71068d6a9683d847423cdc724b3a17cdf6c7fc1401d6989e65f22a2f88a2"
---
`@capacitor-community/stripe-terminal` v9.0.0-0 参考文档。各平台支持的连接类型和 Tap to Pay API 见[配置](/docs/configuration)。

## 方法

!::initialize::

!::discoverReaders::

!::setConnectionToken::

!::setSimulatorConfiguration::

!::connectReader::

!::getConnectedReader::

!::disconnectReader::

!::cancelDiscoverReaders::

!::collectPaymentMethod::

!::cancelCollectPaymentMethod::

!::confirmPaymentIntent::

!::installAvailableUpdate::

!::cancelInstallUpdate::

!::setReaderDisplay::

!::clearReaderDisplay::

!::rebootReader::

!::cancelReaderReconnection::

!::setTapToPayUxConfiguration::

!::isTapToPayAccountLinked::

!::addListener::

每个`addListener`方法的重载版本都对应着一个不同的方法签名。下面的`TerminalEventsEnum`表中列出了各个成员的名称和对应的字符串值；这些重载版本在表中不会重复出现。

`DiscoveringReaders`和`CancelDiscoveredReaders`这两个枚举项出现在该枚举列表中，它们是通过原生发现机制来生成的。不过，在这份列表中，它们并没有具体的类型说明。

## 接口

!::StripeTerminalInitializationOptions::

!::DiscoverReadersOptions::

!::SetConnectionTokenOptions::

!::SimulatorConfigurationOptions::

!::ConnectReaderOptions::

!::CollectPaymentMethodOptions::

!::ReaderInterface::

!::ReaderSoftwareUpdateInterface::

!::LocationInterface::

!::LocationAddress::

!::Cart::

!::CartLineItem::

!::TapToPayUxConfiguration::

!::TapToPayColorScheme::

!::IsTapToPayAccountLinkedOptions::

!::PluginListenerHandle::

## 类型别名

!::TapToPayColor::

!::TapToPayTapZone::

`TerminalResultInterface` 是付款结果事件名的联合类型，包含 `TerminalEventsEnum.ConfirmedPaymentIntent`、`CollectedPaymentIntent`、`Canceled` 和 `Failed`。该类型只是方便使用的别名，并非 `confirmPaymentIntent()` 的返回类型。

## 枚举

!::TerminalConnectTypes::

!::TerminalEventsEnum::

!::SimulateReaderUpdate::

!::SimulatedCardType::

!::BatteryStatus::

!::UpdateTimeEstimate::

!::NetworkStatus::

!::LocationStatus::

!::DeviceType::

!::DisconnectReason::

!::ConnectionStatus::

!::ReaderEvent::

!::ReaderDisplayMessage::

!::ReaderInputOption::

!::PaymentStatus::

!::TapToPayDarkMode::

`DeviceGroup` 将一个 `DeviceType` 映射到一个读取器图像组，这些图像组包括：`stripe_m2`、`chipper`、`wisepad`、`wisepose`、`s700`、`apple`、`tapToPayDevice` 以及 `unknown`。该枚举仅用于选择图像，属于参考性内容；在调用 `discoverReaders` 或 `connectReader` 时无需使用此枚举值。
