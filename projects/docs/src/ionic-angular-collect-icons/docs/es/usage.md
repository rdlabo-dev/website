---
title: "Uso"
sourceRevision: "4a48b43d8799faf79fbf099c4d85c02600523860fe22d539306f71653c235513"
---
Ejecuta el recopilador antes de compilar para producción. Completa primero la [inicialización](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/initialize).

```bash
npx @rdlabo/ionic-angular-collect-icons
```

### Automatiza la recopilación antes de compilar

Añade el recopilador a un script de npm para que las compilaciones de producción actualicen `src/use-icons.ts`:

```diff
  "scripts": {
    "ng": "ng",
    "start": "ng serve",
    "build": "ng build",
+   "prebuild": "npx @rdlabo/ionic-angular-collect-icons",
```

> [!WARNING]
> Para utilizar este método en compilaciones de producción, es necesario ejecutar el script de npm.

### Comprobación en producción

1. Añada una icono estática a una plantilla, por ejemplo: `<ion-icon name="home"></ion-icon>`.
2. Ejecuta el recopilador y comprueba la exportación correspondiente en `src/use-icons.ts`.
3. Ejecute `npm run build`.

No se recopilan los enlaces `[name]` dinámicos. Registra los iconos manualmente o consulta las indicaciones sobre enlaces en [Preguntas frecuentes](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/faq).
