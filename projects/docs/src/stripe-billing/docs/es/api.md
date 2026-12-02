---
title: "API"
sourceRevision: "99e755f6a0b27adfc265ac58ae39a0dc39254bc39e1f5b0995ab5d930d655011"
---
* [`initialize(...)`](#initialize)
* [`setCustomerSession(...)`](#setcustomersession)
* [`getBuyButton(...)`](#getbuybutton)
* [`presentBuyButton(...)`](#presentbuybutton)
* [`getActiveEntitlements(...)`](#getactiveentitlements)
* [`hasEntitlement(...)`](#hasentitlement)
* [`presentCustomerPortal(...)`](#presentcustomerportal)
* [`reset()`](#reset)
* [`addListener('customerSessionRequested', ...)`](#addlistenercustomersessionrequested-)
* [`addListener('entitlementsChanged', ...)`](#addlistenerentitlementschanged-)
* [`addListener('billingError', ...)`](#addlistenerbillingerror-)
* [`removeAllListeners()`](#removealllisteners)
* [Interfaces](#interfaces)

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
