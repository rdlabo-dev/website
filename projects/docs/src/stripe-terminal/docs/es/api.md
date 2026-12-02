---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "954c71068d6a9683d847423cdc724b3a17cdf6c7fc1401d6989e65f22a2f88a2"
---
Referencia para `@capacitor-community/stripe-terminal` v9.0.0-0. El soporte de la plataforma para los tipos de conexión y las API de Tap to Pay se encuentra documentado en [Configuración](/docs/configuration).

## Métodos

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

Cada sobrecarga de la función `addListener` representa una firma de método distinta. La tabla `TerminalEventsEnum` a continuación enumera únicamente los nombres de los miembros y sus valores en forma de cadena de texto. No se repiten las mismas sobrecarga de métodos.

`DiscoveringReaders` y `CancelDiscoveredReaders` figuran en la enumeración y se emiten durante la búsqueda nativa de lectores, pero esta lista no incluye sobrecargas tipadas para ellos.

## Interfaces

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

## Alias de tipos

!::TapToPayColor::

!::TapToPayTapZone::

`TerminalResultInterface` es una unión de nombres de eventos de resultado de pago: `TerminalEventsEnum.ConfirmedPaymentIntent`, `CollectedPaymentIntent`, `Canceled` y `Failed`. Es un alias de conveniencia y no representa el tipo de retorno de `confirmPaymentIntent()`.

## Enumeraciones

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

`DeviceGroup` asigna un `DeviceType` a un grupo de imágenes correspondiente a ese tipo de dispositivo: `stripe_m2`, `chipper`, `wisepad`, `wisepose`, `s700`, `apple`, `tapToPayDevice`, `unknown`. Este enum está documentado como algo de referencia únicamente, ya que se utiliza para seleccionar las imágenes correspondientes a cada tipo de dispositivo. No se debe pasar este enum a las funciones `discoverReaders` o `connectReader`.
