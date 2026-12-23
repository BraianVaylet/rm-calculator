# Card

Superficie agrupadora: `surface`, borde `line` de 1px y radio `radius-lg`, sin sombra.

Usala para el RM base, los bloques de edición y cualquier conjunto de campos que se guarda junto. `.bv-card--danger` cambia el borde a `danger` para la zona destructiva al pie de «Editar ejercicio».

## Lo que provee el consumidor
- El contenido completo; la card no impone título. Si lleva uno, es `.bv-card__title` (estilo `title-md`).
- Las cards se separan entre sí con `space-5`; nunca se anidan.

## Reglas
- **Bordes, no sombras.** La única sombra del sistema (`shadow-pop`) es para el modal y el CTA flotante.
- En tema claro `surface` y `base` son el mismo blanco: lo que define la card es el borde. No busques un gris de relleno para «elevarla».
- Padding `space-4` siempre; si el contenido pide más aire, agregá gap interno, no padding.
- **Plegable** (enmienda 2026-12-22, `FE-49`): el título es un botón de 44 px, `.bv-collapse__toggle` con `aria-expanded` y `chevron-right` que gira 90°, y el contenido va en `.bv-collapse__panel` con `hidden`. La usan «Mis Series», «Estimación de RM», «Historial» y «Ver quién lo cargó». Adentro no hay otra card: las filas y los formularios van sin borde propio (enmienda 2026-12-23, `FE-54`). Arranca cerrada y no se recuerda.
