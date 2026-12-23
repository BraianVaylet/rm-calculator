# Spec técnica 007 — Apariencia e instalación

## 1. Preferencias del dispositivo

| Clave (almacenamiento local) | Valores | Default |
| --- | --- | --- |
| `bv-theme` | `light` \| `dark` | `prefers-color-scheme` |
| `bv-accent` _(enmienda v2, paleta v3)_ | `blue` \| `sky` \| `olive` \| `amber` \| `orange` \| `magenta` _(`DEC-10`)_ (un id v2 guardado cae en el default, salvo `magenta`, que vuelve a existir) | `blue` |
| `bv-round` (spec 005, v2) | `exact` \| `approx` (los valores de la v1 se leen como `approx`) | `approx` |
| `bv-sort` (spec 003, v2) | `name` \| `load` \| `updated` | `name` |
| `bv-install-dismissed` (APA-A12, v2) | instante de «Ahora no» en ms (texto) | sin valor: no silenciado |

Todo acceso al almacenamiento va en try/catch: si falla, se usan defaults sin romper.

## 2. Anti-parpadeo

Script **síncrono, sin módulos, en el `<head>` antes del bundle**, servido con `no-cache`:

1. Resolver tema (guardado o `prefers-color-scheme`) y marcar el elemento raíz.
2. Setear `<meta name="theme-color">` a `#0a0a0a` (oscuro) o `#ffffff` (claro), el `base` de cada tema _(enmienda v2)_.
3. Leer el acento guardado y aplicar las 5 variables derivadas (`--accent`, `--accent-strong`, `--accent-ink`, `--accent-soft`, `--on-accent`) con la matemática de `design-system/02-acento.md` _(enmienda v2)_.

La misma matemática vive también en el módulo de tema de la app: **duplicación intencional**; un test unitario compara la salida de ambas para los 5 acentos × 2 temas, o se genera el script desde el módulo en el build.

## 3. Proveedor de tema

```
ThemeProvider → { theme, toggle(), accent, setAccent(id) }
init: theme = el ya aplicado por el script (leer marca del documento)
efecto(theme): marcar raíz, persistir, sincronizar theme-color
efecto(accent, theme): applyAccent(base, theme), persistir accent   // se re-aplica al cambiar el tema
```

## 4. Selector de acento

Popover anclado al botón, ancho ~224 px, título "Color de la app", lista de opciones (alto mínimo 44 px por fila) con muestra circular, etiqueta y check. Cierra con click fuera (mousedown en el documento), Escape o al elegir. Botón con `aria-haspopup` y `aria-expanded`; opciones con `aria-pressed`.

## 5. Instalación (PWA)

- **Manifest:** `name`/`short_name` del producto, `lang: es`, `start_url: /`, `scope: /`, `display: standalone`, `orientation: portrait`, `background_color` y `theme_color` `#ffffff` (`base` claro de `design-system/`, FE-8); íconos: SVG `any`, PNG 192 y 512 `any`, PNG 512 `maskable`.
- `index.html`: `apple-touch-icon` 192, metas `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` (`black-translucent` hasta el 2026-12-17; desde MEJ-A4, `default`/`black` según el tema, lo escribe `theme-init.js`), `apple-mobile-web-app-title`, `viewport-fit=cover`.
- **Captura del prompt:** escuchar `beforeinstallprompt` **a nivel de módulo al arrancar** (se emite una sola vez, antes de montar el botón), `preventDefault()` y guardarlo; `appinstalled` lo limpia. Store mínimo con `get`, `clear`, `subscribe`.
- **Detección:** standalone = media query `(display-mode: standalone)` o `navigator.standalone`; iOS = user agent iPhone/iPad/iPod.
- Botón visible ⇔ `!standalone && (prompt || iOS)`. Click: con prompt → `prompt()` y esperar `userChoice`, luego limpiar; en iOS → modal de ayuda.
- ~~Service worker con actualización automática~~ _(enmienda v2)_: actualización con aviso, §5.1.
- **iPad moderno** (enmienda v2): se declara «Macintosh»; se lo trata como iOS si además `navigator.maxTouchPoints > 1` (lo hace así bv-bahia-archers-league).

### 5.1 Aviso de versión nueva (APA-A11, v2)

Port de `AvisoDeVersion` + `registroDeVersion` + `progresoDeActualizacion` de bv-bahia-archers-league.

```
registerType: 'prompt'; sin skipWaiting ni clientsClaim en workbox
useRegisterSW() (virtual:pwa-register/react) → needRefresh, updateServiceWorker
  en tests: alias de vitest a un doble con needRefresh controlable

fases: reposo → (needRefresh) oferta → instalando → listo → [recarga] → actualizado → reposo
                                                                   listo ──8 s──► fallo ──Reintentar──► reload()
progresoSimulado(ms) = ms ≥ 2500 ? 100 : floor((1 − (1 − ms/2500)³) × 100)   // pasos de 100 ms
al llegar a 100: guardar huella en sessionStorage ('bv-update-from') y updateServiceWorker(true)
al arrancar: huella guardada y distinta de la actual → 'actualizado' (5 s); se consume al leerla
huella = atributo src del <script type="module"> de entrada (Vite lo firma con hash)
```

- `role="status"`; el texto cambia una vez por fase; el porcentaje va `aria-hidden` y el valor lo lleva un `progressbar` con `aria-valuenow`. Relleno con `scaleX` (sin layout); sin transición con movimiento reducido. Relleno en `accent` (acción primaria).
- Barra fija abajo con safe-area; en la Home el CTA flotante sube mientras la barra está visible (no se tapan).
- _(enmienda 2026-12-22, `FE-48`)_ La oferta no se pospone: dura mientras el service worker nuevo espere. Sin ninguna ventana abierta, el navegador lo activa solo y la app reabre actualizada, sin aviso. Sigue siendo una barra y no un modal: si la instalación falla, un modal sin cierre dejaría la app inutilizable.
- _(enmienda 2026-12-23, `FE-63`)_ El navegador busca otra versión solo al cargar la página, y la app instalada que vuelve de segundo plano no carga nada. Por eso `onRegisteredSW` guarda el registro y, en `visibilitychange` con la página visible, se llama a `registration.update()`. Solo ahí: ni al recuperar la señal ni cada tanto tiempo (decisión del autor). Sin señal, el rechazo se ignora y se prueba la próxima vez. Si ningún service worker controla la página todavía (primera visita), no se busca: la versión nueva se activaría sin esperar y «Actualizar» fallaría a los 8 s.

### 5.2 Aviso de instalación al entrar (APA-A12, v2)

```
estadoDeInstalacion({ instalada, tieneEvento, esIOS }):
  instalada → 'instalada' · tieneEvento → 'puede-instalar' · esIOS → 'instrucciones' · si no → 'nada'
mostrar ⇔ estado ∈ { puede-instalar, instrucciones } && !silenciado && !mostradoEnEstaSesion
silenciado ⇔ ahora − localStorage['bv-install-dismissed'] < 7 días (valor inválido → no silenciado)
```

> **Enmienda 2026-12-17 (spec 013, `FE-25`):** sin silencio de 7 días. Estado nuevo `abrir-en-chrome` (sin prompt, no iOS y el navegador no implementa `BeforeInstallPromptEvent`), entre `instrucciones` y `nada`. `mostrar ⇔ estado ∈ { puede-instalar, instrucciones, abrir-en-chrome } && localStorage['bv-install-never'] ≠ '1' && !mostradoEnEsteIngreso`. Ver `specs/013-aviso-instalar/plan.md`.

- Reutiliza el store del prompt de §5 (no se escucha `beforeinstallprompt` dos veces). `Modal` del design system.
- Se evalúa al montar el layout con sesión; si el `beforeinstallprompt` llega después, aparece en ese momento (una vez).

## 6. Assets

- Favicon SVG; íconos PNG 192/512/maskable-512 rasterizados desde `design-system/assets/Brand/icon.svg` y versionados en `public/icons/` (FE-8: sin dependencia de rasterizado; se regeneran con `DEC-2`).
- Logo SVG inline con la parte de marca en el color de acento y el resto en `currentColor`.

## 7. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| APA-A1 | Componente | Toggle cambia marca de raíz, persiste y `theme-color` |
| APA-A2 | Unit | Script y módulo derivan los mismos colores (6 × 2) |
| APA-A6 | Unit | `on-accent` elige el de mayor contraste (amarillo → oscuro, azul → blanco) |
| APA-A4, A5 | Componente | Abre, elige, marca check, cierra con Escape y click fuera |
| APA-A7..A9 | Componente | Con prompt simulado → botón y `prompt()`; iOS → modal; standalone → sin botón |
| APA-A11 | Unit + componente + build | `progresoSimulado` (0, 2499, 2500); máquina de fases con el doble de `useRegisterSW` y timers falsos; la oferta tiene un solo botón y no se cierra; huella igual → sin «actualizada»; al volver a la app se busca, y no al ocultarla, con `online` ni con el paso del tiempo; sin señal no hay error suelto; sin `controller` no se busca; `pwaOptions` con `registerType: 'prompt'` y sin `skipWaiting` |
| APA-A12 | Unit + componente | `estadoDeInstalacion` en sus 4 salidas; silencio de 7 días (6 días sí, 8 no, inválido no); una vez por sesión; iPad «Macintosh» táctil |
| APA-A3, A10 | Manual | Revisión visual por pantalla; instalación en Android e iOS |
