# PercentGrid

Los seis porcentajes de trabajo (65, 75, 80, 85, 90, 95) como grilla de 3×2, cada uno con su peso ya calculado.

Es el atajo del gimnasio: se ve el peso de los seis sin tocar nada, y al tocar uno el `LoadDial` se actualiza. Va debajo del dial (enmienda 2026-12-23, `FE-54`). El nivel de carga se lee en el dial y en su chip, no en la grilla.

## Lo que provee el consumidor
- `rmKg` y el redondeo: los pesos se calculan y se muestran ya redondeados.
- El porcentaje activo; el botón activo lleva `aria-pressed="true"` y se marca como el elegido de «Ordenar por»: borde `accent` y fondo `accent-soft`.
- Tocar un preset limpia el porcentaje personalizado, y tipear un personalizado desactiva los presets.

## Reglas
- Porcentajes y pesos en cifras de ancho fijo (`tabular-nums`): las seis celdas alinean sus cifras.
- Borde `line-control` en reposo; el activo, borde `accent` y fondo `accent-soft`, con el peso en `ink` y el porcentaje en `ink-muted` (≥ 4,5:1 con los seis acentos en ambos temas).
- Sin marca de nivel en las celdas _(enmienda v2, `UI-6`)_: el tick de 3 px con `load-N` se mezclaba con el acento del activo. El nivel va en el dial, con su palabra.
- Manda el peso _(enmienda 2026-12-22, `FE-31`)_: `num-lg` en `ink`, con «kg» en `num-sm`; el porcentaje va arriba en `num` e `ink-muted`. Antes era al revés y el dato que se busca era el más chico.
- Seis celdas fijas. Un séptimo preset rompe la grilla de 3: si hace falta otro valor, es el campo personalizado.
