---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "ed8da15d27ce42df761bc4dbb54e788a852a861cb636d430f84fb313f752467c"
---
`@capacitor/docgen` 从 `@capacitor-community/stripe-identity` v9.0.2 版本中解析出的公共方法、结果类型、错误类型以及事件信息。

`addListener`方法是为三种支持的事件名称而生成的：`Loaded`、`FailedToLoad`和`VerificationResult`。而`Completed`、`Canceled`和`Failed`则属于`IdentityVerificationResult.result`（`IdentityVerificationSheetResultInterface`）的几种取值。这些取值并不具备独立的`addListener`重载方式。

## 方法

!::initialize::

!::create::

!::present::

!::addListener::

## 接口

!::InitializeIdentityVerificationSheetOption::

!::CreateIdentityVerificationSheetOption::

!::IdentityVerificationResult::

!::StripeIdentityError::

!::PluginListenerHandle::

## 类型别名

!::IdentityVerificationSheetResultInterface::

## 枚举

!::IdentityVerificationSheetEventsEnum::
