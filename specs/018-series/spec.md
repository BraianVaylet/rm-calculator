# Spec 018 — Series por RM

> **Estado:** lista para implementar (2026-12-22). Pedido de la profe, definido con el autor el 2026-12-22. Decisiones en `DEC-7` (`docs/ACTION_PLAN.md`) y en `docs/BITACORA.md`. El modelo, las reglas y los contratos están en [`tech.md`](tech.md).

## Por qué

- **El RM no alcanza para el día a día.** La profe lo pidió así: «Que haya anotaciones de repes. Ponele en Front: 5 con tanto. Porque a veces no tenemos el RM o estamos aumentando cargas y usamos otro parámetro».
- **Entre un RM y el siguiente pasan semanas.** Lo que el atleta levanta en el medio hoy no queda en ningún lado, o termina en un comentario.
- **Esas series dicen si el RM quedó viejo.** Quien tiene un RM de 100 kg y hace 2 × 100 ya puede más, y la calculadora le sigue dando pesos de menos.

Una **serie** es un par de repeticiones y carga («5 × 80 kg»). No es un RM: no cambia la calculadora, el gráfico ni las estadísticas. En la app se llama «serie» y no «marca», porque «marca» ya es el RM («Mejor marca», «Sin marca»).

## Historias

- **US1** — Como atleta que está subiendo cargas, quiero anotar cuántas repeticiones hice y con cuánto peso, para saber de dónde partir la próxima vez.
- **US2** — Como atleta, quiero que al cargar un RM nuevo la lista empiece de cero, sin perder lo anterior.
- **US3** — Como atleta, quiero ver qué series hice con un RM viejo.
- **US4** — Como atleta, quiero que la app me avise si mis series dicen que mi RM subió.
- **US5** — Como atleta que no sabe su RM, quiero estimarlo para poder empezar a anotar.

## Criterios de aceptación

### Sección «Series»

- **SER-A1** — En el detalle de un ejercicio común (propio, del catálogo o huérfano) con RM vigente, debajo de la calculadora y antes de la observación, hay una sección «Series» plegable, igual a la de «Estimación de RM». Arranca siempre cerrada y no se recuerda entre visitas. Con series cargadas, el encabezado dice cuántas: «Series · 3». En gimnásticos no aparece. _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ El título es «🏋️ Mis Series» («🏋️ Mis Series · 3») y va debajo de las notas (EJE-A19). _(enmienda 2026-12-23, `DEC-10`)_ El emoji pasa a un ícono y debajo del título, visible también cerrada, dice "Cada serie te acerca a tu próximo RM. Anotá repeticiones y carga."
- **SER-A2** — Sin RM no se cargan series y la sección no se muestra. Quien no sabe su RM tiene la «Estimación de RM» en la misma pantalla (EST-A1): al guardar el primero, estimado o no, aparece la sección.
- **SER-A3** — Abierta, la sección tiene los campos «Repeticiones» (entero, placeholder «Ej: 5») y «Carga (kg)» (acepta coma o punto, placeholder «Ej: 80»), los dos obligatorios, y el botón «Agregar serie». Errores bajo el campo: «Ingresá un número entero mayor a 0», «Ingresá un número mayor a 0» o «Valor fuera de rango» (hasta 1000 en los dos). La fecha es la de hoy, en hora local, y no se pregunta.
- **SER-A4** — Al agregar, la serie aparece primera en la lista, los campos quedan vacíos, el foco vuelve a «Repeticiones» y se anuncia «Serie agregada.». Cada fila muestra «5 × 80 kg» y la fecha (dd/mm/aaaa). Se pueden cargar dos iguales el mismo día.
- **SER-A5** — Una serie se borra, no se edita. El tacho («Borrar serie de 5 × 80 kg») pide confirmación: «¿Borrar esta serie?» / «Se borra la serie de 5 × 80 kg del 22/12/2026.» / «Borrar».
- **SER-A6** — Cada RM admite hasta 20 series. Con 20, en lugar del formulario dice «Llegaste a las 20 series de este RM. Borrá una para agregar otra.».

### Un RM nuevo empieza de cero

- **SER-A7** — Las series son del RM vigente al cargarlas. Cuando otro RM pasa a ser el vigente, la sección queda vacía y lista para cargar, y las anteriores se ven en el historial. Un RM con fecha más vieja que la del vigente no cambia nada (REG-A7). Si se borra el vigente, vuelve el anterior con sus series.

### Historial

- **SER-A8** — En el historial, el RM que tiene series dice cuántas («1 serie», «3 series») y lleva un chevron. Al tocarlo se despliegan debajo, de la más nueva a la más vieja, sin tacho; al tocarlo de nuevo se cierran. Vale también para el vigente. Un RM sin series no se puede tocar.
- **SER-A9** — La calculadora usa siempre el RM vigente: el historial deja de elegir la base. En lugar de «Tocá uno para usarlo de base» dice «Tocá un RM para ver sus series», y solo si alguno tiene.
- **SER-A10** — Borrar un RM borra sus series, y la confirmación lo dice: «Se borra el registro de 100 kg del 22/12/2026 y sus 3 series.» («y su serie» si es una). Vale en el detalle y en «Editar ejercicio». Editar un RM no toca sus series.

### Tu RM estimado subió

- **SER-A11** — Si alguna serie del RM vigente, de hasta 10 repeticiones, da un RM estimado (EST-A3) que lo supera en 0,5 kg o más, la sección «Series» lo muestra también estando cerrada: «Tu RM estimado subió a 102,86 kg por tu serie de 2 × 100 kg.», con el botón «Guardar como RM». Si son varias, vale la que da más. Al agregar la serie que lo dispara, además se anuncia.
- **SER-A12** — «Guardar como RM» abre el formulario de registro como en EST-A5: RM estimado, fecha de hoy y comentario «Estimado con 100 kg × 2 reps», todo editable. No guarda nada solo. El aviso se va al guardar un RM que lo alcanza o al borrar la serie.

  Con un RM vigente de 100 kg: 5 × 80 → 90,01, 3 × 90 → 95,3 y 1 × 100,4 → 100,4, sin aviso. 1 × 100,5 → 100,5 y 2 × 100 → 102,86, con aviso. 20 × 60 → sin aviso.

### Costo y compatibilidad

- **SER-A13** — Las series se guardan dentro de su RM, sin documentos nuevos: abrir un ejercicio lee lo mismo con series que sin ellas, y reabrirlo sin cambios no vuelve a leerlas (LEC-A9).
- **SER-A14** — Los RM cargados antes de esta versión se ven y se usan como siempre, y se les pueden agregar series si son el vigente. Editar un RM desde una versión anterior de la app no borra sus series.
- **SER-A15** — Lo impone el servidor: solo el dueño agrega o borra series, de a una, dentro de los límites de SER-A3 y SER-A6.

## Edge cases

- **RM guardado desde la estimación:** 5 × 60 kg da 67,51. Si después se carga la serie 5 × 60, no hay aviso: el estimado es el mismo. Si al guardar se redondeó a 67,5, tampoco: no llega a 0,5 kg de diferencia.
- **Se corrige el RM vigente** (100 → 110): conserva sus series y el aviso se recalcula.
- **El ejercicio pasa a gimnástico:** la sección y las series del historial dejan de verse. No se borran: vuelven si se cambia el modo otra vez (EJE-A16).
- **El RM estimado supera los 1000 kg:** sin aviso.
- **Dos dispositivos agregan una serie a la vez:** quedan las dos.
- **Otro dispositivo borró el RM** mientras se cargaba la serie: el servidor la rechaza y se ve el aviso de siempre (`SYNC_FAILED`).
- **Doble toque en «Agregar serie»:** agrega una sola.

## Fuera de alcance

- **Editar una serie, elegir su fecha o ponerle un comentario.**
- **Series en gimnásticos,** por ejemplo dominadas con lastre.
- **Agregar o borrar series de un RM que ya no es el vigente.** Se van con su RM.
- **Usar una serie o un RM viejo como base de la calculadora.**
- **Un gráfico de series** y su evolución entre un RM y otro.
- **Que el profe las vea en «Atletas».** Ya viajan en la lectura que hace al abrir a un atleta: sumarlo después no cuesta lecturas.
- **Garantizar la carga sin señal.** El autor no la pide. Las series usan la misma escritura que los RM, así que en la práctica también quedan guardadas y se sincronizan después; bloquearla llevaría más código.
