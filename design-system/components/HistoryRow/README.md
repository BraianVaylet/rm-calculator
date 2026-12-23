# HistoryRow

Registro del historial. Si tiene series, es el botón que las despliega debajo (enmienda 2026-12-22, `FE-50`: ya no elige la base del cálculo, que es siempre el registro vigente).

El primero de la lista lleva un `Badge` «Vigente». No hay elegido, así que la lista no usa el acento.

## Lo que provee el consumidor
- La entrada (`date`, `rmKg` o `reps`, `comment`, `series`), si es la vigente y la diferencia con el registro anterior por fecha.
- Las acciones de al lado (editar y borrar), si la pantalla las ofrece.

## Reglas
- **Con series** es un `<button>` con `aria-expanded`: «1 serie» o «3 series» en 13 px, peso 500 e `ink`, y un `chevron-right` de 16 px que gira 90° al abrir. La cantidad y el chevron van juntos, en la última línea: dicen qué se despliega y no le sacan ancho al valor.
- **Sin series** es un `<div>`: la misma fila, sin cursor ni estados. En gimnásticos, siempre.
- La lista desplegada va debajo de la fila, corrida `space-3.5` porque es de ese RM: «5 × 80 kg» en `text-num-lg`, la fecha en `text-num` `ink-muted` y hairline `line` entre filas. Sin tacho: las series se van con su RM.
- La diferencia va debajo del valor en `text-num` e `ink-muted`: «+2,5 kg», «−5 kg» o «igual». Sin color: bajar no es un error. El más viejo no la lleva (enmienda 2026-12-22, `FE-32`).
- Fecha y valor en `tabular-nums`; el comentario trunca a una línea.
- En el detalle van adentro de la card plegable «Historial»: sin borde ni padding lateral, con hairline `line` entre filas (enmienda 2026-12-23, `FE-54`).
- Radio `radius-md`, más chico que la fila de ejercicio (`radius-lg`): es una lista secundaria.
- El menú «Ordenar por» del inicio usa la misma fila con `aria-pressed`: la opción elegida lleva borde `accent` y fondo `accent-soft`.
