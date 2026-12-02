---
title: "Primeros pasos"
sourceRevision: "3f6662f334a27de4d8bcde24e0c9c7f864782efe3edcaf0bec4d000e5c476ead"
---
# @rdlabo/ionic-angular-scroll-header

Instrucciones que ocultan y revelan los encabezados de tipo Ionic, mientras se desplaza por la página.

## Instalación

```bash
npm install @rdlabo/ionic-angular-scroll-header
```

Importe la directiva CSS de forma global (por ejemplo, en el archivo `styles.css`):

```css
@import '@rdlabo/ionic-angular-scroll-header/css/scroll-header.directive.css';
```

Al utilizar el modo de desplazamiento virtual de CDK, también es necesario establecer un área de visualización limitada.

```css
cdk-virtual-scroll-viewport {
  width: 100%;
  height: 100%;
  .cdk-virtual-scroll-content-wrapper {
    padding-top: inherit;
  }
}
```

## Primer ejemplo con IonContent

Crea una página con suficientes filas para que se pueda desplazar por ella, y con un encabezado que permita que la vista se mantenga en la ventana de visualización. Puedes ver el ejemplo completo en [IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content).

Desplácese hacia abajo; el encabezado del contenido se ocultará. Desplácese hacia arriba, y el encabezado volverá a aparecer. Los encabezados “de área segura” y los encabezados que siempre están visibles se explican en [Safe Area](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area). Los viewports de CDK utilizan [Virtual Scroll](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/virtual-scroll).

## Elige según la disposición de la cabecera

| Objetivo | Guía |
| --- | --- |
| Ocultar y mostrar encabezados en IonContent | [IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content) |
| Especificar los encabezados de las coordenadas utilizando el desplazamiento virtual de CDK. | [Virtual Scroll](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/virtual-scroll) |
| Mantenga siempre visible el encabezado nativo. | [Área segura](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area) |

<!-- rdlabo-docs-omit -->
**Documentación completa:** [https://docs.rdlabo.dev/projects/ionic-angular-scroll-header](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header)
<!-- /rdlabo-docs-omit -->
