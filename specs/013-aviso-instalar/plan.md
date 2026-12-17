# Plan 013 — Aviso para instalar la app

> Implementa [`spec.md`](spec.md). Tarea `FE-25` en `docs/ACTION_PLAN.md`, bloque I. Enmienda APA-A12 (007 spec y tech §5.2).

## Punto de partida

FE-16 ya dejó casi todo: el store de `beforeinstallprompt` capturado al importar `src/lib/pwaInstall.ts`, `installState` (instalada > prompt > iOS > nada), `InstallPrompt` montado en `AppLayout` (solo con sesión: las pantallas de login usan `AuthLayout`) sobre el `Modal` de `<dialog>`, y los pasos de iOS compartidos con el botón del header (`IosInstallSteps`). Este cambio reescribe `InstallPrompt` y ajusta la lógica pura; no agrega pantallas ni dependencias.

## Decisiones

1. **Estado nuevo `open-in-chrome`** en `installState`, después de iOS: `!standalone && !hasPrompt && !ios && !installable`. `installable` = el navegador implementa el ofrecimiento de instalación, detectado por la existencia de `BeforeInstallPromptEvent` en `window` (`supportsInstallPrompt(win)`), no por user agent. Chromium (Chrome, Edge, Samsung Internet) lo tiene; Firefox, Safari y los webviews de otras apps no. Así un Chrome sin prompt (app ya instalada o sin criterios cumplidos) queda en `none` y no aparece (INS-A1).
2. **Una vez por ingreso** (INS-A2): se mantiene el `InstallPromptSession` en memoria de módulo de FE-16 y se borra el silencio de 7 días (`isInstallSnoozed` y la clave `bv-install-dismissed` salen del código).
3. **«No volver a preguntar»** (INS-A3, INS-A7): preferencia del dispositivo en `localStorage` con `writePref('bv-install-never', '1')` de `src/app/storage.ts`. No lleva el prefijo `rmdq:v1:`, así que `clearSnapshot` (cerrar sesión, borrar cuenta, otra cuenta) no la toca. Se lee con `readPref(…) === '1'`. Se guarda en una sola función `close()` por la que pasan todas las salidas.
4. **Vistas del diálogo**: `offer` (texto, casilla, «Cancelar» + «Instalar») y `steps` (pasos de iOS o de Chrome + «Listo»). Un solo `Modal` con el título según la vista. Al pasar a `steps` el botón «Instalar» desaparece: se mueve el foco a «Listo» con un `ref` (el `Modal` solo enfoca `[data-autofocus]` al abrir). `aria-describedby` apunta al texto de la vista `offer` o a la nota de la vista `steps`.
5. **Pasos de Chrome**: componente `ChromeInstallSteps` junto a `IosInstallSteps`, con la clase `bv-install-steps` existente. La dirección es `window.location.host`, inyectable para tests.
6. **Casilla**: el `Check` de `src/ui/Field.tsx` (clases `bv-check`), sin `boxed`.
7. **E2E**: `e2e/fixtures.ts` silencia el aviso con `bv-install-never = '1'` en vez de la marca de tiempo. `install.spec.ts` (iPhone) prueba «Instalar» → pasos → «Listo», y que vuelve al recargar.

## Verificación constitucional

- Capas: todo en `src/lib` y `src/ui`, sin Firebase. Sin dependencias nuevas (Art. III).
- CSS: solo `bv-*` existentes (`bv-modal__*`, `bv-check`, `bv-install-steps`); sin CSS nuevo.
- Táctil: botones `Button full` (44 px) y la fila del `Check` (44 px de alto mínimo en el design system).
- `<dialog>` nativo con `showModal()` (skill `modern-web-guidance`, guía `dialog`): sin `role` ni `aria-modal` agregados, foco inicial en la acción segura, título `h1`.

## Criterio → test

| Criterio | Test |
| --- | --- |
| INS-A1 | `src/lib/pwaInstall.test.ts` (`installState`, `supportsInstallPrompt`), `src/ui/InstallPrompt.test.tsx` («cuándo aparece») |
| INS-A2 | `InstallPrompt.test.tsx` («una vez por ingreso»), `e2e/install.spec.ts` |
| INS-A3 | `InstallPrompt.test.tsx` (preferencia guardada), `src/data/localSnapshot.test.ts` no la borra |
| INS-A4 | `InstallPrompt.test.tsx` (contenido y orden, foco) |
| INS-A5 | `InstallPrompt.test.tsx` (tres caminos de «Instalar»), `e2e/install.spec.ts` (iPhone) |
| INS-A6 | `InstallPrompt.test.tsx` (salidas) |
| INS-A7 | `InstallPrompt.test.tsx` (casilla con cada salida) |
| INS-A8 | `InstallPrompt.test.tsx` (`appinstalled` con el diálogo abierto) |

## Riesgos

- Un navegador Chromium que expone `BeforeInstallPromptEvent` pero nunca lo emite (políticas de empresa) no mostrará el aviso: queda como hoy.
- Safari de macOS 17+ puede «Agregar al Dock», pero no tiene API: recibe «Abrila en Chrome». Aceptado por el autor (todos los dispositivos, pedir Chrome).
