---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "54d01af574b8178105b0fe8b17f3567080d764772b34c83e69bd4bc5f3447852"
---
Métodos públicos, tipos de resultados, tipos de errores y eventos que `@capacitor/docgen` resuelve a partir de `@capacitor-community/stripe-identity` v9.0.0.

La función `addListener` se genera para los tres nombres de eventos que son compatibles: `Loaded`, `FailedToLoad` y `VerificationResult`. Los valores `Completed`, `Canceled` y `Failed` corresponden a los valores de `IdentityVerificationResult.result` (es decir, `IdentityVerificationSheetResultInterface`). Estos valores no tienen versiones de la función `addListener` que las soporten por separado.

## Métodos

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

## Alias de tipos

!::IdentityVerificationSheetResultInterface::

## Enumeraciones

!::IdentityVerificationSheetEventsEnum::
