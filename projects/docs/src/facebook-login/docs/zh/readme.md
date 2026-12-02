---
title: "快速入门"
sourceRevision: "35b922be5c503326049f61275ee67acb082c0d1d8e4b274d0942ea0abd63c49e"
---
<p align="center"><br><img src="https://user-images.githubusercontent.com/236501/85893648-1c92e880-b7a8-11ea-926d-95355b8175c7.png" width="128" height="128" /></p>
<h3 align="center">Facebook Login</h3>
<p align="center"><strong><code>@capacitor-community/facebook-login</code></strong></p>
<p align="center">
  用于集成原生 Facebook Login 的 Capacitor 社区插件。
</p>

<!-- rdlabo-docs-omit -->
<p align="center">
  <strong><a href="https://docs.rdlabo.dev/projects/capacitor-facebook-login"> 阅读完整文档</a></strong>
</p>
<!-- /rdlabo-docs-omit -->

<p align="center">
  <img src="https://img.shields.io/maintenance/yes/2026?style=flat-square" />
  <a href="https://www.npmjs.com/package/@capacitor-community/facebook-login"><img src="https://img.shields.io/npm/l/@capacitor-community/facebook-login?style=flat-square" /></a>
<br>
  <a href="https://www.npmjs.com/package/@capacitor-community/facebook-login"><img src="https://img.shields.io/npm/dw/@capacitor-community/facebook-login?style=flat-square" /></a>
  <a href="https://www.npmjs.com/package/@capacitor-community/facebook-login"><img src="https://img.shields.io/npm/v/@capacitor-community/facebook-login?style=flat-square" /></a>
</p>

## 维护者

| 维护者          | GitHub                              | 社交平台                                | 网站                               |
| ------------------- | ----------------------------------- | ------------------------------------- | ------------------------------------- |
| Masahiko Sakakibara | [rdlabo](https://github.com/rdlabo) | [@rdlabo](https://twitter.com/rdlabo) | [rdlabo.dev](https://rdlabo.dev/) |

维护状态：持续维护中

## 贡献者 ✨

<a href="https://github.com/capacitor-community/facebook-login/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=capacitor-community/facebook-login" />
</a>

使用 [contributors-img](https://contrib.rocks) 生成。

## 演示

[演示代码。](./demo/angular)

## 概览

这款 Capacitor 社区插件适用于 Facebook 登录功能以及 Facebook 应用的事件通知功能，支持在 Android、iOS 和 Web 平台上使用。该插件能够封装了 Android 和 iOS 平台上的原生 Meta SDK，以及 Web 平台上的 Facebook JavaScript SDK。

## 安装

该插件适用于 Capacitor 9 版本（9.0.0 及以上版本）、iOS 16 及以上版本，以及 Android API 26 及以上版本。该插件为 CocoaPods 和 Swift Package Manager 提供了官方的 Facebook SDK 依赖项。

```bash
npm install @capacitor-community/facebook-login
npx cap sync
```

请安装与您的 Capacitor 软件主版本相匹配的插件主版本。

| Capacitor | 插件 |
| --------- | ------ |
| 8         | 8.x    |
| 7         | 7.x    |
| 6         | 6.x    |

在调用该插件之前，请先在[配置界面](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration)中完成所有必要的本地和网页配置工作。

## 首次使用电子邮件登录

在完成[安装](/docs/readme#installation)和[配置](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration)之后，可以通过用户操作（如点击按钮）来调用登录功能。首次检查时，只需请求`email`信息即可。

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

async function onLoginClick() {
  const result = await FacebookLogin.login({ permissions: ['email'] });

  if (result.accessToken) {
    console.log('Facebook login succeeded.');
  } else {
    console.log('Facebook login canceled or returned no token.');
  }
}
```

预期结果：成功登录后会返回一个`accessToken`对象（无需打印原始的令牌字符串）。在 Android 和 iOS 平台上，取消登录时不会返回令牌。而在 Web 平台上，登录失败则会返回错误信息。

iOS Limited 登录系统返回的是 OIDC 认证令牌（JWT），而非 Graph API 访问令牌。通过 Graph 进行认证则需要不同的令牌条件——详情请参阅[认证部分](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication)。

## 文档

首先请参考[配置指南](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration)，然后按照所实现功能的说明进行操作。方法签名以及生成的类型信息都保存在下面的[API 文档](/docs/api)中。

- [配置](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/configuration)——Meta 应用设置以及 Android、iOS 和 Web SDK 的配置。
- [身份验证](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication)——登录、退出登录、当前令牌、个人资料字段、重新授权和各平台差异。
- [App Events](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/app-events)——自定义事件、参数、自动事件记录和广告主设置。

<!-- rdlabo-docs-omit -->

## 预发布渠道

处于打开状态且非草稿的拉取请求，在其 `Validation` 和 `Package Candidate` 工作流通过后，可以发布到 npm 的 `beta` 标签。仓库所有者或维护者必须添加评论，评论全文如下：

```text
/beta
```

该请求仅授权在添加评论时存在的拉取请求头部 SHA 值。在发布之前，工作流程会立即重新验证所有者或维护者的权限以及头部 SHA 值。任何新的提交都需要 CI 通过，并且需要所有者或维护者发布 `/beta` 评论。支持分叉拉取请求。如果拉取请求改变了锁定发布的流程，那么在这些流程更改在 `main` 上生效之前，该拉取请求无法被发布为测试版。

Beta 版本采用 `<base>-beta.pr<PR number>.sha<12-character SHA>` 格式。候选包在没有 npm 发布凭据的只读工作流中构建。具备发布权限的工作流只会发布已验证的不可变构件，并禁用生命周期脚本。即使通知发送失败，已成功发布到 npm 的包仍然有效。

拉取请求合并到 `main` 后，只有针对该合并提交的必需 CI 和 `Package Candidate` 检查全部成功，才会自动发布到 `beta`。直接推送到 `main` 不会发布候选包。

只有执行 `npm run release` 才能创建发布标签。稳定的 `vX.Y.Z` 标签会发布到 npm `latest`；修订版/预发布标签则发布到 `next`。无论是 `beta` 还是 `next` 标签，都不会改变 npm `latest` 的发行标签。

<!-- /rdlabo-docs-omit -->

## API

<docgen-index>

* [`initialize(...)`](/docs/readme#initialize)
* [`login(...)`](/docs/readme#login)
* [`logout()`](/docs/readme#logout)
* [`reauthorize()`](/docs/readme#reauthorize)
* [`getCurrentAccessToken()`](/docs/readme#getcurrentaccesstoken)
* [`getProfile(...)`](/docs/readme#getprofile)
* [`logEvent(...)`](/docs/readme#logevent)
* [`setAutoLogAppEventsEnabled(...)`](/docs/readme#setautologappeventsenabled)
* [`setAdvertiserTrackingEnabled(...)`](/docs/readme#setadvertisertrackingenabled)
* [`setAdvertiserIDCollectionEnabled(...)`](/docs/readme#setadvertiseridcollectionenabled)
* [接口](/docs/readme#interfaces)
* [类型别名](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### initialize(...)

```typescript
initialize(options: Partial<FacebookConfiguration>) => Promise<void>
```

该函数用于初始化 Web 端的 Facebook JavaScript SDK。在 Android 和 iOS 平台上，由于 SDK 已经通过原生方式进行了配置，因此此函数的执行效果并不明显。

| 参数         | 类型                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#partial">Partial</a>&lt;<a href="#facebookconfiguration">FacebookConfiguration</a>&gt;</code> |

--------------------


### login(...)

```typescript
login(options: { permissions: string[]; tracking?: 'limited' | 'enabled'; nonce?: string; }) => Promise<FacebookLoginResponse>
```

启动 Facebook 登录流程，同时请求所需的权限。如果原生登录被取消，则无需使用令牌即可完成登录过程。

| 参数         | 类型                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------ |
| **`options`** | <code>{ permissions: string[]; tracking?: 'limited' \| 'enabled'; nonce?: string; }</code> |

**返回值：** <code>Promise&lt;<a href="#facebookloginresponse">FacebookLoginResponse</a>&gt;</code>

--------------------


### logout()

```typescript
logout() => Promise<void>
```

退出当前 Facebook 会话。

--------------------


### reauthorize()

```typescript
reauthorize() => Promise<FacebookLoginResponse>
```

请求为当前 Facebook 会话续期数据访问权限。

**返回值：** <code>Promise&lt;<a href="#facebookloginresponse">FacebookLoginResponse</a>&gt;</code>

--------------------


### getCurrentAccessToken()

```typescript
getCurrentAccessToken() => Promise<FacebookCurrentAccessTokenResponse>
```

返回当前的令牌。在 iOS 平台上，有限登录模式会返回一个 OIDC 认证令牌。而在原生平台上，如果已注销账户，则无需令牌即可完成登录流程；如果未连接 Facebook 会话，则 Web 平台会拒绝授权。

**返回值：** <code>Promise&lt;<a href="#facebookcurrentaccesstokenresponse">FacebookCurrentAccessTokenResponse</a>&gt;</code>

--------------------


### getProfile(...)

```typescript
getProfile<T extends Record<string, unknown>>(options: { fields: readonly string[]; }) => Promise<T>
```

向 Facebook Graph API 的 `/me` 端点请求选定字段。

| 参数         | 类型                                        |
| ------------- | ------------------------------------------- |
| **`options`** | <code>{ fields: readonly string[]; }</code> |

**返回值：** <code>Promise&lt;T&gt;</code>

--------------------


### logEvent(...)

```typescript
logEvent(options: { eventName: string; parameters?: Record<string, string | number>; }) => Promise<void>
```

记录 Facebook App Event，可传入字符串或数值参数。

| 参数         | 类型                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| **`options`** | <code>{ eventName: string; parameters?: <a href="#record">Record</a>&lt;string, string \| number&gt;; }</code> |

--------------------


### setAutoLogAppEventsEnabled(...)

```typescript
setAutoLogAppEventsEnabled(options: { enabled: boolean; }) => Promise<void>
```

在原生平台上启用或停用 App Events 自动记录。

| 参数         | 类型                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### setAdvertiserTrackingEnabled(...)

```typescript
setAdvertiserTrackingEnabled(options: { enabled: boolean; }) => Promise<void>
```

在 iOS 上启用或停用广告跟踪。

| 参数         | 类型                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### setAdvertiserIDCollectionEnabled(...)

```typescript
setAdvertiserIDCollectionEnabled(options: { enabled: boolean; }) => Promise<void>
```

在原生平台上启用或停用广告标识符收集。

| 参数         | 类型                               |
| ------------- | ---------------------------------- |
| **`options`** | <code>{ enabled: boolean; }</code> |

--------------------


### 接口


#### FacebookConfiguration

| 属性                   | 类型                 | 说明                                                          |
| ---------------------- | -------------------- | -------------------------------------------------------------------- |
| **`appId`**            | <code>string</code>  | Meta 应用 ID。                                                 |
| **`autoLogAppEvents`** | <code>boolean</code> | Web SDK 是否自动记录 App Events。                   |
| **`xfbml`**            | <code>boolean</code> | Web SDK 是否解析 XFBML 社交插件。                     |
| **`version`**          | <code>string</code>  | Web SDK 使用的 Facebook Graph API 版本，默认为 `v27.0`。 |
| **`locale`**           | <code>string</code>  | 加载 Web SDK 使用的区域设置，默认为 `en_US`。                |


#### FacebookLoginResponse

| 属性                             | 类型                                                        | 说明                                          |
| -------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| **`accessToken`**                | <code><a href="#accesstoken">AccessToken</a> \| null</code> | 平台返回的令牌响应（如有）。 |
| **`recentlyGrantedPermissions`** | <code>string[]</code>                                       | 本次登录期间已授予的权限。               |
| **`recentlyDeniedPermissions`**  | <code>string[]</code>                                       | 本次登录期间被拒绝的权限。                |


#### AccessToken

| 属性                      | 类型                  | 说明                                                                                                                              |
| ------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **`applicationId`**       | <code>string</code>   | 签发该令牌的 Meta 应用 ID。                                                                                               |
| **`declinedPermissions`** | <code>string[]</code> | 用户拒绝的权限。                                                                                                        |
| **`expires`**             | <code>string</code>   | 令牌到期日期，采用 ISO 8601 格式。                                                                                                          |
| **`isExpired`**           | <code>boolean</code>  | 令牌是否已过期。                                                                                                            |
| **`lastRefresh`**         | <code>string</code>   | 令牌上次刷新日期，采用 ISO 8601 格式。                                                                                         |
| **`permissions`**         | <code>string[]</code> | 授予该令牌的权限。                                                                                                        |
| **`token`**               | <code>string</code>   | 该平台返回的令牌字符串。在 iOS 有限登录模式下，此令牌属于 OIDC 认证令牌（JWT 格式），而非 Graph API 访问令牌。 |
| **`userId`**              | <code>string</code>   | 与令牌关联的 Facebook 用户 ID。                                                                                              |


#### FacebookCurrentAccessTokenResponse

| 属性              | 类型                                                        | 说明                                                  |
| ----------------- | ----------------------------------------------------------- | ------------------------------------------------------------ |
| **`accessToken`** | <code><a href="#accesstoken">AccessToken</a> \| null</code> | 当前的令牌响应（如平台返回）。 |


### 类型别名


#### Partial

将 T 中的所有属性设为可选属性

<code>{
 [P in keyof T]?: T[P];
 }</code>


#### Record

构造一个类型，其属性键属于 K，各属性的值类型均为 T

<code>{
 [P in K]: T;
 }</code>

</docgen-api>
