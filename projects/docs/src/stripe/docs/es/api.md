---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "7a3dc80a44be80437d38a146f5520536916d364bfa0502a50052c3c96e720b78"
---
Referencia generada a partir de los metadatos públicos de la API de `@capacitor-community/stripe` v9.0.0. Las páginas de cada método explican las limitaciones por plataforma, los campos de opciones heredados, el ciclo de vida de los listeners de resultados y las responsabilidades del servidor.

Consulta [Embedded Payment Element](/docs/embedded-payment-element) para usar la función exportada `EmbeddedPaymentElement.create()` y los métodos `confirm()` y `destroy()` del elemento montado.

## Métodos

!::initialize::

!::handleURLCallback::

!::isApplePayAvailable::

!::createApplePay::

!::presentApplePay::

!::updateApplePaySheet::

!::isGooglePayAvailable::

!::createGooglePay::

!::presentGooglePay::

!::createPaymentFlow::

!::presentPaymentFlow::

!::confirmPaymentFlow::

!::createPaymentSheet::

!::presentPaymentSheet::

!::addListener::

## Interfaces

### Opciones heredadas de PaymentSheet y PaymentFlow

Las interfaces `CreatePaymentSheetOption` y `CreatePaymentFlowOption` extienden la interfaz exportada `BasePaymentOption`. La tabla resume los campos heredados.

| Propiedad | Tipo | Plataforma o finalidad |
| --- | --- | --- |
| `defaultBillingDetails` | `DefaultBillingDetails` | iOS y Android |
| `shippingDetails` | `AddressDetails` | Android |
| `billingDetailsCollectionConfiguration` | `BillingDetailsCollectionConfiguration` | iOS y Android |
| `customerEphemeralKeySecret` | `string` | Se utiliza con `customerId` |
| `customerId` | `string` | Customer de Stripe |
| `enableApplePay` | `boolean` | PaymentSheet nativo |
| `applePayMerchantId` | `string` | Obligatorio cuando Apple Pay está habilitado |
| `enableGooglePay` | `boolean` | PaymentSheet nativo |
| `GooglePayIsTesting` | `boolean` | Modo de prueba de Google Pay en Android |
| `countryCode` | `string` | País de la cartera digital. Valor predeterminado: `US` |
| `merchantDisplayName` | `string` | Nombre del comercio en PaymentSheet |
| `returnURL` | `string` | Autenticación mediante redirección en iOS |
| `allowsDelayedPaymentMethods` | `boolean` | Métodos de pago diferido en iOS y Android. Valor predeterminado: `false` |
| `paymentMethodLayout` | `'horizontal' \| 'vertical' \| 'automatic'` | iOS / Android |
| `style` | `'alwaysLight' \| 'alwaysDark'` | iOS |
| `withZipCode` | `boolean` | Web |
| `currencyCode` | `string` | Google Pay con SetupIntent nativo |

Estos son campos opcionales. Para conocer las combinaciones posibles y las limitaciones relacionadas con el uso de estos campos en la web, consulte [PaymentSheet](/docs/payment-sheet) y [PaymentFlow](/docs/payment-flow).

!::StripeInitializationOptions::

!::StripeURLHandlingOptions::

!::EmbeddedPaymentElementState::

!::CreatePaymentSheetOption::

!::CreatePaymentFlowOption::

!::CreateApplePayOption::

!::UpdateApplePaySheetOption::

!::CreateGooglePayOption::

!::PaymentSummaryItem::

!::DefaultBillingDetails::

!::Address::

!::AddressDetails::

!::BillingDetailsCollectionConfiguration::

!::DidSelectShippingContact::

!::DidCreatePaymentMethod::

!::ShippingContact::

!::PluginListenerHandle::

## Alias de tipos

!::PaymentSheetResultInterface::

!::PaymentFlowResultInterface::

!::ApplePayResultInterface::

!::GooglePayResultInterface::

!::CollectionMode::

!::AddressCollectionMode::

## Enumeraciones

!::PaymentSheetEventsEnum::

!::PaymentFlowEventsEnum::

!::EmbeddedPaymentElementEventsEnum::

!::ApplePayEventsEnum::

!::GooglePayEventsEnum::
