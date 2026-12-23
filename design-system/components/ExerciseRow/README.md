# ExerciseRow

Fila de la lista de ejercicios: nombre, fecha de la marca vigente y el valor en grande a la derecha, con chevron.

Es la pantalla de inicio entera. Soporta los dos modos: peso en kg o repeticiones para los gimnásticos.

## Lo que provee el consumidor
- `name`, la marca vigente (`rmKg` o `reps`) con su fecha, y los flags del ejercicio.
- Flags: `zap` en `danger` si genera dolor, `message-square` en `ink-dim` si tiene observación, cada uno con `aria-label`.
- Tag «Nuevo» (spec 015): `Badge` neutro si el profe lo sumó después de la cuenta y todavía no tiene marca.
- Tag de origen (enmienda 2026-12-23, `FE-62`), siempre primero: `Badge` neutro «Box» en los que cargó la profe y «Propio», con el ícono `user`, en los que cargó el atleta. El ícono va solo en «Propio»: son los menos y así saltan a la vista.
- Sin marca: en lugar del valor, «Sin RM» / «Sin marca» en `caption` sobre `ink-dim`.

## Reglas
- El valor va en cifras de ancho fijo (`tabular-nums`): en una lista las cifras tienen que alinearse verticalmente.
- Tres renglones: el nombre con los flags al lado; la fecha, si hay marca; y los tags (`.bv-row__tags`), que cierran todas las filas.
- El nombre trunca con elipsis; los flags, los tags y el valor nunca se encogen.
- Toda la fila es el link, no sólo el nombre.
- Hover: sólo el borde pasa a `line-control`. Sin acento, sin sombra, sin desplazamiento.
