# ExerciseRow

Fila de la lista de ejercicios: nombre, fecha de la marca vigente y el valor en grande a la derecha, con chevron.

Es la pantalla de inicio entera. Soporta los dos modos: peso en kg o repeticiones para los gimnásticos.

## Lo que provee el consumidor
- `name`, la marca vigente (`rmKg` o `reps`) con su fecha, y los flags del ejercicio.
- Flags: `zap` en `danger` si genera dolor, `message-square` en `ink-dim` si tiene observación, cada uno con `aria-label`.
- Tag «Nuevo» (spec 015): `Badge` neutro junto al nombre si el profe lo sumó después de la cuenta y todavía no tiene marca. Va entero; el que se corta es el nombre.
- Sin marca: en lugar del valor, «Sin RM» / «Sin marca» en `caption` sobre `ink-dim`.

## Reglas
- El valor va en `font-mono` tabular: en una lista las cifras tienen que alinearse verticalmente.
- El nombre trunca con elipsis; el valor nunca se encoge.
- Toda la fila es el link, no sólo el nombre.
- Hover: sólo el borde pasa a `line-control`. Sin acento, sin sombra, sin desplazamiento.
