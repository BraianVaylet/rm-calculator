# IconButton

Acción sin etiqueta de 44×44 (`size-control-md`) con ícono de 20, para el header y para la barra de acciones de una página de detalle.

## Lo que provee el consumidor
- Un ícono del set (24×24, `stroke` 2) como children; la hoja lo baja a 20px.
- `aria-label` **obligatorio**: sin texto visible, es la única etiqueta.
- `data-tone="danger"` tiñe el hover con `danger` (borrar).

## Reglas
- Color base `ink-muted`, hover `raised` + `ink`: el ícono nunca lleva acento.
- Máximo tres seguidos; si hacen falta más, es una página, no un header.
- El área táctil es de 44px aunque el ícono mida 20: no la encojas (enmienda 2026-12-22, `UI-8`; antes 36).
- Dos vecinos no superponen sus áreas. Si el último cierra una fila, el contenedor lleva `margin-inline-end: -12px`: así termina el ícono, y no su aire, en el borde.
- Presionado: `raised` + `ink`; con `data-tone="danger"`, `danger-soft` + `danger`.
