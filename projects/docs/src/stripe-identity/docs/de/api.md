---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "f79fc6521fdd50428b36ca3a77eec4ca81777be46ab7448ff8872a8048fd87b4"
---
Öffentliche Methoden, Ergebnistypen, Fehlertypen und Ereignisse, die `@capacitor/docgen` aus `@capacitor-community/stripe-identity` v9.0.4 auflöst.

`addListener` wird für die drei unterstützten Ereignisnamen `Loaded`, `FailedToLoad` und `VerificationResult` generiert. `Completed`, `Canceled` und `Failed` sind Werte von `IdentityVerificationResult.result` (`IdentityVerificationSheetResultInterface`). Sie werden nicht als separate `addListener`-Überladungen unterstützt.

## Methoden

!::initialize::

!::create::

!::present::

!::addListener::

## Interfaces

!::InitializeIdentityVerificationSheetOption::

!::CreateIdentityVerificationSheetOption::

!::IdentityVerificationResult::

!::StripeIdentityError::

!::PluginListenerHandle::

## Typaliase

!::IdentityVerificationSheetResultInterface::

## Enums

!::IdentityVerificationSheetEventsEnum::
