# Spec 008 — Gráfico de progresión de marcas

> **Estado:** lista para planificar (`DEC-5`, 2026-12-13). Las dos clarificaciones del borrador se resolvieron con el autor en `DEC-4` (ver `docs/BITACORA.md`).

## User story

Como atleta que registra sus marcas, quiero ver la evolución de un ejercicio en un gráfico dentro de su detalle, para saber de un vistazo si estoy progresando sin comparar fechas y números a mano.

## Criterios de aceptación

- **GRA-A1** — En el detalle de un ejercicio con ≥ 2 registros, en la sección del historial y arriba de la lista, se muestra un gráfico de línea valor (eje Y: kg, o reps en gimnásticos) vs. fecha (eje X), en orden cronológico.
- **GRA-A2** — Con 0 o 1 registros no se muestra el gráfico ni un estado vacío extra (el historial ya cumple ese rol).
- **GRA-A3** — Tocar el gráfico resalta el punto más cercano al dedo y muestra su valor, su fecha y su comentario si tiene. Con teclado, las flechas izquierda y derecha mueven la selección.
- **GRA-A4** — Respeta ambos temas usando solo tokens semánticos. El acento solo marca el punto seleccionado.
- **GRA-A5** — Entra completo en la columna de 448 px sin scroll horizontal y es operable con el pulgar.
- **GRA-A6** — Sin librerías de gráficos (Art. III): SVG propio.
- **GRA-A7** — El eje X es **tiempo real**: la distancia entre dos puntos es proporcional a los días entre sus fechas, así una meseta larga se ve larga. Se rotulan la primera y la última fecha (`dd/mm/aaaa`) y el valor mínimo y máximo.
- **GRA-A8** — El gráfico tiene un nombre accesible que resume la progresión: "Progreso: de {valor} el {fecha} a {valor} el {fecha}".

## Edge cases

- Dos registros con la misma fecha → ambos en el mismo x; el más reciente es el vigente.
- Todos los valores iguales → línea plana; la escala Y no colapsa (margen mínimo de rango).
- Registros gimnásticos sin reps, o comunes sin kg → se omiten del gráfico; si quedan menos de 2 puntos, no se muestra.
- Rango temporal muy largo con pocos puntos → se respeta el tiempo real (GRA-A7).
- Muchos registros en pocos días → los puntos se apiñan; tocar elige el más cercano.

## Fuera de alcance

- Comparar ejercicios entre sí. Exportar como imagen. Proyecciones o tendencias. Cambiar el rango visible (v1 muestra todo).
