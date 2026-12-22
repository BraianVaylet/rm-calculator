# HistoryRow

Registro del historial, seleccionable: al tocarlo pasa a ser el RM base del cálculo.

El seleccionado es el único lugar de una lista donde aparece el acento: borde `accent` y fondo `accent-soft`. El primero de la lista lleva además un `Badge` «Vigente».

## Lo que provee el consumidor
- La entrada (`date`, `rmKg` o `reps`, `comment`), si es la vigente, la diferencia con el registro anterior por fecha y `onSelect`.
- `aria-pressed` refleja la selección; es un `<button>`, no un link.

## Reglas
- Seleccionado ≠ vigente: «vigente» es la marca más nueva (badge), «seleccionado» es la base del cálculo (acento). Pueden no coincidir, y el `Card` de RM base lo dice con «Histórico».
- La diferencia va debajo del valor en `text-num` e `ink-muted`: «+2,5 kg», «−5 kg» o «igual». Sin color: bajar no es un error. El más viejo no la lleva (enmienda 2026-12-22, `FE-32`).
- Fecha y valor en `font-mono`; el comentario trunca a una línea.
- Radio `radius-md`, más chico que la fila de ejercicio (`radius-lg`): es una lista secundaria.
