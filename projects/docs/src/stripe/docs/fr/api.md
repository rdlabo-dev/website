---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "7a3dc80a44be80437d38a146f5520536916d364bfa0502a50052c3c96e720b78"
---
Référence générée à partir des métadonnées de l’API publique de `@capacitor-community/stripe` v9.0.0. Les limites des plateformes, les champs d’options hérités, le cycle de vie des écouteurs de résultat et les responsabilités du serveur sont documentés sur les pages des méthodes.

Consultez le guide [Embedded Payment Element](/docs/embedded-payment-element) pour utiliser la fonction exportée `EmbeddedPaymentElement.create()` et les méthodes `confirm()` et `destroy()` de l’élément monté.

## Méthodes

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

### Options héritées de PaymentSheet et PaymentFlow

`CreatePaymentSheetOption` et `CreatePaymentFlowOption` étendent le type exporté `BasePaymentOption`. Le tableau récapitule les champs hérités.

| Propriété | Type | Plateforme / usage |
| --- | --- | --- |
| `defaultBillingDetails` | `DefaultBillingDetails` | iOS et Android |
| `shippingDetails` | `AddressDetails` | Android |
| `billingDetailsCollectionConfiguration` | `BillingDetailsCollectionConfiguration` | iOS et Android |
| `customerEphemeralKeySecret` | `string` | À utiliser avec `customerId` |
| `customerId` | `string` | Customer Stripe |
| `enableApplePay` | `boolean` | PaymentSheet natif |
| `applePayMerchantId` | `string` | Obligatoire lorsque Apple Pay est activé |
| `enableGooglePay` | `boolean` | PaymentSheet natif |
| `GooglePayIsTesting` | `boolean` | Mode test de Google Pay sur Android |
| `countryCode` | `string` | Pays du portefeuille, `US` par défaut |
| `merchantDisplayName` | `string` | Nom du marchand dans PaymentSheet |
| `returnURL` | `string` | Authentification iOS avec redirection |
| `allowsDelayedPaymentMethods` | `boolean` | Moyens de paiement différés sur iOS et Android ; `false` par défaut |
| `paymentMethodLayout` | `'horizontal' \| 'vertical' \| 'automatic'` | iOS / Android |
| `style` | `'alwaysLight' \| 'alwaysDark'` | iOS |
| `withZipCode` | `boolean` | Web |
| `currencyCode` | `string` | Google Pay avec un SetupIntent natif |

Ces champs sont facultatifs. Consultez [PaymentSheet](/docs/payment-sheet) et [PaymentFlow](/docs/payment-flow) pour les combinaisons et les limites du Web.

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

## Alias de types

<!-- !::PaymentSheetResultInterface:: -->

<!-- !::PaymentFlowResultInterface:: -->

<!-- !::ApplePayResultInterface:: -->

<!-- !::GooglePayResultInterface:: -->

<!-- !::CollectionMode:: -->

<!-- !::AddressCollectionMode:: -->

## Énumérations

<!-- !::PaymentSheetEventsEnum:: -->

<!-- !::PaymentFlowEventsEnum:: -->

<!-- !::EmbeddedPaymentElementEventsEnum:: -->

<!-- !::ApplePayEventsEnum:: -->

<!-- !::GooglePayEventsEnum:: -->
