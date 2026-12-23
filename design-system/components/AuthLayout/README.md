# AuthLayout

Columna centrada verticalmente para login, registro y recuperación: marca (logo grande y el nombre debajo, centrados), título, subtítulo, contenido y un pie con el link cruzado.

## Lo que provee el consumidor
- `title`, `subtitle` opcional, el formulario como children y `footer` (el link a la otra pantalla).
- El logo y el nombre de la app los pone el shell.

## Reglas
- El logo del box va último, abajo de todo (APA-A14, 2026-12-23): el contenido queda centrado en lo que deja libre.
- Sin header: en auth no hay navegación, sólo el pie.
- Marca arriba y centrada, como la pantalla de inicio (MEJ-A15, 2026-12-17): `.bv-auth__brand` con el logo a `clamp(80px, 14dvh, 120px)` de alto y «RM DN'T-QT.» (`BRAND.name`) debajo en `sans` 600 de 28px, `ink`. El logo va decorativo porque el nombre ya está escrito. Título, subtítulo y formulario siguen alineados a la izquierda.
- Padding horizontal `space-6` (más que las pantallas de app, que usan `space-4`).
- El submit es un `Button` `lg` a ancho completo, siempre el último control del formulario.
- Los links del pie usan `accent-ink`; el link secundario («¿Olvidaste tu contraseña?») va en `ink-muted` para no competir.
