# Spec técnica 007 — Apariencia e instalación

## 1. Preferencias del dispositivo

| Clave (almacenamiento local) | Valores | Default |
| --- | --- | --- |
| `bv-theme` | `light` \| `dark` | `prefers-color-scheme` |
| `bv-accent` _(enmienda v2)_ | `cyan` \| `green` \| `magenta` \| `red` \| `lime` | `cyan` |
| `bv-round` (spec 005) | `exact` \| `1.25` \| `2.5` \| `5` | `2.5` |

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
- `index.html`: `apple-touch-icon` 192, metas `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent`, `apple-mobile-web-app-title`, `viewport-fit=cover`.
- **Captura del prompt:** escuchar `beforeinstallprompt` **a nivel de módulo al arrancar** (se emite una sola vez, antes de montar el botón), `preventDefault()` y guardarlo; `appinstalled` lo limpia. Store mínimo con `get`, `clear`, `subscribe`.
- **Detección:** standalone = media query `(display-mode: standalone)` o `navigator.standalone`; iOS = user agent iPhone/iPad/iPod.
- Botón visible ⇔ `!standalone && (prompt || iOS)`. Click: con prompt → `prompt()` y esperar `userChoice`, luego limpiar; en iOS → modal de ayuda.
- Service worker con actualización automática (spec 006 §4).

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
| APA-A3, A10 | Manual | Revisión visual por pantalla; instalación en Android e iOS |
