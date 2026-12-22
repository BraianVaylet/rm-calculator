# Spec 014 — Buscar y abrir atletas en «Estadísticas»

> **Estado:** lista para implementar (2026-12-19). Pedido del autor del 2026-12-19: con más de 200 atletas, el selector «Atleta» de 012 es lento y poco práctico. Enmienda MEJ-A10 (012): el selector pasa a ser una lista con buscador y orden, y cada atleta se abre en su propia vista. La lectura acotada (MEJ-A13: la lista no lee registros y cada atleta se lee una vez) ya está en `main` y no cambia. Decisiones en `docs/BITACORA.md`. **Enmienda 2026-12-22** (`DATA-21`, pedido del autor): los datos se leen una vez por día (ATL-A7, ATL-A6 y MEJ-A13), para no gastar la cuota que comparten todos.

## Por qué

- Un `<select>` de 200 nombres no se puede buscar: en Android es una lista larga y en iPhone una rueda. Tampoco dice nada de cada atleta.
- El profe suele buscar al que acaba de entrenar.
- Sin señal, la lista sale parcial de la caché del dispositivo y se puede confundir con la real.

## Criterios de aceptación

### Lista de atletas

- **ATL-A1** — En «Atletas», el admin ve la lista de atletas activos (MEJ-A13), sin él mismo. Cada fila muestra el alias, «Última marca {dd/mm/aaaa}» y «{n} ejercicio» o «{n} ejercicios». La fecha es la marca vigente más nueva y la cuenta incluye los ejercicios con marca vigente en su modo. La fila entera abre al atleta. _(enmienda 2026-12-22, spec 016)_ Con un código de acceso publicado, solo los que lo cargaron (ACC-A13).
- **ATL-A2** — Arriba de la lista, el campo «Buscar atleta» (placeholder «Buscar…») filtra mientras se escribe. Busca por alias sin distinguir mayúsculas ni tildes. Con texto aparece el botón «Borrar búsqueda». Si no hay coincidencias, se muestra «No hay atletas que coincidan con «{búsqueda}».» y el botón «Limpiar búsqueda».
- **ATL-A3** — El selector «Orden» tiene dos opciones. «Recientes» es la opción por defecto y pone primero la última marca más nueva, con empates por alias. «A–Z» ordena por alias. La elección se recuerda en el dispositivo.

### Un atleta

- **ATL-A4** — Al tocar una fila se abre la vista del atleta. Muestra el alias como título, el botón «Todos los atletas», el selector «Período» y, por cada ejercicio, lo que fija MEJ-A10: nombre, RM vigente, % de evolución y gráfico. Con «Todos los atletas» o con el atrás del celular se vuelve a la lista, con la búsqueda y el orden como estaban y el foco en la fila del atleta que se abrió. _(enmienda 2026-12-22, spec 015)_ El alias es el título del encabezado y «‹» «Volver a Atletas» reemplaza al botón «Todos los atletas»; el selector «Mías» / «Atletas» se ve solo en la lista (USO-A14).
- **ATL-A5** — La vista de un atleta tiene dirección propia (`/estadisticas?vista=atletas&atleta={uid}`). La lista también la tiene (`/estadisticas?vista=atletas`). Recargar o abrir esas direcciones muestra lo mismo. Si el atleta no está en la lista de activos o no tiene ejercicios con marca, se muestra «Este atleta no tiene marcas.» con el botón «Todos los atletas». _(enmienda 2026-12-22, spec 015)_ Sin el botón: se vuelve con «‹».

### Estados

- **ATL-A6** — Mientras carga la lista o un atleta, se muestran esqueletos. Si algo falla, se muestra el `Alert` con el mensaje del catálogo de errores. Sin señal y sin nada guardado de «Atletas», el mensaje es el de `NETWORK` («Necesitás conexión para esto…»): no se muestra lo que haya en la caché de Firestore, que es parcial. _(Enmienda 2026-12-22)_ Sin señal y con una lectura guardada, se muestra esa lectura con su fecha (ATL-A7), aunque sea de un día anterior. Si no hay atletas activos, se muestra el texto de MEJ-A12.

### Una lectura por día — enmienda 2026-12-22

- **ATL-A7** — La lista se lee del servidor **una sola vez por día**: la primera vez que el admin abre «Atletas» en cada fecha local. Cada atleta, también: la primera vez que se lo abre en el día. El resto del día se muestra lo guardado en el dispositivo, aunque se recargue o se cierre la app. No hay forma de forzar otra lectura. En la lista y en la vista de un atleta, un texto dice «Los datos se actualizan una vez por día. Última actualización: {dd/mm/aaaa} a las {hh:mm}.», con la fecha y la hora locales de esa lectura. Una lectura que falla no cuenta. Lo guardado se borra al cerrar sesión o al entrar con otra cuenta (MEJ-A8).

### Cuántos hay — 2026-12-22, `FE-47`

- **ATL-A8** — En «Atletas», «Por atleta», arriba del buscador, el admin ve cuántos atletas «Activos» e «Inactivos» tiene la app. Cuentan todas las cuentas, con o sin marcas, menos la suya. Activos son los que cargaron el código de acceso vigente; inactivos, los demás, también quien cargó uno que ya venció. Sin código publicado, todos son activos. Debajo dice «Activos son los que cargaron el código de acceso.» o «Sin un código de acceso publicado, todos cuentan como activos.». Si hay activos sin marcas, que no salen en la lista, lo aclara: «En la lista falta 1, que todavía no tiene marcas.» o «En la lista faltan {n}, que todavía no tienen marcas.». Sale de la lectura del día (ATL-A7), sin lecturas nuevas. Buscar no cambia la cantidad.

## Edge cases

- Dos atletas con el mismo alias: aparecen las dos filas, y cada una abre a su atleta.
- El atleta borra sus marcas entre que se carga la lista y se lo abre: «Este atleta no tiene marcas.».
- Un gimnástico cuyo registro más nuevo no tiene reps no cuenta para «{n} ejercicios» ni para «Última marca», igual que en MEJ-A13.
- El admin cambia a «Mías» y vuelve a «Atletas»: se muestra lo guardado, sin leer de nuevo (ATL-A7).
- El admin publica un código después de la lectura del día: «Activos» e «Inactivos» siguen con la cuenta anterior hasta el día siguiente. Cuántos cargaron el nuevo se ve al momento en «Código de acceso» (ACC-A10).
- Un atleta carga una marca después de la lectura del día: el admin la ve al día siguiente. Si todavía no había abierto a ese atleta, la ve al abrirlo, porque esa lectura es posterior; por eso cada vista muestra su propia fecha.
- «Atletas» queda abierta de un día para el otro: sigue mostrando la lectura anterior, con su fecha, hasta que se vuelva a entrar.
- Otro dispositivo, o la misma cuenta después de cerrar sesión: hace su propia lectura del día.
- El dispositivo no deja guardar (modo privado, sin espacio): anda igual, pero cada apertura lee de nuevo.
- Un atleta (no admin) abre `/estadisticas?vista=atletas&atleta=x`: ve «Mías», como en MEJ-A9.

## Fuera de alcance

- Un botón «Actualizar» o cualquier lectura extra en el día (decisión del autor, 2026-12-22: primero, economizar).
- Hacer cumplir el límite en las reglas: lo controla la app. El admin es de confianza y el objetivo es evitar un gasto accidental.
- Un índice `directory/{uid}` que escriba el atleta para que la lista no lea los ejercicios de todos (fase 2), y la lectura incremental (fase 3). El disparador es pasar de unos 1.000 atletas.
- «Recientes vistos», resumen del box, rankings o comparación entre atletas (012).
- Virtualizar la lista: 1.000 filas siguen siendo DOM liviano.
