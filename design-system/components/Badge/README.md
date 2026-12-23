# Badge

Etiqueta de estado de 20px en mayúsculas (estilo `micro`), en pastilla.

Usala para «Vigente» sobre el RM base (sin «Histórico» desde el 2026-12-22, `FE-50`: la base es siempre el vigente), para marcar un ejercicio «Gimnástico» y para «Dolor» en la fila de la lista.

## Lo que provee el consumidor
- El texto, siempre una palabra o dos; y un ícono opcional de 12px.
- `data-tone`: sin atributo = neutro (`raised` + `ink-muted`), `accent` (`accent-soft` + `accent-ink`), `danger`, `ok`, `selected` (borde `accent`, fondo `accent-soft`, texto `ink`: el look del chip de carga elegido; para el rol «ADMINISTRADOR» de la Home, decisión 2026-12-17).

## Reglas
- El badge **dice** su estado: nunca comuniques estado sólo con el color del badge.
- El tono acento marca «lo vigente», no «lo importante»: si todo es acento, nada lo es.
- No la uses como botón ni la hagas clickeable.
