# HistoryRow

Registro del historial, seleccionable: al tocarlo pasa a ser el RM base del cálculo.

El seleccionado es el único lugar de una lista donde aparece el acento: borde `accent` y fondo `accent-soft`. El primero de la lista lleva además un `Badge` «Vigente».

## Lo que provee el consumidor
- La entrada (`date`, `rmKg` o `reps`, `comment`), si es la vigente, y `onSelect`.
- `aria-pressed` refleja la selección; es un `<button>`, no un link.

## Reglas
- Seleccionado ≠ vigente: «vigente» es la marca más nueva (badge), «seleccionado» es la base del cálculo (acento). Pueden no coincidir, y el `Card` de RM base lo dice con «Histórico».
- Fecha y valor en `font-mono`; el comentario trunca a una línea.
- Radio `radius-md`, más chico que la fila de ejercicio (`radius-lg`): es una lista secundaria.
