# Button

Acción de la app en cinco variantes y tres alturas; el relleno de acento es el único lugar donde el color de marca ocupa área.

Usalo para cualquier acción. Un `<a>` con las mismas clases (el `ButtonLink` del código) se ve igual: pasale `data-variant` y `data-size`.

## Lo que provee el consumidor
- `data-variant`: `primary` (relleno `accent` + texto `on-accent`), `secondary` (borde `line-control` sobre `surface`), `soft` (borde `accent` sobre `accent-soft`, texto `ink`: el mismo look que el chip de carga elegido), `ghost` (sin fondo, hover `raised`), `danger` (relleno `danger` + `on-danger`).
- `data-size`: `sm` (36px), por defecto md (44px), `lg` (48px, el de submit y CTA).
- `.bv-button--full` para ancho completo; el contenido (ícono + texto) va como children.
- Estado de carga: deshabilitá el botón y poné el `Spinner` adentro, antes del texto.

## Reglas
- **Un solo primario por pantalla.** Es el único relleno de acento visible; dos compiten y el acento deja de señalar.
- `soft` marca la acción principal de una pantalla que ya tiene su primario o no lo necesita (hoy: «Registrar nuevo RM» del detalle). No compite con el primario: es acento suave, no relleno.
- Nunca `accent` como color de texto en un botón fantasma: usá `accent-ink`.
- El destructivo siempre es `danger` y siempre confirma con `Modal`.
- No cambies la altura por contexto: md es el estándar, lg sólo cierra un formulario o flota como CTA.
