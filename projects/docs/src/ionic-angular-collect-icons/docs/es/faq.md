---
title: "FAQ"
sourceRevision: "80e12f546e0f4958b322488056b54fde485e3405ab7a51e8d2c30cb9035d7906"
---
- ¿Puedo llamar a addIcons desde main.ts?

Sí. Consulta los detalles en este hilo: https://github.com/ionic-team/ionic-framework/issues/28445#issuecomment-1789028722

> Puedes registrarlos en main.ts o app.component.ts. De esa manera, podrás utilizarlos en cualquier lugar de tu aplicación. Sin embargo, el tamaño inicial del paquete podría aumentar, ya que los iconos deben cargarse primero.

- ¿Se admiten pruebas unitarias?

Cuando el ejecutor de pruebas no ejecuta `main.ts`, llama a `addIcons` desde el archivo de configuración de pruebas o desde pruebas individuales. En proyectos de estilo Karma que todavía utilizan `src/test.ts`, regístrelo allí; en Vitest u otros ejecutadores, utilice el archivo de configuración de ese ejecutor.

- ¿Se puede vincular el nombre del icono dinámicamente?

No. No está previsto admitir esta modalidad. Por ejemplo, en el siguiente código es difícil determinar qué icono se necesita hasta que aparece en pantalla.

```ts
@Component({
  selector: "app-example",
  template: ` <ion-icon [name]="iconName"></ion-icon> `,
})
export class ExampleComponent {
  iconName = "add";

  ionViewWillEnter() {
    setTimeout(() => {
      this.iconName = "remove";
    }, 1000);
  }
}
```

Si está realizando este tipo de procesamiento complejo, por favor, importe los datos manualmente.

Opcionalmente, si tienes un número limitado de iconos a las que quieres vincular, puedes agregar un bloque en tu plantilla como una “pista”.

```html
<!-- Así, ionic-angular-collect-icons incluye los iconos
     sin que este elemento llegue a mostrarse. -->
@if(false) {
<ion-icon name="home"></ion-icon>
<ion-icon name="people"></ion-icon>
}
```

Esta solución tiene limitaciones, pero permite conservar la automatización.

- ¿Por qué no llamar a addIcons desde cada componente?

Esto sirve para minimizar las diferencias entre las bibliotecas. No me gustaba que cada componente cambiara en cada ejecución. Quería que la diferencia fuera lo más pequeña posible.
