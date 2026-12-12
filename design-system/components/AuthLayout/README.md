# AuthLayout

Columna centrada verticalmente para login, registro y recuperación: logo grande, título, subtítulo, contenido y un pie con el link cruzado.

## Lo que provee el consumidor
- `title`, `subtitle` opcional, el formulario como children y `footer` (el link a la otra pantalla).
- El logo y el nombre de la app los pone el shell.

## Reglas
- Sin header: en auth no hay navegación, sólo el pie.
- Padding horizontal `space-6` (más que las pantallas de app, que usan `space-4`).
- El submit es un `Button` `lg` a ancho completo, siempre el último control del formulario.
- Los links del pie usan `accent-ink`; el link secundario («¿Olvidaste tu contraseña?») va en `ink-muted` para no competir.
