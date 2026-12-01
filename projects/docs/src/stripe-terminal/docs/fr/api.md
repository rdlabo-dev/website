---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "954c71068d6a9683d847423cdc724b3a17cdf6c7fc1401d6989e65f22a2f88a2"
---
Référence de `@capacitor-community/stripe-terminal` v9.0.0-0. Les plateformes compatibles avec les types de connexion et les API Tap to Pay sont décrites dans [Configuration](/docs/configuration).

## Méthodes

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

Chaque surcharge de `addListener` possède sa propre signature. Le tableau `TerminalEventsEnum` ci-dessous contient uniquement les noms des membres et leurs valeurs textuelles ; il ne reprend pas ces surcharges.

`DiscoveringReaders` et `CancelDiscoveredReaders` figurent dans l’énumération et sont émis par la recherche native, mais ne disposent pas de surcharge typée dans cette liste.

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

## Alias de types

!::TapToPayColor::

!::TapToPayTapZone::

`TerminalResultInterface` est une union de noms d’événements de résultat du paiement : `TerminalEventsEnum.ConfirmedPaymentIntent`, `CollectedPaymentIntent`, `Canceled` et `Failed`. Cet alias pratique n’est pas le type de retour de `confirmPaymentIntent()`.

## Énumérations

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

`DeviceGroup` associe un `DeviceType` à un groupe d’images de lecteurs (`stripe_m2`, `chipper`, `wisepad`, `wisepose`, `s700`, `apple`, `tapToPayDevice`, `unknown`). Cette énumération sert uniquement de référence pour choisir des images ; elle ne doit pas être transmise à `discoverReaders` ou `connectReader`.
