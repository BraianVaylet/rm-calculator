# Plan 007 — App instalable (FE-8)

> Implementa APA-A7..A11 de [`spec.md`](spec.md) y §5–6 de [`tech.md`](tech.md), más OFF-A8 y §4 de [`006/tech.md`](../006-offline/tech.md). El tema y el acento (APA-A1..A6) ya están desde UI-1/UI-3. Tareas en [`tasks.md`](tasks.md).

**Objetivo:** instalar la app en el celular y que abra sin señal; las versiones nuevas llegan solas.

## Stack y dependencia nueva

El de [`000/plan.md`](../000-fundaciones/plan.md) más **`vite-plugin-pwa` 2.0.0** (dev, versión exacta).

**Justificación (Art. III):** OFF-A8 exige un service worker que precachee el build con los nombres con hash que genera Vite en cada versión, y APA-A11 que la versión nueva se active sola. Escribirlo a mano es mantener un precache manifest y la limpieza de cachés viejas; el plugin genera ambos con Workbox desde la salida de Vite y no agrega código de runtime a la app (el registro va como script aparte). Publicada el 2026-10-03 (más de dos semanas), declara compatibilidad con Vite 8. Se descartó `@vite-pwa/assets-generator` para los PNG: suma `sharp`, binario nativo, para algo que cambia solo con `DEC-2`.

**Enmienda v2 (`FE-17`): `workbox-window` 7.4.1** (runtime, versión exacta). Con APA-A11 enmendado, la app registra el service worker con `useRegisterSW` de `virtual:pwa-register/react`, y ese módulo virtual importa `workbox-window`. Ya venía en el lockfile como dependencia de `vite-plugin-pwa`, pero pnpm no la deja resolver desde la raíz si no se declara. Es la misma versión, publicada el 2026-05-04. La alternativa, escuchar `waiting` y mandar `SKIP_WAITING` a mano, reescribe lo que el plugin ya prueba.

## Decisiones

1. **Manifest y `<title>` desde `BRAND.name`.** `DEC-2` (nombre definitivo) sigue abierta; `vite.config.ts` importa `src/domain/brand.ts` y un plugin de 10 líneas reemplaza `%BRAND_NAME%` en `index.html`. Renombrar sigue siendo un solo cambio.
2. **`theme_color` y `background_color` `#ffffff`, no `#F7F8F3`.** APA-A10 conserva la paleta anterior; `design-system/` es canónico (`DEC-3`) y su `base` claro es `#ffffff`. Se corrige APA-A10 y tech §5. En oscuro, el `<meta name="theme-color">` lo sigue cambiando `theme-init.js` en tiempo de ejecución; el splash de instalación queda claro (el manifest no admite variantes por tema).
3. **Service worker** (006 tech §4): ~~`registerType: 'autoUpdate'` (`skipWaiting` + `clientsClaim`, sin preguntar), `injectRegister: 'script-defer'` (sin import en la app)~~ _enmienda v2 (`FE-17`, APA-A11): `registerType: 'prompt'` sin `skipWaiting` ni `clientsClaim`; `injectRegister: false` porque registra la app con `useRegisterSW` (`src/app/updateRegistration.tsx`) y la versión nueva espera a «Actualizar»_, `cleanupOutdatedCaches`, precache de `js, css, html, svg, png, webp, woff2`, `navigateFallback: index.html` con `navigateFallbackDenylist: [/^\/__\//]` (los callbacks `/__/auth/*` de Firebase llegan al servidor). Sin recarga forzada al activar: ~~la versión nueva se ve en la próxima apertura~~ _(v2) la página recarga solo cuando el usuario toca «Actualizar»_, y nadie pierde lo que estaba tipeando entre series. No hay chunks diferidos (`lazy`), así que la página vieja no pide archivos que la versión nueva borró. Sin service worker en `dev`.
4. **Sin caché de runtime para fuentes.** Tech §4 pedía cache-first para la fuente del logo, pensado para fuentes de un CDN; acá Archivo e IBM Plex Mono son del propio origen y van en el precache.
5. **Íconos:** `icon.svg` (`any`), PNG 192 y 512 (`any`) y 512 `maskable` (el dibujo al 80 % sobre fondo lleno del tile, dentro de la zona segura). Los PNG se rasterizan una vez desde `design-system/assets/Brand/icon.svg` y se versionan en `public/icons/`; se regeneran en `DEC-2`. Favicon `favicon.svg`.
6. **`index.html`:** favicon, `apple-touch-icon` 192, `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` (`black-translucent` hasta el 2026-12-17; desde MEJ-A4, `default`/`black` según el tema, lo escribe `theme-init.js`), `apple-mobile-web-app-title`. Con barra translúcida el header suma `padding-top: env(safe-area-inset-top)`.
7. **`src/lib/pwaInstall.ts`:** `createInstallPromptStore(target)` escucha `beforeinstallprompt` (con `preventDefault`) y `appinstalled`, con `get`, `clear`, `subscribe`; la instancia de la app se crea **al importar el módulo**, que `main.tsx` importa antes de montar. Ahí se mueven `isStandaloneDisplay` (hoy en `data/firebase/repositories.ts`, que la UI no puede importar) e `isIos(ua, maxTouchPoints)`: iPhone/iPad/iPod, y también iPadOS 13+, que se presenta como Mac con pantalla táctil.
8. **`InstallButton`:** `IconButton` «Instalar app» con el ícono `download`, primero en el header. Visible ⇔ `!standalone && (prompt || iOS)`. Con prompt: `prompt()`, esperar `userChoice` y limpiar (instalado o descartado, se oculta). En iOS: `Modal` «Instalar en tu iPhone» con la lista ordenada y la nota literales.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `vite.config.ts`, `package.json` | Plugin PWA, manifest, `%BRAND_NAME%` |
| `index.html`, `public/icons/*` | Metas de instalación, favicon e íconos |
| `src/lib/pwaInstall.ts` | Store del prompt, `isStandaloneDisplay`, `isIos` |
| `src/ui/InstallButton.tsx` | Botón y modal de iOS |
| `src/app/AppLayout.tsx`, `src/main.tsx`, `src/data/firebase/repositories.ts` | Conexión del botón, captura temprana, import movido |
| `src/styles/app.css` | Safe area del header y lista del modal |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Offline-first | El cascarón abre sin red tras la primera visita (OFF-A8) |
| Dependencias mínimas | Dos (`vite-plugin-pwa` y, desde `FE-17`, `workbox-window`), justificadas arriba, versión exacta y con más de dos semanas |
| Mobile-first | Botón de 44 px; probado a 320 y 360 px |
| Tokens / CSS propio | Solo `var(--token)`; los hex del manifest no son CSS |
| Dark mode | Modal verificado en claro y oscuro |
| Seguridad | `/__/auth/*` fuera del fallback; el SW no cachea datos del usuario |

## Criterio → test

| Criterio | Test |
| --- | --- |
| Store | `pwaInstall.test`: `beforeinstallprompt` → `preventDefault` y `get()` lo devuelve; avisa a suscriptores; `appinstalled` y `clear` lo vacían |
| Detección | `pwaInstall.test`: `isIos` con UA de iPhone, iPad, iPadOS-como-Mac táctil (sí), Mac sin touch y Android (no); `isStandaloneDisplay` (los tests movidos) |
| APA-A7 | `InstallButton.test`: con prompt → botón; click llama a `prompt()`, espera `userChoice` y el botón desaparece (aceptado y descartado) |
| APA-A8 | `InstallButton.test`: iOS sin prompt → modal con título, tres pasos y nota literales |
| APA-A9 | `InstallButton.test`: standalone → sin botón aunque haya prompt o sea iOS; sin prompt ni iOS → sin botón |
| APA-A10, A11, OFF-A8 | Build: `dist/manifest.webmanifest` con los campos de tech §5; `sw.js` con precache y denylist. Navegador: Application → manifest e instalable; recarga sin red con el SW activo |
