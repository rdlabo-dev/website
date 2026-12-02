---
title: "API"
code: []
scrollActiveLine: []
sourceRevision: "cdac788bc15fcf6a79203daec41551f3562b6ac08661001fa5dbbd114b9e8ab8"
---
Métodos públicos, tipos de resultados, tipos de errores y eventos que `@capacitor/docgen` resuelve a partir de `@capacitor-community/stripe-identity` v9.0.0-0.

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
