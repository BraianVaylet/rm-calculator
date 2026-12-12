# IconButton

Acción sin etiqueta de 36×36, para el header y para la barra de acciones de una página de detalle.

## Lo que provee el consumidor
- Un ícono del set (24×24, `stroke` 2) como children; la hoja lo baja a 20px.
- `aria-label` **obligatorio**: sin texto visible, es la única etiqueta.
- `data-tone="danger"` tiñe el hover con `danger` (borrar).

## Reglas
- Color base `ink-muted`, hover `raised` + `ink`: el ícono nunca lleva acento.
- Máximo tres seguidos; si hacen falta más, es una página, no un header.
- El área táctil es 36px aunque el ícono mida 20: no la encojas.
