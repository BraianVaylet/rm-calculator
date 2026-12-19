# Spec 014 — Buscar y abrir atletas en «Estadísticas»

> **Estado:** lista para implementar (2026-12-19). Pedido del autor del 2026-12-19: con más de 200 atletas, el selector «Atleta» de 012 es lento y poco práctico. Enmienda MEJ-A10 (012): el selector pasa a ser una lista con buscador y orden, y cada atleta se abre en su propia vista. La lectura acotada (MEJ-A13: la lista no lee registros y cada atleta se lee una vez) ya está en `main` y no cambia. Decisiones en `docs/BITACORA.md`.

## Por qué

- Un `<select>` de 200 nombres no se puede buscar: en Android es una lista larga y en iPhone una rueda. Tampoco dice nada de cada atleta.
- El profe suele buscar al que acaba de entrenar.
- Sin señal, la lista sale parcial de la caché del dispositivo y se puede confundir con la real.

## Criterios de aceptación

### Lista de atletas

- **ATL-A1** — En «Atletas», el admin ve la lista de atletas activos (MEJ-A13), sin él mismo. Cada fila muestra el alias, «Última marca {dd/mm/aaaa}» y «{n} ejercicio» o «{n} ejercicios». La fecha es la marca vigente más nueva y la cuenta incluye los ejercicios con marca vigente en su modo. La fila entera abre al atleta.
- **ATL-A2** — Arriba de la lista, el campo «Buscar atleta» (placeholder «Buscar…») filtra mientras se escribe. Busca por alias sin distinguir mayúsculas ni tildes. Con texto aparece el botón «Borrar búsqueda». Si no hay coincidencias, se muestra «No hay atletas que coincidan con «{búsqueda}».» y el botón «Limpiar búsqueda».
- **ATL-A3** — El selector «Orden» tiene dos opciones. «Recientes» es la opción por defecto y pone primero la última marca más nueva, con empates por alias. «A–Z» ordena por alias. La elección se recuerda en el dispositivo.

### Un atleta

- **ATL-A4** — Al tocar una fila se abre la vista del atleta. Muestra el alias como título, el botón «Todos los atletas», el selector «Período» y, por cada ejercicio, lo que fija MEJ-A10: nombre, RM vigente, % de evolución y gráfico. Con «Todos los atletas» o con el atrás del celular se vuelve a la lista, con la búsqueda y el orden como estaban y el foco en la fila del atleta que se abrió.
- **ATL-A5** — La vista de un atleta tiene dirección propia (`/estadisticas?vista=atletas&atleta={uid}`). La lista también la tiene (`/estadisticas?vista=atletas`). Recargar o abrir esas direcciones muestra lo mismo. Si el atleta no está en la lista de activos o no tiene ejercicios con marca, se muestra «Este atleta no tiene marcas.» con el botón «Todos los atletas».

### Estados

- **ATL-A6** — Mientras carga la lista o un atleta, se muestran esqueletos. Si algo falla, se muestra el `Alert` con el mensaje del catálogo de errores. Sin señal, el mensaje es el de `NETWORK` («Necesitás conexión para esto…»): no se muestra lo que haya en la caché. Si no hay atletas activos, se muestra el texto de MEJ-A12.

## Edge cases

- Dos atletas con el mismo alias: aparecen las dos filas, y cada una abre a su atleta.
- El atleta borra sus marcas entre que se carga la lista y se lo abre: «Este atleta no tiene marcas.».
- Un gimnástico cuyo registro más nuevo no tiene reps no cuenta para «{n} ejercicios» ni para «Última marca», igual que en MEJ-A13.
- El admin cambia a «Mías» y vuelve a «Atletas»: se vuelve a leer la lista. La lista y los atletas ya abiertos se mantienen solo mientras se esté en «Atletas» (MEJ-A13).
- Un atleta (no admin) abre `/estadisticas?vista=atletas&atleta=x`: ve «Mías», como en MEJ-A9.

## Fuera de alcance

- Un índice `directory/{uid}` que escriba el atleta para que la lista no lea los ejercicios de todos (fase 2), y la lectura incremental (fase 3). El disparador es pasar de unos 1.000 atletas.
- «Recientes vistos», resumen del box, rankings o comparación entre atletas (012).
- Virtualizar la lista: 1.000 filas siguen siendo DOM liviano.
