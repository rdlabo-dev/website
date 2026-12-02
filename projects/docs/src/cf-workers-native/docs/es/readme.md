---
title: "Primeros pasos"
sourceRevision: "ae63d20966a0317f4311f27fb1a17d946b93c2b341d0d31831fa8fb881ae0df8"
---
# cf-workers-native

**Lleva a iOS y Android la aplicación que desarrollaste con Workers o Void.**

Llega tanto a quienes prefieren el navegador como a quienes buscan aplicaciones en las tiendas. Ofrece una aplicación móvil junto con la versión web para que cada usuario pueda elegir su plataforma.

## Tu aplicación web también puede tener una versión móvil

Si tu aplicación web se ejecuta en Cloudflare Workers, puedes crear una aplicación para iOS y Android que reutilice sus páginas y su backend. Por ejemplo, una aplicación de Void con formularios que usan D1 puede mantener sus cargadores, acciones y base de datos en Workers, mientras la aplicación móvil muestra las páginas y empaqueta el JavaScript y el CSS públicos.

cf-workers-native conecta tu aplicación de Workers con una aplicación móvil creada con Capacitor. Capacitor proporciona los proyectos de iOS y Android y el acceso a los plugins nativos. Añade una compilación móvil independiente y prueba los flujos de la aplicación. Podrás seguir desarrollando y desplegando la versión web en Cloudflare.

**Empieza aquí: [añade una versión móvil a tu aplicación](/docs/integration).** Puedes partir de cero en el lado nativo. La guía explica desde cómo elegir el punto de entrada del Worker hasta cómo ejecutar tus páginas en un simulador o emulador.

## Busca un ejemplo similar a tu aplicación

| Qué tienes                           | Qué puedes probar                                      | Qué muestra el ejemplo                                                                |
| --------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Páginas HTML servidas por un Worker           | [Páginas con Hono o Express](/docs/demo/rendering/README) | Navegación entre páginas, formularios y redirecciones dentro de una aplicación móvil.                                    |
| Una aplicación de Void React Pages que usa D1         | [Ejemplo de Void con D1](/docs/demo/void/README)          | Páginas renderizadas en el servidor, interacciones con React y un formulario que escribe en D1.                       |
| Una aplicación de Next.js desplegada con OpenNext | [Ejemplo de OpenNext](/docs/demo/opennext/README)       | Conexión de las páginas y los recursos generados con una compilación móvil. Consulta las versiones y funciones compatibles. |

Estos ejemplos y casos de prueba ilustran la integración. Cada guía indica qué se ha verificado. Elige el flujo que más se parezca al tuyo y pruébalo con tu aplicación. Los ejemplos no representan despliegues de clientes.

## Qué se conserva y qué debes añadir

- **Conserva tus páginas y tu backend.** Reutiliza el HTML, los enlaces, los formularios y las interacciones del cliente que sean compatibles. D1, los secretos del servidor y la lógica que depende de la nube permanecen en Workers.
- **Añade una compilación móvil.** Conecta tu Worker y sus recursos públicos a una aplicación de Capacitor con su propio nombre e identificador de aplicación.
- **Comprueba la experiencia en el dispositivo.** Verifica el inicio de sesión, la navegación, los cambios de datos, la reapertura de la aplicación y la recuperación de la conexión.
- **Prepara la distribución.** Configura la firma y los datos de la ficha de la tienda en el flujo de publicación de la aplicación nativa. El envío a la tienda y la revisión se realizan por separado.

Empieza ejecutando las solicitudes en el Worker que ya tienes desplegado. Las páginas que dependen de la nube necesitan conexión aunque se empaqueten los recursos del cliente. Para la ejecución local opcional, consulta la [guía de ejecución](/docs/cloudflare-bindings#choosing-execution) y los [límites de compatibilidad](/docs/compatibility).

## Elige tu framework

| Aplicación de Workers    | Qué puedes reutilizar                                                                   | Guía                                                |
| ---------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| **Hono**               | Controladores de Fetch y páginas HTML, incluidos enlaces y formularios                             | [Configuración de Hono](/docs/build-setup#hono)               |
| **Workers Express**    | Controladores de API y respuestas HTML que utilizan el punto de entrada de Workers                              | [Configuración de Express](/docs/build-setup#workers-express) |
| **Void React Pages**   | Páginas renderizadas en el Worker, hidratación y formularios respaldados por D1                                 | [Configuración de Void](/docs/void)                           |
| **Next.js / OpenNext** | Páginas servidas por el Worker desplegado, con selección de rutas locales en las compilaciones compatibles | [Configuración de OpenNext](/docs/opennext)                   |

Cada guía detalla las versiones probadas y sus limitaciones. Si ya tienes un frontend independiente que llama a las API del Worker, consérvalo y utiliza la [integración limitada a Fetch](/docs/runtime#fetch-only-integration).

## Pruébalo con tu aplicación

Necesitas el código fuente de la aplicación, la compilación del Worker y la URL de un Worker de prueba para los flujos que dependen de la nube. Para iOS se necesitan macOS y Xcode. Para Android, las herramientas de desarrollo de Android. La [guía de configuración](/docs/integration#before-you-start) enlaza los requisitos de cada plataforma.

Instala el paquete en tu proyecto web y sigue las [instrucciones de configuración móvil](/docs/integration#workflow):

```sh
npm install --save-exact cf-workers-native@0.1.7
```

Tras instalar el paquete, sigue la guía para añadir Capacitor, configurar la compilación móvil y ejecutarla en iOS o Android. Comprueba primero en un simulador o emulador que puedas abrir una página existente, navegar a otra mediante un enlace y completar un formulario o una operación con datos.

**Todas las versiones 0.x son preliminares**, incluidas las distribuidas con la etiqueta `latest` de npm. Las API pueden cambiar. Antes de distribuir la aplicación, comprueba que los flujos reales funcionen. Si vienes de `workers-capacitor`, sigue los [pasos de migración](/docs/integration#migrating-from-the-old-npm-package).

## Desarrolla con tu asistente de IA

Abre el repositorio de la aplicación y dale estas instrucciones a tu asistente:

```text
Read https://github.com/rdlabo-dev/cf-workers-native/blob/v0.1.8/docs/integration.md.
Add an iOS and Android version of this Workers web app using cf-workers-native@0.1.7
and Capacitor. Preserve the existing pages, backend and Cloudflare deployment configuration.
Use an existing test Worker for cloud-backed requests; ask before any cloud deployment.
Start by verifying one page, navigation and a form or data action on a simulator/emulator.
Then verify the app's authentication and main user flow, and report remaining limits.
```

Si los tienes a mano, proporciona el nombre y el identificador de tu aplicación y la URL de tu Worker de prueba.

## ¿Ya tienes una aplicación nativa?

Integra una pantalla de Workers en tu [aplicación UIKit o SwiftUI](/docs/native-embedding#ios) o en tu [aplicación Android](/docs/native-embedding#android). Ambas integraciones usan los SDK nativos y comparten la compilación web. La [configuración de dependencias](/docs/native-embedding#dependency-setup) detalla las versiones compatibles de npm, SwiftPM y Maven y los requisitos de WebView en Android.

## Prepara la aplicación para tus usuarios

Prueba un flujo real desde el arranque hasta el cierre de sesión: abre una página, navega, envía un formulario, vuelve a abrir la aplicación y comprueba qué ocurre si no hay conexión. Conserva los secretos en el Worker y aplica allí la autenticación y la autorización. La [lista de comprobaciones de integración](/docs/integration#6-verify-the-existing-application-in-capacitor) y las [pruebas de la integración nativa](/docs/native-embedding#verification) explican qué verificar.

Si ya tienes una aplicación nativa, utiliza su proceso de publicación. Si usas Capacitor, continúa con las [áreas seguras y los plugins nativos](/docs/native-rendering-api). El envío a la tienda y la revisión forman parte del proceso de publicación de tu aplicación.

## Explora el proyecto y contribuye

[Documentación](/docs/README) · [Ejemplos](/docs/demo/README) · [Compatibilidad](/docs/compatibility) · [Desarrollo](/docs/development) · [Cómo contribuir](/docs/CONTRIBUTING)

## Licencia

[MIT](LICENSE).
