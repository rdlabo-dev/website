---
title: "API"
sourceRevision: "efaa4241033f05a6a85eb007b3aeb990fb03af114a77644beaab0b95a07a39d3"
---
Referencia para las directivas independientes que se exportan por medio de `@rdlabo/ionic-angular-scroll-header` v22.0.11.

## Directivas

#### `directive` ScrollHeaderDirective

Conecta un flujo de contenido de tipo `ion-content` a un elemento de encabezado que se proyecta en la pantalla.

| Seleccionador                              | Niño con contenido  | Descripción                                                 |
| ------------------------------------- | -------------- | ----------------------------------------------------------- |
| **`ion-content[rdlaboScrollHeader]`** | `scrollHeader` | Elemento de encabezado que se encuentra después de la posición de desplazamiento de IonContent. |

#### `directive` VirtualScrollHeaderDirective

Conecta un viewport de desplazamiento virtual de Angular CDK a un elemento de cabecera proyectado. Cuando la directiva se destruye, cancela su suscripción.

| Seleccionador                                     | Niño con contenido   | Descripción                                            |
| -------------------------------------------- | --------------- | ------------------------------------------------------ |
| **`ion-content[rdlaboVirtualScrollHeader]`** | `virtualScroll` | Se trata de observar el valor de `CdkVirtualScrollViewport`.                 |
| **`ion-content[rdlaboVirtualScrollHeader]`** | `scrollHeader`  | Elemento de encabezado que se encuentra después del offset de desplazamiento virtual. |

#### `directive` FixVirtualScrollElementDirective

Ajusta el elemento del viewport para la integración del paquete con el desplazamiento virtual de Angular CDK.

| Seleccionador                                                         | Descripción                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| **`cdk-virtual-scroll-viewport[rdlaboFixVirtualScrollElement]`** | Corrige el elemento de vista de pantalla con desplazamiento virtual durante la inicialización. |
