---
title: "Decisiones de diseño de las utilidades"
sourceRevision: "a9463d3640cf72326849d5a28e159987a62069688361d5deed5929e6d0c2c6f0"
---
# Decisiones de diseño

Estos ayudantes extraen el trabajo relacionado con la generación de etiquetas de las aplicaciones de impresión de etiquetas. Utilizan el complemento incluido en este paquete, y al mismo tiempo mantienen el contrato nativo existente.

## Separación de responsabilidades

| Tarea observada en la aplicación | Comportamiento compartido | Responsabilidad de la aplicación |
| --- | --- | --- |
| Distintas pantallas repiten las comprobaciones de plataforma, modelo y conexión | Consultar la plataforma de Capacitor, filtrar los puertos compatibles y resolver la conexión guardada o predeterminada | Presentar las opciones de conexión |
| Llega una segunda búsqueda mientras la primera sigue en curso | Serializar las llamadas a las utilidades hasta que terminen las operaciones nativas y se eliminen sus listeners. Permitir la recuperación tras un fallo | Elegir cuándo iniciar la búsqueda y mostrar el indicador de carga |
| Es posible que una impresora de red guardada se haya desconectado | Comprobar el último canal coincidente y repetir la búsqueda si ya no está disponible | Proporcionar los callbacks de almacenamiento y decidir si conviene usar una alternativa |
| Se introduce una impresora a mano sin buscarla | Comprobar un puerto y una dirección explícitos sin metadatos de detección ni destino alternativo | Proporcionar el modelo real, elegir el puerto y gestionar los resultados no disponibles |
| Se repiten los eventos de detección o los nombres de productos tienen alias | Recopilar los resultados y buscar los modelos correspondientes en el enum existente | Elegir una impresora o cancelar la selección |
| Las pantallas registran listeners y más adelante se cierran | Una sesión posee los resultados obtenidos, los listos para impresión y un estado de terminal cerrada. Se omite el trabajo nativo en cola y se descartan los resultados obtenidos después de un tiempo determinado. | Crea una sesión por pantalla, ciérrala al salir y comprueba `closed` antes de mostrar la interfaz tras generar la imagen de forma asíncrona. |

## Candidatos reutilizables y destinos explícitos

La distinción entre la preparación y el control explícito es intencionada. Un impresor previo es una conveniencia que, en caso de fallo, puede ser reemplazado por otro impresor. Una dirección elegida explícitamente representa un destino seguro; por lo tanto, un control fallido no debe permitir que se elija silenciosamente otro impresor.

## Serializa las operaciones hasta que termine la ejecución nativa

El código de aplicación utiliza tanto escaneos preliminares cortos como escaneos más largos, solicitados por el usuario. Por lo tanto, la duración de los escaneos sigue siendo una opción explícita en la búsqueda nativa. No se utilizan temporizadores JavaScript para determinar si la implementación del SDK ha finalizado. Se pueden buscar múltiples puertos, esperando a que se realice una llamada de ayuda tras otra. No se añade ningún cronograma automático de escaneos ni ninguna información relacionada con el transporte de datos.

## Política de la aplicación

Los diálogos de selección, la implementación de almacenamiento, las listas de dispositivos ocultos, los análisis, la generación de imágenes, los tipos de letra, los diseños de etiquetas y los mensajes dirigidos al usuario son aspectos que forman parte de las aplicaciones. Los cambios en el SDK nativo y los intentos automáticos de impresión no forman parte de estos componentes. Los errores existentes y los resultados de disponibilidad se conservan, en lugar de ser reclasificados.

## Separa el cierre de la pantalla de la finalización de la operación nativa

`BrotherPrinterSession` conserva el estado de una pantalla de impresión. Comparte la cola de conexiones nativas con las utilidades sin estado, por lo que abrir una pantalla nueva no inicia otra detección mientras siga pendiente la de la pantalla anterior. Cerrar la sesión no aborta las operaciones nativas en curso. Una búsqueda activa termina y elimina su listener. Una impresión ya iniciada continúa. `dispose()` espera a que se eliminen los listeners de impresión, pero no a que termine la búsqueda o la impresión. Si necesitas esperar a la impresión, espera por separado la promesa de `printImage()`. La aplicación no necesita mantener una cola de búsqueda, una lista de listeners ni un contador de generación para cancelaciones.

## Almacenamiento proporcionado por la aplicación

El almacenamiento de sesiones opcional posee claves de conexión y capacidad de serialización en formato JSON, a través de los métodos `get`, `set` y `remove`. Las aplicaciones son las que proporcionan el almacenamiento; no es necesario que las aplicaciones dispongan de código separado para la preparación de la impresión y para recordar el destino seleccionado.

Consulta los ejemplos de uso y de código en [Utilidades de JavaScript para impresoras](/docs/connection-management).

## Qué verifican las pruebas

Las pruebas simulan estos flujos de conexión a través del paquete construido, utilizando el runner de pruebas estándar de Node. Estas pruebas no determinan la compatibilidad física entre las impresoras, ni la identidad del modelo de cada impresora, a partir de un control de disponibilidad.
