---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "663a5eba77e9e0c13e91df867bd795acd50e0f2a5561992403411d4d95582986"
---
Referencia generada a partir de los metadatos públicos de la API de `@capacitor-community/stripe` v9.0.0-0. Las páginas de cada método explican las limitaciones por plataforma, los campos de opciones heredados, el ciclo de vida de los listeners de resultados y las responsabilidades del servidor.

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

Las clases `CreatePaymentSheetOption` y `CreatePaymentFlowOption` extienden la clase `BasePaymentOption` exportada. Los metadatos de DocGen no expanden los campos heredados; por lo tanto, estos campos se enumeran aquí de forma explícita.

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
| `paymentMethodLayout` | `'horizontal' \| 'vertical' \| 'automatic'` | Android |
| `style` | `'alwaysLight' \| 'alwaysDark'` | iOS |
| `withZipCode` | `boolean` | Web |
| `currencyCode` | `string` | Google Pay con SetupIntent nativo |

Estos son campos opcionales. Para conocer las combinaciones posibles y las limitaciones relacionadas con el uso de estos campos en la web, consulte [PaymentSheet](/docs/payment-sheet) y [PaymentFlow](/docs/payment-flow).

!::StripeInitializationOptions::

!::StripeURLHandlingOptions::

!::CreatePaymentSheetOption::

!::CreatePaymentFlowOption::

!::CreateApplePayOption::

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

!::ApplePayEventsEnum::

!::GooglePayEventsEnum::
