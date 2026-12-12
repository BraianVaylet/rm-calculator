# Spec 008 — Gráfico de progresión de marcas (backlog)

> **Estado:** borrador con clarificaciones pendientes. **No se planifica** hasta resolver los `[NEEDS CLARIFICATION]`.

## User story

Como atleta que registra sus marcas, quiero ver la evolución de un ejercicio en un gráfico dentro de su detalle, para saber de un vistazo si estoy progresando sin comparar fechas y números a mano.

## Criterios de aceptación

- **GRA-A1** — En el detalle de un ejercicio con ≥ 2 registros se muestra un gráfico de línea valor (eje Y: kg, o reps en gimnásticos) vs. fecha (eje X), en orden cronológico.
- **GRA-A2** — Con 0 o 1 registros no se muestra el gráfico ni un estado vacío extra (el historial ya cumple ese rol).
- **GRA-A3** — Tocar un punto lo resalta y muestra su valor exacto y fecha.
- **GRA-A4** — Respeta ambos temas usando solo tokens semánticos.
- **GRA-A5** — Entra completo en la columna de 448 px sin scroll horizontal y es operable con el pulgar.
- **GRA-A6** — Sin librerías de gráficos (Art. III): SVG propio.

## Edge cases

- Dos registros con la misma fecha → ambos en el mismo x; el más reciente es el vigente.
- Todos los valores iguales → línea plana; la escala Y no colapsa (margen mínimo de rango).
- Registros gimnásticos sin reps → se omiten del gráfico.
- Rango temporal muy largo con pocos puntos → `[NEEDS CLARIFICATION: ¿escala X por tiempo real (las mesetas se ven como mesetas) o espaciado uniforme por registro (más simple con pocos datos)?]`
- Registros con comentario → `[NEEDS CLARIFICATION: ¿el comentario aparece al tocar el punto o solo valor + fecha?]`

## Fuera de alcance

- Comparar ejercicios entre sí. Exportar como imagen. Proyecciones o tendencias. Cambiar el rango visible (v1 muestra todo).
