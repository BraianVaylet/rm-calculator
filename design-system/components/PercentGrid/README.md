# PercentGrid

Los seis porcentajes de trabajo (65, 75, 80, 85, 90, 95) como grilla de 3×2, cada uno con su peso ya calculado y un tick de 3px con su nivel de carga.

Es el atajo del gimnasio: se toca un porcentaje y el `LoadDial` se actualiza. El tick inferior deja ver el degradado verde→rojo de toda la grilla sin pintar las superficies.

## Lo que provee el consumidor
- `rmKg` y el paso de redondeo: los pesos se calculan y se muestran ya redondeados.
- El porcentaje activo; el botón activo lleva `aria-pressed="true"` y se rellena con `accent`.
- Tocar un preset limpia el porcentaje personalizado, y tipear un personalizado desactiva los presets.

## Reglas
- Porcentajes y pesos en `font-mono` tabular: las seis celdas alinean sus cifras.
- Borde `line-control` en reposo; el relleno de acento es exclusivo del activo.
- El tick nunca reemplaza al chip de nivel del dial: acá es orientación, no etiqueta.
- Seis celdas fijas. Un séptimo preset rompe la grilla de 3: si hace falta otro valor, es el campo personalizado.
