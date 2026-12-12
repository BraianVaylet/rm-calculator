# Alert

Mensaje de estado en bloque: borde y texto `danger` sobre `danger-soft`, con el ícono del set a la izquierda.

Usalo para el error que devuelve la API arriba de un formulario o de una sección (el `ErrorBanner` del código), para la confirmación de un flujo (`data-tone="ok"`) y para la marca «Genera dolor» en el detalle del ejercicio.

## Lo que provee el consumidor
- El texto como children y, opcionalmente, el ícono: `alert` para error, `check` para éxito, `zap` para dolor.
- `role="alert"` cuando el mensaje aparece como respuesta a una acción.

## Reglas
- Un error de campo va en el campo (`Field`), no acá.
- Nunca más de un alert visible por sección.
- Texto en `danger` / `ok`, que están derivados para dar 4.5:1 sobre su propio tinte: no uses `load-5` crudo como texto.
