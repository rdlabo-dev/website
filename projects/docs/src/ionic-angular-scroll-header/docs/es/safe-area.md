---
title: "Área segura"
sourceRevision: "087da82956e73bbc2ab6b291bca176d1cf2ba6b3485a0b183b6f01bf9729ac46"
---
Encabezados de áreas seguras ocultas y encabezados nativos que siempre son visibles.

Empieza con la cabecera que responde al desplazamiento de [IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content). A continuación, elige la estructura de cabecera que corresponda a tu diseño.

## ¿Por qué necesito una cabecera oculta para el área segura?

Por supuesto, también es posible establecer una zona segura en función del contenido de iones, de la siguiente manera.

```css
ion-content {
  padding-top: var(--ion-safe-area-top, 0);
}
```

Pero preferí establecer explícitamente los elementos ion-header e ion-toolbar para garantizar la seguridad del área en cuestión.

## ¿Cómo puedo añadir una cabecera fija además de la que se oculta al desplazar el contenido?

Sí. Añade la clase `native-header` a la cabecera fija para que ambas cabeceras funcionen juntas.

```diff
- <ion-header class="hidden"><ion-toolbar></ion-toolbar></ion-header>
+ <ion-header class="native-header">
+   <ion-toolbar><ion-title>Native Header</ion-title></ion-toolbar>
+ </ion-header>
```
