---
title: "快速入门"
sourceRevision: "581be77a0007f95eb13194fc5d2956b83eed08fbef436b7e0cd93f4b45ff5723"
---
# @capacitor-community/stripe-billing

适用于 **iOS 16+ / Capacitor 9** 的可选实验性 Stripe BillingSDK 集成。支持订阅购买按钮、Customer Sessions、当前有效的权益和 Customer Portal。此集成不会将 BillingSDK 添加到 Payment、Identity 或 Terminal 软件包中。

## 安装

```sh
npm install --save-exact @capacitor-community/stripe-billing@9.0.0-0
npx cap sync ios
```

对于 Capacitor 8 应用，使用 `npm install @capacitor-community/stripe-billing@8` 安装 v8 插件，然后执行相同的同步命令。

请使用 **Swift Package Manager**。上游 SDK 未提供 CocoaPods 规格文件，此软件包不支持 CocoaPods、Android 或 Web。请在调用前使用 `Capacitor.getPlatform() === 'ios'` 检查平台。在不受支持的平台上，调用会因未实现而被拒绝。

上游版本的[BillingSDK](https://github.com/stripe-samples/billing-ios-sdk)目前处于试验阶段，需要使用 Stripe 的私有预览版 API。该功能的依赖项被固定在`02416cf6bb57fa9ede1786ea8ac127ea05fa9b87`版本上，因为上游版本并未有正式的发布标签。该 API 可能会随着预览版的更新而发生变化。请参阅[集成与后端使用示例](/docs/integration)。

后端负责身份验证、用户与 Customer 的映射、新建 Customer Session、目录配置和访问授权。应用负责监听器、原生界面操作、权益展示，以及账户切换时的 `reset`。界面成功展示不代表付款已确认。

如果您希望进行一次性测试，可以使用[Angular Billing 演示版](/docs/demo/angular/README#billing-demo-on-ios)；该版本的测试账号信息是与生产环境不同的，因此更加匿名。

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
* [接口](/docs/readme#interfaces)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

此功能为实验性功能，仅支持 iOS 16+ 和 Swift Package Manager。Android 和 Web 平台不受支持。

### initialize(...)

```typescript
initialize(options: InitializeOptions) => Promise<void>
```

在初始化前注册 customerSessionRequested。切换用户前调用 reset。

| 参数         | 类型                                                            |
| ------------- | --------------------------------------------------------------- |
| **`options`** | <code><a href="#initializeoptions">InitializeOptions</a></code> |

--------------------


### setCustomerSession(...)

```typescript
setCustomerSession(options: CustomerSessionResponse) => Promise<void>
```

在 30 秒内完成一次会话请求；过期或重复的响应会被拒绝。

| 参数         | 类型                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| **`options`** | <code><a href="#customersessionresponse">CustomerSessionResponse</a></code> |

--------------------


### getBuyButton(...)

```typescript
getBuyButton(options: { id: string; }) => Promise<BuyButton>
```

| 参数         | 类型                         |
| ------------- | ---------------------------- |
| **`options`** | <code>{ id: string; }</code> |

**返回值：** <code>Promise&lt;<a href="#buybutton">BuyButton</a>&gt;</code>

--------------------


### presentBuyButton(...)

```typescript
presentBuyButton(options: { id: string; }) => Promise<void>
```

展示 SDK 的原生购买按钮。按钮一经展示，Promise 即完成，无需等待付款完成。

| 参数         | 类型                         |
| ------------- | ---------------------------- |
| **`options`** | <code>{ id: string; }</code> |

--------------------


### getActiveEntitlements(...)

```typescript
getActiveEntitlements(options?: { forceRefresh?: boolean | undefined; } | undefined) => Promise<{ entitlements: Entitlement[]; }>
```

| 参数         | 类型                                     |
| ------------- | ---------------------------------------- |
| **`options`** | <code>{ forceRefresh?: boolean; }</code> |

**返回值：** <code>Promise&lt;{ entitlements: Entitlement[]; }&gt;</code>

--------------------


### hasEntitlement(...)

```typescript
hasEntitlement(options: { lookupKey: string; forceRefresh?: boolean; }) => Promise<{ active: boolean; }>
```

| 参数         | 类型                                                        |
| ------------- | ----------------------------------------------------------- |
| **`options`** | <code>{ lookupKey: string; forceRefresh?: boolean; }</code> |

**返回：** <code>Promise&lt;{ active: boolean; }&gt;</code>

--------------------


### presentCustomerPortal(...)

```typescript
presentCustomerPortal(options?: { external?: boolean | undefined; } | undefined) => Promise<void>
```

默认在应用内打开门户。展示或启动时 Promise 即完成，无需等待订阅变更。

| 参数         | 类型                                 |
| ------------- | ------------------------------------ |
| **`options`** | <code>{ external?: boolean; }</code> |

--------------------


### reset()

```typescript
reset() => Promise<void>
```

取消待处理的工作，关闭插件界面，并清除会话和缓存。再次使用前需重新调用 initialize。

--------------------


### addListener('customerSessionRequested', ...)

```typescript
addListener(eventName: 'customerSessionRequested', listenerFunc: (event: { requestId: string; }) => void) => Promise<PluginListenerHandle>
```

每个请求都应从后端获取新的 Customer Session，切勿缓存其密钥。

| 参数              | 类型                                                    |
| ------------------ | ------------------------------------------------------- |
| **`eventName`**    | <code>'customerSessionRequested'</code>                 |
| **`listenerFunc`** | <code>(event: { requestId: string; }) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener('entitlementsChanged', ...)

```typescript
addListener(eventName: 'entitlementsChanged', listenerFunc: (event: { entitlements: Entitlement[]; }) => void) => Promise<PluginListenerHandle>
```

SDK 刷新通知，并非服务器推送订阅。

| 参数              | 类型                                                              |
| ------------------ | ----------------------------------------------------------------- |
| **`eventName`**    | <code>'entitlementsChanged'</code>                                |
| **`listenerFunc`** | <code>(event: { entitlements: Entitlement[]; }) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener('billingError', ...)

```typescript
addListener(eventName: 'billingError', listenerFunc: (event: { message: string; }) => void) => Promise<PluginListenerHandle>
```

点击已显示的原生购买按钮时产生的错误。

| 参数              | 类型                                                  |
| ------------------ | ----------------------------------------------------- |
| **`eventName`**    | <code>'billingError'</code>                           |
| **`listenerFunc`** | <code>(event: { message: string; }) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### removeAllListeners()

```typescript
removeAllListeners() => Promise<void>
```

--------------------


### 接口


#### InitializeOptions

| 属性                                   | 类型                | 说明                                                          |
| -------------------------------------- | ------------------- | -------------------------------------------------------------------- |
| **`publishableKey`**                   | <code>string</code> |                                                                      |
| **`maximumStaleEntitlementsDuration`** | <code>number</code> | 刷新权益前允许的最长缓存时间，单位为秒。默认为 300。 |


#### CustomerSessionResponse

| 属性            | 类型                                                                | 说明                                                                           |
| --------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **`requestId`** | <code>string</code>                                                 |                                                                                       |
| **`session`**   | <code><a href="#customersession">CustomerSession</a> \| null</code> | 新会话；仅当用户未登录时返回 null。                            |
| **`failed`**    | <code>boolean</code>                                                | 后端或网络故障时设为 true。不要在未告知用户的情况下回退到匿名结账。 |


#### CustomerSession

| 属性               | 类型                | 说明                                                           |
| ------------------ | ------------------- | --------------------------------------------------------------------- |
| **`customer`**     | <code>string</code> |                                                                       |
| **`clientSecret`** | <code>string</code> |                                                                       |
| **`expiresAt`**    | <code>number</code> | 经身份验证的后端返回的 Unix 时间戳，单位为秒。 |


#### BuyButton

| 属性               | 类型                 | 说明                                                     |
| ------------------ | -------------------- | --------------------------------------------------------------- |
| **`id`**           | <code>string</code>  |                                                                 |
| **`active`**       | <code>boolean</code> |                                                                 |
| **`callToAction`** | <code>string</code>  |                                                                 |
| **`amount`**       | <code>string</code>  | 以该币种最小单位表示的金额，由 Stripe 以字符串形式提供。 |
| **`currency`**     | <code>string</code>  |                                                                 |


#### Entitlement

| 属性            | 类型                |
| --------------- | ------------------- |
| **`id`**        | <code>string</code> |
| **`feature`**   | <code>string</code> |
| **`lookupKey`** | <code>string</code> |


#### PluginListenerHandle

| 属性         | 类型                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |

</docgen-api>
