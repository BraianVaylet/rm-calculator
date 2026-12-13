# Plan 006 — Sin conexión (FE-7: estado de sincronización)

> Implementa OFF-A4 y OFF-A5 de [`spec.md`](spec.md) y §3 de [`tech.md`](tech.md) sobre lo que ya existe: el `PendingTracker` y `trackWrites` (DATA-6), `usePendingWrites` (DATA-6) y el shell `AppLayout` (UI-3). Tareas en [`tasks.md`](tasks.md). FE-8 (PWA) está en [`007/plan.md`](../007-apariencia-instalable/plan.md).

**Objetivo:** saber de un vistazo si quedan cambios por subir, y enterarse si el servidor rechazó uno.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III).

## Decisiones

1. **Los dos viven en `AppLayout`, arriba del `<Outlet />`.** Toda pantalla con sesión los muestra sin acordarse; las de auth no los necesitan (tras logout el tracker se resetea, 002 plan §8).
2. **`SyncStatus`: la región `role="status"` está siempre montada** y vacía con `count === 0`; con pendientes adentro aparece «Cambios sin sincronizar» con el punto. Un live region que se monta con el texto adentro no siempre se anuncia; uno que ya existe y cambia de contenido, sí. Vacía no ocupa lugar.
3. **El punto** es un círculo de 8 px con `var(--accent)` de relleno (OFF-A4 lo pide explícito: es un relleno, regla 7), `aria-hidden`. Late con opacidad 1 → 0,35. Con `prefers-reduced-motion: reduce` queda quieto (`animation: none`). El texto va en `ink-muted`, tamaño `label` sin negrita: discreto.
4. **`SyncErrorBanner`: `Alert announce`** con el mensaje del catálogo (`SYNC_FAILED` o el `AppError` recibido, regla 10) y un `Button` secundario `md` «Entendido» (el `sm` mide 36 px, debajo del mínimo táctil) que llama a `dismissError`. El foco no se mueve: el rol `alert` ya lo anuncia y robar el foco en medio de otra carga desorienta.
5. **Un rechazo nuevo vuelve a mostrar el banner** aunque se haya cerrado uno antes (`usePendingWrites` ya guarda el último error).
6. **Orden:** banner de error primero, después el aviso de pendientes. El rechazo pide acción; el aviso es informativo.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/ui/SyncStatus.tsx` | Aviso OFF-A4 a partir de un `count` |
| `src/ui/SyncErrorBanner.tsx` | Banner OFF-A5 a partir de un `AppError` y `onDismiss` |
| `src/app/AppLayout.tsx` | Los conecta a `usePendingWrites` arriba del contenido |
| `src/styles/app.css` | Aviso, punto y su animación con reduced-motion |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Mobile-first | «Entendido» ≥ 44 px de área; aviso de una línea a 320 px |
| Offline-first | El aviso es la cara visible de la cola local |
| Tokens / CSS propio | Solo `var(--token)`; acento solo como relleno del punto |
| Dependencias mínimas | Ninguna nueva |
| Dark mode | Verificado en claro y oscuro |
| Accesibilidad | `role="status"` persistente, `role="alert"`, punto `aria-hidden`, reduced-motion |
| Idioma | Textos literales de OFF-A4 y OFF-A5 |

## Criterio → test

| Criterio | Test |
| --- | --- |
| OFF-A4 | `SyncStatus.test`: `count 0` → región de estado vacía; `count 2` → «Cambios sin sincronizar» con el punto oculto al lector. `AppLayout` (`Shells.test`): una escritura pendiente muestra el aviso arriba de la página; al resolver, se va |
| OFF-A5 | `SyncErrorBanner.test`: mensaje del error y «Entendido» llama a `onDismiss`. `Shells.test`: un rechazo muestra el banner con el texto literal; «Entendido» lo cierra; otro rechazo lo vuelve a mostrar |
| Tracker y hook | `pendingTracker.test`, `usePendingWrites.test` (ya existen) |
