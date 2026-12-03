---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "7a3dc80a44be80437d38a146f5520536916d364bfa0502a50052c3c96e720b78"
---
Aus den öffentlichen API-Metadaten von `@capacitor-community/stripe` v9.0.0 erzeugte Referenz. Plattformgrenzen, geerbte Optionsfelder, Lebenszyklus der Ergebnis-Listener und Serverzuständigkeiten sind auf den Methodenseiten dokumentiert.

Die exportierte Funktion `EmbeddedPaymentElement.create()` und die Methoden `confirm()` und `destroy()` des eingebundenen Elements sind im Leitfaden [Embedded Payment Element](/docs/embedded-payment-element) beschrieben.

## Methoden

<!-- !::initialize:: -->

<!-- !::handleURLCallback:: -->

<!-- !::isApplePayAvailable:: -->

<!-- !::createApplePay:: -->

<!-- !::presentApplePay:: -->

<!-- !::updateApplePaySheet:: -->

<!-- !::isGooglePayAvailable:: -->

<!-- !::createGooglePay:: -->

<!-- !::presentGooglePay:: -->

<!-- !::createPaymentFlow:: -->

<!-- !::presentPaymentFlow:: -->

<!-- !::confirmPaymentFlow:: -->

<!-- !::createPaymentSheet:: -->

<!-- !::presentPaymentSheet:: -->

<!-- !::addListener:: -->

## Interfaces

### Geerbte PaymentSheet- und PaymentFlow-Optionen

`CreatePaymentSheetOption` und `CreatePaymentFlowOption` erweitern das exportierte `BasePaymentOption`. Die Tabelle fasst die geerbten Felder zusammen.

| Eigenschaft | Typ | Plattform / Zweck |
| --- | --- | --- |
| `defaultBillingDetails` | `DefaultBillingDetails` | iOS und Android |
| `shippingDetails` | `AddressDetails` | Android |
| `billingDetailsCollectionConfiguration` | `BillingDetailsCollectionConfiguration` | iOS und Android |
| `customerEphemeralKeySecret` | `string` | Mit `customerId` verwenden |
| `customerId` | `string` | Stripe-Customer |
| `enableApplePay` | `boolean` | Natives PaymentSheet |
| `applePayMerchantId` | `string` | Erforderlich bei aktiviertem Apple Pay |
| `enableGooglePay` | `boolean` | Natives PaymentSheet |
| `GooglePayIsTesting` | `boolean` | Testmodus für Google Pay unter Android |
| `countryCode` | `string` | Wallet-Land, Standard `US` |
| `merchantDisplayName` | `string` | PaymentSheet-Händlername |
| `returnURL` | `string` | Weiterleitungsbasierte iOS-Authentifizierung |
| `allowsDelayedPaymentMethods` | `boolean` | Verzögerte Zahlungsmethoden unter iOS und Android; Standard `false` |
| `paymentMethodLayout` | `'horizontal' \| 'vertical' \| 'automatic'` | iOS / Android |
| `style` | `'alwaysLight' \| 'alwaysDark'` | iOS |
| `withZipCode` | `boolean` | Web |
| `currencyCode` | `string` | Google Pay mit nativem SetupIntent |

Dies sind optionale Felder. Kombinationen und Web-Einschränkungen beschreiben [PaymentSheet](/docs/payment-sheet) und [PaymentFlow](/docs/payment-flow).

<!-- !::StripeInitializationOptions:: -->

<!-- !::StripeURLHandlingOptions:: -->

<!-- !::EmbeddedPaymentElementState:: -->

<!-- !::CreatePaymentSheetOption:: -->

<!-- !::CreatePaymentFlowOption:: -->

<!-- !::CreateApplePayOption:: -->

<!-- !::UpdateApplePaySheetOption:: -->

<!-- !::CreateGooglePayOption:: -->

<!-- !::PaymentSummaryItem:: -->

<!-- !::DefaultBillingDetails:: -->

<!-- !::Address:: -->

<!-- !::AddressDetails:: -->

<!-- !::BillingDetailsCollectionConfiguration:: -->

<!-- !::DidSelectShippingContact:: -->

<!-- !::DidCreatePaymentMethod:: -->

<!-- !::ShippingContact:: -->

<!-- !::PluginListenerHandle:: -->

## Typaliase

<!-- !::PaymentSheetResultInterface:: -->

<!-- !::PaymentFlowResultInterface:: -->

<!-- !::ApplePayResultInterface:: -->

<!-- !::GooglePayResultInterface:: -->

<!-- !::CollectionMode:: -->

<!-- !::AddressCollectionMode:: -->

## Enums

<!-- !::PaymentSheetEventsEnum:: -->

<!-- !::PaymentFlowEventsEnum:: -->

<!-- !::EmbeddedPaymentElementEventsEnum:: -->

<!-- !::ApplePayEventsEnum:: -->

<!-- !::GooglePayEventsEnum:: -->
