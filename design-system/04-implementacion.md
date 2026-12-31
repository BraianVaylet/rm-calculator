# Implementación en bv-cross

Cómo pasar del código actual (`client/` con Tailwind v4 y el puente a `@medano-ui/tokens`) a este sistema, sin reescribir las páginas. El orden importa: con los dos primeros pasos la app ya queda re-skineada.

## 1. Tokens

Copiá `tokens.css` a `client/src/styles/bv-tokens.css` e importalo primero en `client/src/index.css`. El tema sigue en `data-theme`, igual que ahora.

Después reemplazá el bloque puente. Las variables legacy `--c-*` se mantienen como alias para que ninguna clase de Tailwind existente se rompa:

```css
@import "./styles/bv-tokens.css";
@import "tailwindcss";

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

/* Alias legacy → tokens RM DN'T-QT.. Las clases bg-surface / text-ink-muted / … siguen funcionando. */
:root {
  --c-base: var(--base);
  --c-surface: var(--surface);
  --c-raised: var(--raised);
  --c-ink: var(--ink);
  --c-ink-muted: var(--ink-muted);
  --c-ink-dim: var(--ink-dim);
  --c-line: var(--line);
  --c-accent: var(--accent);
  --c-accent-strong: var(--accent-strong);
  --c-accent-soft: var(--accent-soft);
  --c-on-accent: var(--on-accent);
  --c-danger: var(--danger);
  --c-ok: var(--ok);
}

@theme inline {
  --color-base: var(--base);
  --color-surface: var(--surface);
  --color-raised: var(--raised);
  --color-ink: var(--ink);
  --color-ink-muted: var(--ink-muted);
  --color-ink-dim: var(--ink-dim);
  --color-line: var(--line);
  --color-line-strong: var(--line-strong);
  --color-line-control: var(--line-control);
  --color-focus: var(--focus);
  --color-accent: var(--accent);
  --color-accent-strong: var(--accent-strong);
  --color-accent-ink: var(--accent-ink);
  --color-accent-soft: var(--accent-soft);
  --color-on-accent: var(--on-accent);
  --color-danger: var(--danger);
  --color-danger-soft: var(--danger-soft);
  --color-on-danger: var(--on-danger);
  --color-ok: var(--ok);
  --color-ok-soft: var(--ok-soft);
  --color-load-1: var(--load-1);
  --color-load-2: var(--load-2);
  --color-load-3: var(--load-3);
  --color-load-4: var(--load-4);
  --color-load-5: var(--load-5);
  --color-load-1-ink: var(--load-1-ink);
  --color-load-2-ink: var(--load-2-ink);
  --color-load-3-ink: var(--load-3-ink);
  --color-load-4-ink: var(--load-4-ink);
  --color-load-5-ink: var(--load-5-ink);
  --color-on-load: var(--on-load);
  --color-on-load-5: var(--on-load-5);
}

@theme {
  --font-sans: var(--font-sans);
}
```

Dos cambios de nombre que sí hay que hacer a mano, porque son nuevos:

- `border-line` en inputs, selects, textareas, botones secundarios y checkbox pasa a `border-line-control`.
- `text-accent` en links, en el `404` y en el badge «Gimnástico» pasa a `text-accent-ink`.

`font-display` desaparece: donde estaba, va `font-sans` con el peso y el tamaño del estilo correspondiente, y en cifras `tabular-nums`.

## 2. Fuentes

Las dos familias se sirven de Google Fonts. En `client/index.html`, en lugar de Chewy:

```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600&display=swap" />
```

Y actualizá el `theme-color` del `<head>` y del script anti-FOUC a los nuevos valores de `base`: `#ffffff` en claro, `#0a0a0a` en oscuro.

## 3. Acento

En `client/src/lib/theme.tsx` y en `client/public/theme-init.js` (los dos, con la misma matemática):

```ts
export const ACCENTS = [
  { id: 'blue',    label: 'Azul',    base: '#33658a' },
  { id: 'sky',     label: 'Celeste', base: '#86bbd8' },
  { id: 'olive',   label: 'Oliva',   base: '#758e4f' },
  { id: 'amber',   label: 'Ámbar',   base: '#f6ae2d' },
  { id: 'orange',  label: 'Naranja', base: '#f26419' },
  { id: 'magenta', label: 'Magenta', base: '#b5278c' },
];
```

`applyAccent` escribe cinco propiedades en el `<html>`: `--accent`, `--accent-strong`, `--accent-ink`, `--accent-soft` y `--on-accent`, con la derivación de la sección **Acento**. Dos diferencias con la implementación actual:

- `accent-ink` se busca **iterando** hacia negro (claro) o hacia blanco (oscuro) hasta cruzar 4,5:1 contra `raised` en los dos temas (el peor fondo), en lugar de un `mix` fijo de 0,30/0,35. Con neones, un mix fijo no alcanza: el verde necesita bajar casi la mitad.
- `on-accent` sale del cálculo: `#0a0a0a` para cuatro de los seis y `#ffffff` para el azul y el magenta, los dos acentos oscuros.

Si se sigue usando `@medano-ui/react`, mantené también la escritura de `--medano-accent-*` apuntando a los mismos valores; si se retira, borrá ese bloque junto con los tres `@import` de medano.

## 4. Componentes

`components/bundle.css` de este sistema trae el CSS real de cada componente con clases `bv-*`. Dos caminos:

- **Rápido:** importar `bundle.css` y hacer que cada adapter de `client/src/components/ui.tsx` emita la clase correspondiente, igual que hoy emite `medano-*`.
- **Nativo:** reescribir cada componente con utilidades de Tailwind sobre los nuevos tokens, usando `bundle.css` como especificación (cada regla ya está en tokens, no hay valores sueltos).

Mapa de equivalencias:

| `ui.tsx` | Componente del sistema | Clase |
|---|---|---|
| `Button`, `ButtonLink` | Button | `.bv-button[data-variant][data-size]` |
| `Input`, `Textarea`, `Select`, `FieldShell` | Field | `.bv-field`, `.bv-field__input`, `.bv-field__affix`, `.bv-field__error` |
| checkbox de gimnástico y de dolor | Field | `.bv-check`, `.bv-check--boxed` |
| `Card` | Card | `.bv-card`, `.bv-card--danger` |
| `ErrorBanner` | Alert | `.bv-alert[data-tone]` |
| badges «Vigente» / «Gimnástico» / «Dolor» | Badge | `.bv-badge[data-tone]` |
| `Spinner` | Spinner | `.bv-spinner` |
| `Splash` | Logo (pantalla de inicio, MEJ-A14) | `.bv-splash` (app.css) |
| `Skeleton` | Skeleton | `.bv-skeleton` |
| `EmptyState` | EmptyState | `.bv-empty` |
| `Segmented` | Segmented | `.bv-segmented` |
| `Modal`, `ConfirmDialog` | Modal | `.bv-modal`, `.bv-modal__panel` |
| `Tour` | Tutorial (spec 019) | `.bv-tour` y sus partes (app.css) |
| `ShareMarkCard` | Card | `.bv-share-card` (app.css) |
| `ShareMarkDialog` | Modal | `.bv-share-mark` (app.css) |
| `AppLayout` / `AppHeader` | AppHeader | `.bv-header`, `.bv-main` |
| `AuthShell` / `AuthLayout` | AuthLayout | `.bv-auth` |
| `PageHeader` | AppHeader (página) | `.bv-header__inner--page`, `.bv-header__back`, `.bv-header__title` |
| fila de `Home` | ExerciseRow | `.bv-row` |
| fila de historial en el detalle | HistoryRow | `.bv-hrow` |
| selector de acento de «Tu cuenta» | AccentPicker | `.bv-accents`, `.bv-swatch` |
| `Logo` | Logo | `.bv-logo` + sus partes |
| — (nuevo) | LoadDial | `.bv-dial` |
| — (nuevo) | PercentGrid | `.bv-pct-grid`, `.bv-pct` |
| — (nuevo) | LoadScale | `.bv-scale`, `.bv-chip`, `.bv-legend` |
| `iconBtn` (string suelto) | IconButton | `.bv-icon-button` |

## 5. El cálculo de carga

En `client/src/pages/ExerciseDetail.tsx`, saká `effortRatio`, `effortColor` y `effortLabel` (la interpolación HSL) y poné `loadLevel()` de la sección **Escala de carga** en `client/src/lib/load.ts`. El arco del dial deja de recibir un color calculado y recibe `data-level`; el chip de nivel pasa a ser obligatorio.

## 6. Documentación del repo

`DESIGN_SYSTEM.md` del repo describe la etapa crema + naranja + serif y quedó desactualizado también respecto del código actual (que ya migró a `@medano-ui/*`). Reemplazá su contenido por un puntero a este sistema y dejá sólo lo que es propio del repo: scripts, estructura de carpetas y decisiones de build.

## Checklist

- [ ] `tokens.css` importado y bloque puente reemplazado en `index.css`
- [ ] `border-line` → `border-line-control` en todos los controles
- [ ] `text-accent` → `text-accent-ink` en links, `404` y badges
- [ ] `font-display` retirado; cifras en `tabular-nums`
- [ ] Montserrat cargada; `theme-color` actualizado
- [ ] `ACCENTS` y `applyAccent` actualizados en `theme.tsx` **y** en `theme-init.js`
- [ ] `bundle.css` importado y adapters apuntando a las clases `bv-*`
- [ ] `loadLevel()` en `lib/load.ts`; HSL interpolado eliminado
- [ ] `LoadDial`, `PercentGrid` y el chip de nivel en el detalle
- [ ] Las 8 rutas revisadas en claro y en oscuro con los 5 acentos
