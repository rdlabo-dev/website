---
title: "Primeros pasos"
sourceRevision: "581be77a0007f95eb13194fc5d2956b83eed08fbef436b7e0cd93f4b45ff5723"
---
# @capacitor-community/stripe-billing

Integración experimental y opcional de Stripe BillingSDK para **iOS 16+ / Capacitor 9**. Admite botones de compra de suscripciones, Customer Sessions, derechos de acceso activos y Customer Portal. No añade BillingSDK a los paquetes Payment, Identity ni Terminal.

## Instalación

```sh
npm install --save-exact @capacitor-community/stripe-billing@9.0.0-0
npx cap sync ios
```

Para una aplicación de Capacitor 8, instala la versión 8 del plugin con `npm install @capacitor-community/stripe-billing@8` y ejecuta el mismo comando de sincronización.

Usa **Swift Package Manager**. El SDK original no incluye una especificación para CocoaPods. Este paquete no es compatible con CocoaPods, Android ni la web. Comprueba `Capacitor.getPlatform() === 'ios'` antes de cada llamada. En las plataformas no compatibles, las llamadas se rechazan porque no están implementadas.

La API [BillingSDK](https://github.com/stripe-samples/billing-ios-sdk) es experimental y requiere acceso a las API de previsualización privadas de Stripe. Su dependencia está fijada en la versión `02416cf6bb57fa9ede1786ea8ac127ea05fa9b87`, ya que la API no tiene etiquetas de lanzamiento. Esta API puede cambiar durante el proceso de previsualización. Consulte [ejemplos de integración y backend](/docs/integration).

El servidor se encarga de la autenticación, la correspondencia entre usuarios y Customer, la creación de Customer Sessions nuevas, la configuración del catálogo y la autorización de acceso. La aplicación gestiona los listeners, las acciones de la interfaz nativa, la visualización de los derechos de acceso y `reset` al cambiar de cuenta. Mostrar la interfaz no confirma el pago.

Para disfrutar de una experiencia de prueba con solo un clic, utilice la [demostración de Angular Billing](/docs/demo/angular/README#billing-demo-on-ios). Sus credenciales de prueba son anónimas, y están separadas de las credenciales de autenticación utilizadas en la producción.

## API

<docgen-index>

* [`initialize(...)`](/docs/readme#initialize)
* [`setCustomerSession(...)`](/docs/readme#setcustomersession)
* [`getBuyButton(...)`](/docs/readme#getbuybutton)
* [`presentBuyButton(...)`](/docs/readme#presentbuybutton)
* [`getActiveEntitlements(...)`](/docs/readme#getactiveentitlements)
* [`hasEntitlement(...)`](/docs/readme#hasentitlement)
* [`presentCustomerPortal(...)`](/docs/readme#presentcustomerportal)
* [`reset()`](/docs/readme#reset)
* [`addListener('customerSessionRequested', ...)`](/docs/readme#addlistenercustomersessionrequested-)
* [`addListener('entitlementsChanged', ...)`](/docs/readme#addlistenerentitlementschanged-)
* [`addListener('billingError', ...)`](/docs/readme#addlistenerbillingerror-)
* [`removeAllListeners()`](/docs/readme#removealllisteners)
* [Interfaces](/docs/readme#interfaces)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

Es un paquete experimental, compatible únicamente con iOS 16 y el Swift Package Manager. No es compatible con Android ni con otros sistemas web.

### initialize(...)

```typescript
initialize(options: InitializeOptions) => Promise<void>
```

Registra customerSessionRequested antes de inicializar. Llama a reset antes de cambiar de usuario.

| Parámetro         | Tipo                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#initializeoptions">InitializeOptions</a></code> |

--------------------


### setCustomerSession(...)

```typescript
setCustomerSession(options: CustomerSessionResponse) => Promise<void>
```

Completa una solicitud de sesión en 30 segundos. Se rechazan las respuestas obsoletas o duplicadas.

| Parámetro         | Tipo                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| **`options`** | <code><a href="#customersessionresponse">CustomerSessionResponse</a></code> |

--------------------


### getBuyButton(...)

```typescript
getBuyButton(options: { id: string; }) => Promise<BuyButton>
```

| Parámetro         | Tipo                         |
| ------------- | ---------------------------- |
| **`options`** | <code>{ id: string; }</code> |

**Devuelve:** <code>Promise&lt;<a href="#buybutton">BuyButton</a>&gt;</code>

--------------------


### presentBuyButton(...)

```typescript
presentBuyButton(options: { id: string; }) => Promise<void>
```

Muestra el botón de compra nativo del SDK. La promesa se resuelve al mostrarlo, sin esperar a que se complete el pago.

| Parámetro         | Tipo                         |
| ------------- | ---------------------------- |
| **`options`** | <code>{ id: string; }</code> |

--------------------


### getActiveEntitlements(...)

```typescript
getActiveEntitlements(options?: { forceRefresh?: boolean | undefined; } | undefined) => Promise<{ entitlements: Entitlement[]; }>
```

| Parámetro         | Tipo                                     |
| ------------- | ---------------------------------------- |
| **`options`** | <code>{ forceRefresh?: boolean; }</code> |

**Devuelve:** <code>Promise&lt;{ entitlements: Entitlement[]; }&gt;</code>

--------------------


### hasEntitlement(...)

```typescript
hasEntitlement(options: { lookupKey: string; forceRefresh?: boolean; }) => Promise<{ active: boolean; }>
```

| Parámetro         | Tipo                                                        |
| ------------- | ----------------------------------------------------------- |
| **`options`** | <code>{ lookupKey: string; forceRefresh?: boolean; }</code> |

**Devuelve:** <code>Promise&lt;{ active: boolean; }&gt;</code>

--------------------


### presentCustomerPortal(...)

```typescript
presentCustomerPortal(options?: { external?: boolean | undefined; } | undefined) => Promise<void>
```

De forma predeterminada, abre el portal dentro de la aplicación. La promesa se resuelve al mostrarlo o abrirlo, sin esperar a que cambie la suscripción.

| Parámetro         | Tipo                                 |
| ------------- | ------------------------------------ |
| **`options`** | <code>{ external?: boolean; }</code> |

--------------------


### reset()

```typescript
reset() => Promise<void>
```

Cancela las operaciones pendientes, cierra la interfaz del complemento y borra la sesión y las cachés. Vuelve a llamar a initialize antes de usarlo de nuevo.

--------------------


### addListener('customerSessionRequested', ...)

```typescript
addListener(eventName: 'customerSessionRequested', listenerFunc: (event: { requestId: string; }) => void) => Promise<PluginListenerHandle>
```

Obtén una Customer Session nueva de tu servidor para cada solicitud. Nunca guardes su secreto en caché.

| Parámetro              | Tipo                                                    |
| ------------------ | ------------------------------------------------------- |
| **`eventName`**    | <code>'customerSessionRequested'</code>                 |
| **`listenerFunc`** | <code>(event: { requestId: string; }) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener('entitlementsChanged', ...)

```typescript
addListener(eventName: 'entitlementsChanged', listenerFunc: (event: { entitlements: Entitlement[]; }) => void) => Promise<PluginListenerHandle>
```

Notificaciones de actualización del SDK. No corresponden a una suscripción a notificaciones push del servidor.

| Parámetro              | Tipo                                                              |
| ------------------ | ----------------------------------------------------------------- |
| **`eventName`**    | <code>'entitlementsChanged'</code>                                |
| **`listenerFunc`** | <code>(event: { entitlements: Entitlement[]; }) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener('billingError', ...)

```typescript
addListener(eventName: 'billingError', listenerFunc: (event: { message: string; }) => void) => Promise<PluginListenerHandle>
```

Errores al pulsar el botón de compra nativo que se muestra.

| Parámetro              | Tipo                                                  |
| ------------------ | ----------------------------------------------------- |
| **`eventName`**    | <code>'billingError'</code>                           |
| **`listenerFunc`** | <code>(event: { message: string; }) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

--------------------


### Interfaces


#### InitializeOptions

| Propiedad                                   | Tipo                | Descripción                                                          |
| -------------------------------------- | ------------------- | -------------------------------------------------------------------- |
| **`publishableKey`**                   | <code>string</code> |                                                                      |
| **`maximumStaleEntitlementsDuration`** | <code>number</code> | Antigüedad máxima de los derechos de acceso antes de actualizarlos, en segundos. Valor predeterminado: 300. |


#### CustomerSessionResponse

| Propiedad            | Tipo                                                                | Descripción                                                                           |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **`requestId`** | <code>string</code>                                                 |                                                                                       |
| **`session`**   | <code><a href="#customersession">CustomerSession</a> \| null</code> | Una sesión nueva, o null únicamente si el usuario ha cerrado sesión.                            |
| **`failed`**    | <code>boolean</code>                                                | Establece true si falla el servidor o la red. No pases al pago anónimo sin avisar. |


#### CustomerSession

| Propiedad               | Tipo                | Descripción                                                           |
| ------------------ | ------------------- | --------------------------------------------------------------------- |
| **`customer`**     | <code>string</code> |                                                                       |
| **`clientSecret`** | <code>string</code> |                                                                       |
| **`expiresAt`**    | <code>number</code> | Marca de tiempo Unix en segundos que devuelve el servidor autenticado. |


#### BuyButton

| Propiedad               | Tipo                 | Descripción                                                     |
| ------------------ | -------------------- | --------------------------------------------------------------- |
| **`id`**           | <code>string</code>  |                                                                 |
| **`active`**       | <code>boolean</code> |                                                                 |
| **`callToAction`** | <code>string</code>  |                                                                 |
| **`amount`**       | <code>string</code>  | Importe en la unidad mínima de la moneda, como cadena proporcionada por Stripe. |
| **`currency`**     | <code>string</code>  |                                                                 |


#### Entitlement

| Propiedad            | Tipo                |
| --------------- | ------------------- |
| **`id`**        | <code>string</code> |
| **`feature`**   | <code>string</code> |
| **`lookupKey`** | <code>string</code> |


#### PluginListenerHandle

| Propiedad         | Tipo                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |

</docgen-api>
