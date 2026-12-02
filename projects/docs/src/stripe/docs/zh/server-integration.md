---
title: "服务器集成"
code: []
scrollActiveLine: []
sourceRevision: "79c27e0252cc6f0589f6711196ce3f772b75ef998763acfd35cd67689ba38728"
---
`@capacitor-community/stripe` 只接受可以安全交给客户端的值。后端使用 Stripe 私密密钥创建 PaymentIntent、SetupIntent、Customer 和临时密钥。插件不会调用需要私密密钥的 API。

## 私密密钥仅限服务端使用

请将 `sk_live_...` 和 `sk_test_...` 保留在服务器上。应用只能通过 `Stripe.initialize` 或 Android 的 Google Pay 元数据接收可发布密钥。切勿在 Capacitor 配置、版本控制或客户端日志中放入私密密钥。

## 请求的身份验证与授权边界

在服务端验证应用用户的身份并选择对应的 Customer。根据服务端管理的商品和订单数据确定金额与币种，不要信任客户端任意传入的金额或 Customer ID。重试创建付款时应保证幂等性，并在更改订单状态前验证 webhook 签名。

示例端点返回如下结构，但其公开测试路由没有生产环境所需的身份验证和订单授权。可以复用响应契约，但必须为生产环境实现自己的访问控制。

## 客户端密钥

创建 [PaymentIntent](https://stripe.com/docs/payments/payment-intents) 可立即收款；若要保存付款方式供日后使用，则创建 [SetupIntent](https://stripe.com/docs/payments/save-and-reuse)。请将 Intent 的**客户端密钥**返回给应用，而不是 Stripe 私密密钥或原始扣款对象。

Customer 临时密钥是可选的。要让 PaymentSheet 或 PaymentFlow 展示已保存的付款方式，需将其与 Customer ID 搭配使用。如果向插件传入 `customerId`，则也必须传入 `customerEphemeralKeySecret`。不关联 Customer 的 PaymentIntent 也是有效的。

将服务器字段映射到插件选项：

| 服务端字段    | 插件选项                |
| --------------- | ---------------------------- |
| `paymentIntent` | `paymentIntentClientSecret`  |
| `setupIntent`   | `setupIntentClientSecret`    |
| `ephemeralKey`  | `customerEphemeralKeySecret` |
| `customer`      | `customerId`                 |

## 响应结构

关联 Customer 的 PaymentIntent：

```json
{
  "paymentIntent": "pi_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

关联 Customer 的 SetupIntent：

```json
{
  "setupIntent": "seti_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

未关联 Customer 的 PaymentIntent：

```json
{
  "paymentIntent": "pi_..._secret_..."
}
```

Apple Pay 使用 PaymentIntent 的客户端密钥。Google Pay 在 Web 上使用 PaymentIntent 的客户端密钥，在 Android 上还可以通过沿用旧名的 `paymentIntentClientSecret` 选项传入 SetupIntent 客户端密钥。原生 PaymentSheet 和 PaymentFlow 接受这两类 Intent 的密钥，Customer 字段可选。当前 Web 实现中，PaymentSheet 仅支持 PaymentIntent，PaymentFlow 则支持两者。

## 通过 webhook 核实支付结果

设备上的 `Completed` 只是界面状态，不能证明 Stripe 已收款。请仅在服务端验证付款成功后履约，例如处理签名已验证的 `payment_intent.succeeded` [Stripe webhook](https://docs.stripe.com/webhooks)。`setup_intent.succeeded` 表示已保存付款方式供将来使用，并不代表已付款。

`Canceled` 表示顾客关闭了面板；`Failed` 和 `FailedToLoad` 表示错误。如果先前的 Intent 无法再确认，请先创建新的 Intent，再重试。

用于展示上述形状的官方测试服务器地址是：[capacitor-community/stripe/demo/server](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/server)。
