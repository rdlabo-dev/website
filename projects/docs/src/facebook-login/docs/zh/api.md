---
title: "API"
sourceRevision: "c85b743c3cb08458ae4bb74a8ec71e381931fde215c8d549953d641db079f6e8"
---
* [`initialize(...)`](#initialize)
* [`login(...)`](#login)
* [`logout()`](#logout)
* [`reauthorize()`](#reauthorize)
* [`getCurrentAccessToken()`](#getcurrentaccesstoken)
* [`getProfile(...)`](#getprofile)
* [`logEvent(...)`](#logevent)
* [`setAutoLogAppEventsEnabled(...)`](#setautologappeventsenabled)
* [`setAdvertiserTrackingEnabled(...)`](#setadvertisertrackingenabled)
* [`setAdvertiserIDCollectionEnabled(...)`](#setadvertiseridcollectionenabled)
* [接口](#interfaces)
* [类型别名](#type-aliases)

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

返回当前令牌。iOS 的 Limited Login 返回 OIDC 身份验证令牌。原生平台在用户退出登录后会正常完成调用，但不返回令牌。Web 上如果没有已连接的 Facebook 会话，调用会被拒绝。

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
| **`token`**               | <code>string</code>   | 该平台返回的令牌字符串。在 iOS 的 Limited Login 下，此令牌为 OIDC 身份验证令牌（JWT），并非 Graph API 访问令牌。 |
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
