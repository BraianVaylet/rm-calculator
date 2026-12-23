# Spec 011 — Estadísticas

> **Estado:** lista para planificar (2026-12-16). Pedido del autor: nombre «RM-DQ», versión y estadísticas en el menú del usuario. Las partes de nombre y versión son enmiendas de 007 (APA-A10) y 002 (CTA-A11, CTA-A12); ver `docs/BITACORA.md`.

## Por qué

El atleta registra RMs ejercicio por ejercicio, pero no tiene dónde ver si en general está progresando. Abrir cada detalle para mirar el gráfico es lento. Una pantalla de estadísticas responde de un vistazo: «¿cuánto mejoré en los últimos meses, y en qué?».

## User stories

- **US1** — Como atleta, quiero ver el % de mejora de cada ejercicio en un período, para saber en qué progresé y en qué no.
- **US2** — Como atleta, quiero un promedio de mejora del período, para tener un número que resuma cómo vengo.
- ~~**US3** — Como atleta, quiero ver el RM vigente de cada ejercicio en un solo lugar desde mi cuenta.~~ _(retirada 2026-12-23, `FE-53`: es lo que muestra el inicio)_

## Criterios de aceptación

- **STA-A1** — Pantalla «Estadísticas» (`/estadisticas`, con sesión), a la que se llega desde «Tu cuenta» (CTA-A12). Arriba, `BackLink` «Tu cuenta» y el título «Estadísticas». _(enmienda 2026-12-22, spec 015)_ Se llega desde el encabezado del inicio y se vuelve al inicio (USO-A13, A14).
- **STA-A2** — Sección «Evolución» con un selector de período de cuatro opciones: «3 meses», «6 meses», «1 año» y «Todo». Por defecto, «Todo». La elección no se recuerda entre visitas.
- **STA-A3** — Por cada ejercicio con al menos una marca, el % de evolución del período es `(vigente − base) / base × 100`, donde **vigente** es la marca vigente de hoy y **base** es la marca vigente al inicio del período (la última anterior al inicio) o, si no había ninguna, la primera dentro del período. Con «Todo», la base es la primera marca. Las marcas son kg en los comunes y reps en los gimnásticos, según el modo actual (EJE-A16).
- **STA-A4** — Cada fila muestra el nombre, el % con signo y un decimal en `tabular-nums` («+12,5 %», «−3,2 %», «0 %») y, debajo, «{base} → {vigente} kg» (o «reps»). Toda la fila lleva al detalle del ejercicio.
- **STA-A5** — Un ejercicio con una sola marca muestra «Una sola marca» en lugar del %. Uno con varias marcas pero ninguna dentro del período muestra «Sin marcas en el período». Ninguno de los dos entra en el promedio.
- **STA-A6** — Orden: de mayor a menor %; los que no tienen % van al final, por nombre.
- **STA-A7** — Arriba de la lista, «Promedio» con el promedio simple de los % del período («+8,3 %», en `display`) y «en {n} ejercicios» («en 1 ejercicio» en singular). Si ningún ejercicio tiene %, en lugar del promedio y la lista: «Todavía no hay marcas para comparar en este período.».
- ~~STA-A8~~ _(retirado 2026-12-23, `DEC-8`, `FE-53`: repetía lo que ya muestra el inicio; queda solo «Evolución»)_ — Sección «RM por ejercicio»: los ejercicios con marca, por nombre, con la misma fila de la Home (nombre, «RM del {fecha}» o «Marca del {fecha}» y el valor). Sin ninguno: «Todavía no registraste ningún RM.».
- **STA-A9** — Mientras carga, esqueletos; si falla, el `Alert` con el mensaje del catálogo de errores. Funciona sin conexión con los datos que haya en el dispositivo.
- **STA-A10** — «Hoy» y el inicio del período son fechas locales. El inicio es hoy menos N meses calendario; si ese día no existe en el mes, el último día del mes (31/05 − 3 meses → 28/02 o 29/02).

## Edge cases

- Base y vigente iguales → «0 %».
- Dos marcas el mismo día → manda el orden de 004 (`createdAt`), igual que el gráfico de 008.
- Ejercicio que cambió a gimnástico y sus marcas viejas son en kg → solo cuentan las que tienen reps; si queda una sola, «Una sola marca».
- Ejercicio del catálogo sin marcas → no aparece en ninguna sección.
- Ejercicio huérfano (CAT-A14) con marcas → aparece como cualquier otro.
- Sin conexión, el historial de un ejercicio que nunca se abrió en este dispositivo puede no estar: se calcula con lo que haya.

## Fuera de alcance

- Gráfico de evolución general en el tiempo (sí existe el de cada ejercicio, 008).
- Comparar contra otros atletas o rankings.
- Exportar estadísticas.
- Períodos personalizados (fechas desde/hasta).
