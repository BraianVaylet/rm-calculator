# EmptyState

Caja de borde punteado con ícono, título, una línea de explicación y una acción: lo que se ve en lugar de una pantalla en blanco.

Aparece en «Mis ejercicios» sin ejercicios y en el detalle de un ejercicio que ya no existe.

## Lo que provee el consumidor
- `icon` (del set, 36px, en `ink-dim`), `title`, `text` y `action` (un `Button` o `ButtonLink`).

## Reglas
- **Nunca sin acción.** El vacío siempre ofrece la salida.
- El borde es `dashed` con `line-control`: es el único punteado del sistema y por eso significa «acá todavía no hay nada».
- Copy en voseo y en dos renglones como máximo; el título dice el hecho, el texto dice qué hacer.
