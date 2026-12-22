# Modal

Panel sobre un velo `overlay`, pegado al borde inferior en teléfono y centrado desde 640px. Es el `Modal` genérico y, con dos acciones y un texto, el `ConfirmDialog`.

Usos en el producto: confirmar un borrado (ejercicio o registro), ver la imagen de técnica, explicar la instalación en iPhone y compartir la app (QR y WhatsApp).

## Lo que provee el consumidor
- `open`, `title`, `onClose` y el contenido. Para confirmar: `message`, `confirmLabel`, `cancelLabel`, `loading`, `onConfirm`, `onCancel`.
- Cierra con Escape y con clic en el velo; bloquea el scroll del body mientras está abierto; `role="dialog"` + `aria-modal="true"` + `aria-label` con el título.

## Reglas
- **Todo borrado pasa por acá**, y el texto dice qué se pierde y que no se puede deshacer.
- Dos acciones como máximo: cancelar (secondary) a la izquierda, la real a la derecha, ambas a ancho completo.
- La acción destructiva es `danger`, nunca el primario de acento.
- Si no entra de alto (teléfono acostado), se desplaza el panel; «Cerrar» nunca queda fuera de la pantalla.
- Es la única superficie con `shadow-pop`: el velo más la sombra la separan del fondo.
