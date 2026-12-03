---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "54d01af574b8178105b0fe8b17f3567080d764772b34c83e69bd4bc5f3447852"
---
Öffentliche Methoden, Ergebnistypen, Fehlertypen und Ereignisse, die `@capacitor/docgen` aus `@capacitor-community/stripe-identity` v9.0.0 auflöst.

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
