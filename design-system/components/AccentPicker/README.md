# AccentPicker

Grilla de cinco pastillas para elegir el acento de la app; la elegida lleva borde `ink` y un tilde en `on-accent`.

Vive en la card «Apariencia» de «Tu cuenta», a la vista y sin menú (enmienda 2026-12-22, `FE-34`), y persiste en el dispositivo. Las cinco opciones son `accent-blue`, `accent-sky`, `accent-olive`, `accent-amber` y `accent-orange`.

## Lo que provee el consumidor
- El acento actual y `onChange`; el id elegido se guarda en `localStorage` (`bv-accent`) y se aplica sobre `--accent`, `--accent-strong`, `--accent-ink`, `--accent-soft` y `--on-accent` en el `<html>`.
- La misma derivación corre en el script anti-FOUC del `<head>`, antes del primer pintado. Si tocás una, tocá la otra.

## Reglas
- Las cinco opciones se piensan como **relleno**. La derivación lleva el acento hasta 4.5:1 para texto (`accent-ink`) y elige para `on-accent` la tinta de más contraste: blanca sobre el azul, oscura sobre los otros cuatro.
- El tilde del seleccionado no alcanza solo: el borde `ink` de 2px es lo que lo marca en cualquier acento.
- Cada pastilla mide `size-control-md` (44px), el mínimo táctil. No la achiques (revisado 2026-12-12, ver bitácora de rm-calculator).
- Cinco, no seis: no agregues un acento sin pasarlo por la verificación de contraste de `accent-ink` en los dos temas.
