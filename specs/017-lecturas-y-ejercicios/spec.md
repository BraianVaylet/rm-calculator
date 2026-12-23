# Spec 017 — Menos lecturas y marcas por ejercicio

> **Estado:** implementada (2026-12-22). Pedidos del autor del 2026-12-22, después de medir el consumo de la cuota gratuita. Decisiones en `DEC-6` (`docs/ACTION_PLAN.md`) y en `docs/BITACORA.md`. «Atletas» una vez por día ya está hecho: es ATL-A7 (spec 014).

## Por qué

- **El cupo es uno solo para todo el box:** 50.000 lecturas por día en el plan gratuito. Con 176 ingresos diarios se usan unas 16.000, y casi todas repiten datos que el celular ya tiene.
- **Cada ingreso relee el catálogo entero** (unos 30 ejercicios) y cada ejercicio que se abre relee su historial (unas 10 marcas), aunque nada haya cambiado.
- **El profe solo puede mirar atleta por atleta.** Para saber quién levanta cuánto en un ejercicio tiene que abrirlos de a uno, y cada uno gasta lecturas.

Nada de esto cambia lo que ve un atleta, salvo que los ejercicios ya vistos dejan de esperar a la red.

## Criterios de aceptación

### Cupo agotado

- **LEC-A1** — Con el cupo del día agotado, la app se comporta como sin señal: se ve lo guardado en el celular, y las marcas se guardan y se sincronizan después. Lo que necesita sí o sí al servidor, como crear una cuenta, muestra «La app llegó al límite de uso de hoy. Lo que registres queda guardado en el celular y se sincroniza después.».

### Marcas por ejercicio

- **LEC-A2** — En «Atletas», el selector «Ver» tiene dos opciones: «Por atleta», que es la de siempre y la opción por defecto, y «Por ejercicio».
- **LEC-A3** — «Por ejercicio» lista por nombre los ejercicios del catálogo con marca de algún atleta. Cada fila dice el nombre y «{n} atleta» o «{n} atletas». No aparecen los ejercicios propios de cada atleta, los que el profe borró ni las marcas del admin. Con un código de acceso publicado, tampoco las de quien no lo cargó (ACC-A13, spec 016).
- **LEC-A4** — Al tocar un ejercicio se ve quién tiene marca: alias, valor y fecha, de mayor a menor valor y, con el mismo valor, por alias. Las marcas de hace más de 90 días dicen «Hace más de 90 días». El nombre del ejercicio es el título y «‹» «Volver a Atletas» vuelve a la lista de ejercicios, con el foco en la fila que se abrió.
- **LEC-A5** — Las dos vistas tienen dirección propia: `/estadisticas?vista=ejercicios` y `/estadisticas?vista=ejercicios&ejercicio={id}`. Recargar muestra lo mismo. Si el ejercicio no está en la lista, se ve «Este ejercicio no tiene marcas.». Un atleta que abre esas direcciones ve «Mías» (MEJ-A9).
- **LEC-A6** — «Por ejercicio» sale de la misma lectura del día que la lista de atletas (ATL-A7): cambiar de vista o abrir un ejercicio no lee nada, y el texto con la fecha y la hora de la última actualización es el mismo. No hay «Actualizar». Si la lectura falló y no hay nada guardado, junto al error está «Reintentar».

### Menos lecturas

- **LEC-A7** — El catálogo queda guardado en el dispositivo y en cada ingreso se pide solo lo que cambió desde la última vez. Lo que el profe crea, edita o borra llega en el siguiente ingreso, o en el momento si la app está abierta. En un dispositivo nuevo, después de cerrar sesión y cada 30 días se lee completo.
- **LEC-A8** — Lo que el profe cambia sin señal se ve al instante en su dispositivo, también después de cerrar y volver a abrir la app.
- **LEC-A9** — Abrir un ejercicio que no cambió desde la última vez no vuelve a leer sus marcas. Vale para el detalle, para «Mías» y para la lectura previa a guardar una marca. Una marca cargada, editada o borrada en otro dispositivo se ve al abrirlo.
- **LEC-A10** — Con cambios sin sincronizar, el historial los incluye, también después de reabrir la app sin señal.
- **LEC-A11** — El catálogo y los historiales guardados se borran al cerrar sesión, al eliminar la cuenta y al entrar con otra (MEJ-A8).

## Edge cases

- El dispositivo no deja guardar (modo privado, sin espacio): anda igual y lee completo, como hoy.
- El profe borra algo desde la consola de Firebase, sin pasar por la app: llega con la lectura completa de los 30 días.
- Dos ejercicios cambiados en el mismo lote llevan la misma hora: llegan los dos juntos o ninguno.
- El profe cambia el modo gimnástico de un ejercicio: cambia la vista del atleta, sin volver a leer sus marcas.
- Un ejercicio del catálogo sin marcas del atleta no tiene historial que leer.
- Un atleta registra una marca: la próxima vez que se abre ese ejercicio se lee completo, una sola vez.
- Dos atletas con el mismo alias y el mismo valor: aparecen los dos.
- Ningún atleta tiene marca en un ejercicio del catálogo: «Todavía no hay marcas en los ejercicios del catálogo.», aunque haya atletas con ejercicios propios.
- Se abre la dirección de un ejercicio que no está en la lista y se vuelve: el foco va al título de la pantalla.
- La lectura guardada es de otro día (sin señal): los 90 días se cuentan contra la fecha de hoy.

## Fuera de alcance

- **Dejar de consultar al entrar.** Hacen falta los cambios del profe y las marcas de otro celular.
- **% de evolución por ejercicio:** obliga a leer el historial de todos.
- **Abrir a un atleta desde «Por ejercicio»:** cada atleta que se abre gasta lecturas, y un toque accidental también.
- **Buscar u ordenar en «Por ejercicio»:** son unas 30 filas por nombre.
- Un aviso al profe cuando el cupo está por agotarse.
