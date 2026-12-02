---
title: "iOS 订阅集成"
sourceRevision: "1f8e25abf48586cb6e2bdde6a811593d3a61ca97aa92c5e0dbcd7a7cb9cf3799"
---
# 在 iOS 上通过 Stripe Billing 提供订阅

此包包含了[Stripe 的试验性 BillingSDK](https://docs.stripe.com/billing/subscriptions/manage-ios)。请使用已启用的预览账户进行使用。在启用结账功能之前，请确认您的应用符合相关要求，并且符合 App Store 的规范。

## 在 iOS 上安装

在 Capacitor 9 以及 iOS 16 或更高版本中，可以使用 Swift Package Manager 来管理相关包。

```sh
npm install --save-exact @capacitor-community/stripe-billing@9.0.0-0
npx cap sync ios
```

对于 Capacitor 8 应用，使用 `npm install @capacitor-community/stripe-billing@8` 安装 v8 插件，然后执行相同的同步命令。

## 后端职责

验证应用用户的身份，在服务端查找对应的 Stripe Customer，并在每次触发 `customerSessionRequested` 时创建**新的 Customer Session**。切勿接受不可信客户端提供的 Customer ID，不要将 Stripe 私密 API 密钥嵌入应用、记录返回的密钥或跨请求复用 Customer Session 密钥。

在 Customer Session 上启用 `buy_button`、`active_entitlements` 和 `customer_portal`，然后返回：

```json
{
  "customer": "cus_...",
  "clientSecret": "cuss_...",
  "expiresAt": 1800000000
}
```

`expiresAt` 是以**秒**为单位的 Unix 时间戳，不是毫秒。请对未通过身份验证的请求返回 HTTP 401。已登录的应用遇到登录被拒绝或过期时，必须按失败处理并要求用户重新验证身份，不能静默切换到匿名结账。

该固定不变的本地 SDK 会使用 Stripe API 版本`2025-07-30.basil`进行通信，并且采用私有预览版端点。Stripe 当前的在线文档建议使用`2026-08-26.dahlia`或更高版本的 API 进行后端通信。请确保您启用的预览功能同时支持固定不变的 SDK 以及后端 API 版本；仅拥有更新版本的服务器 API 是无法获得预览访问权的。

例如，在使用了 Stripe 服务器 SDK 的现有认证服务器处理程序中：

```ts
// user 由服务器上已验证用户身份的中间件提供。
// stripe 是服务器端的 Stripe 客户端，已为启用的预览功能完成配置。
const session = await stripe.customerSessions.create({
  customer: user.stripeCustomerId,
  components: {
    buy_button: { enabled: true },
    active_entitlements: { enabled: true },
    customer_portal: { enabled: true },
  },
});
return Response.json({
  customer: session.customer,
  clientSecret: session.client_secret,
  expiresAt: session.expires_at,
});
```

如果稳定版 SDK 尚不提供这些组件，请使用为预览版提供的 Stripe 服务端 SDK 和类型。在 Stripe 中配置购买按钮、订阅价格、产品权益及 Customer Portal。在后端验证 webhook 并执行功能访问控制。客户端权益仅用于决定显示哪些界面，不构成授权边界。

## 应用示例

在 `initialize` **之前**注册会话监听器，并至少保留到 `reset` 完成之后。每个请求都必须在 30 秒内收到一次响应；过期或重复的响应会被拒绝。只要同一请求仍在等待，就可以修正无效响应。

```ts
import { Capacitor } from '@capacitor/core';
import { StripeBilling, type CustomerSession } from '@capacitor-community/stripe-billing';

if (Capacitor.getPlatform() !== 'ios') {
  throw new Error('This subscription integration requires iOS');
}

const sessionListener = await StripeBilling.addListener('customerSessionRequested', async ({ requestId }) => {
  let session: CustomerSession | null = null;
  let failed = false;
  try {
    const response = await fetch('https://your-backend.example.com/customer-session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${await getAuthToken()}` },
    });
    if (!response.ok) throw new Error('Customer Session request failed');
    session = (await response.json()) as CustomerSession;
  } catch {
    failed = true;
  }
  try {
    await StripeBilling.setCustomerSession({ requestId, session, failed });
  } catch {
    // 重置或请求超时可能已使此响应失效。
    // 如果应用仍处于登录状态，则显示身份验证错误；请勿将密钥等敏感信息写入日志。
  }
});

const entitlementListener = await StripeBilling.addListener('entitlementsChanged', ({ entitlements }) => {
  updatePremiumUI(entitlements.some((item) => item.lookupKey === 'premium'));
});
const errorListener = await StripeBilling.addListener('billingError', ({ message }) => {
  showError(message);
});

await StripeBilling.initialize({
  publishableKey: 'pk_test_...',
  maximumStaleEntitlementsDuration: 300,
});

// 初始化完成后再启用订阅操作。
```

`getAuthToken`、`updatePremiumUI` 和 `showError` 是应用自行实现的函数。示例假定用户已登录。若应用有意支持匿名结账，只有在确认用户确实处于匿名状态后才能返回 `session: null, failed: false`。网络错误和 HTTP 401 响应均应视为失败。

### 独立的界面操作

将这些函数分别绑定到应用中的不同操作，不要将它们串成结账流程。SDK 操作必须串行执行，并发调用会被拒绝，以免竞相修改 SDK 缓存。已有操作待处理时，仍可发送会话响应并调用 `reset`。

```ts
async function purchaseSubscription(): Promise<void> {
  await StripeBilling.presentBuyButton({ id: 'buy_btn_...' });
}

async function manageSubscription(): Promise<void> {
  await StripeBilling.presentCustomerPortal();
  // 使用 { external: true } 可在默认浏览器中打开门户。
}

async function refreshAccess(): Promise<void> {
  const { active } = await StripeBilling.hasEntitlement({ lookupKey: 'premium', forceRefresh: true });
  updatePremiumUI(active);
}

async function signOutBilling(): Promise<void> {
  // 先禁用应用界面中的订阅操作。
  await StripeBilling.reset();
  await sessionListener.remove();
  await entitlementListener.remove();
  await errorListener.remove();
  // 下次登录时重新注册监听器并初始化。
}
```

当应用从外部结算页面或外部门户返回时，请调用`refreshAccess`函数。在初始化过程中、其他 SDK 操作执行时以及账户发生变更时，应禁用订阅相关功能。

`getBuyButton({ id })` 加载按钮元数据。`presentBuyButton` 加载 SDK 的原生按钮，并在可关闭的面板中展示；点击按钮会在默认浏览器中打开 Stripe 结账页面。Promise 完成只表示**按钮已展示**，不代表已付款。`null` 会话用于明确选择的匿名结账；后端失败时必须设置 `failed: true`，防止错误被静默转换为匿名购买。

`getActiveEntitlements({ forceRefresh: true })` 返回 `{ entitlements }`，`hasEntitlement` 返回 `{ active }`。网络刷新失败时，SDK 可以使用缓存的权益；即使是 `forceRefresh` 也不能证明付款成功。`entitlementsChanged` 是 SDK 的刷新通知，并非实时 webhook 订阅。应用内门户关闭后会刷新权益；从外部结账或门户返回时，请显式刷新。

切换用户前务必等待 `reset` 完成。它会取消待处理的会话请求和操作、关闭插件界面、清除 SDK 缓存、发出空的权益列表，并要求重新初始化。初始化也会清除上游缓存，因为所固定版本的 SDK 没有按客户隔离持久化权益。仅移除事件监听器并不能退出登录。

## 试用仓库中的示例

[Angular Billing 演示版](../../../demo/angular/README.md#billing-demo-on-ios)能够自动创建临时测试客户和认证信息。其[演示版后端系统](../../../demo/server/README.md#billing-demo-private-preview-test-mode-only)是一个仅用于测试环境的匿名系统。实际生产环境的应用则需要实现上述的用户认证机制；不过，该演示版中的认证信息并不适用于实际生产环境中的登录机制。
