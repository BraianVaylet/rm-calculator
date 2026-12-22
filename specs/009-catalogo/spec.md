# Spec 009 — Catálogo del profe

> **Estado:** lista para planificar (`DEC-5`, 2026-12-13). Decisiones en `docs/BITACORA.md` (`DEC-4`). Enmienda la spec 003 (precarga) y la constitución (v3, Art. IV.2).

## Por qué

En un box el profe arma la lista de ejercicios que se trabajan. Hoy cada atleta arranca con 11 ejercicios propios precargados y, si el profe suma uno nuevo, cada uno tiene que crearlo a mano, con nombres distintos ("Back Squat", "back sq", "Sentadilla"). Con un catálogo que mantiene el profe, todos ven los mismos ejercicios con el mismo nombre, y cada atleta solo carga sus marcas.

## Conceptos

- **Admin (profe):** cuenta marcada como administradora **fuera de la app**, desde la consola. Desde la app nadie se vuelve admin ni deja de serlo.
- **Catálogo:** los ejercicios que crea el admin. Los ve toda cuenta con sesión. Solo el admin los crea, edita y borra.
- **Ejercicio del catálogo:** nombre, modo (común o gimnástico) y observación los define el admin. Cada atleta guarda ahí **sus** marcas, que solo ve él.
- **Ejercicio propio:** el que crea un atleta para sí (spec 003). Solo lo ve su dueño, que lo edita y lo borra.
- **Ejercicio huérfano:** uno del catálogo que el admin borró y en el que el atleta tenía marcas.

## User stories

- **US1** — Como profe, quiero cargar los ejercicios del box una vez, para que todos mis atletas los tengan.
- **US2** — Como profe, quiero corregir un nombre o el modo de un ejercicio y que todos vean el cambio.
- **US3** — Como profe, quiero sacar un ejercicio que ya no se usa sin borrarle las marcas a nadie.
- **US4** — Como atleta, quiero encontrar los ejercicios del box ya cargados y solo registrar mis marcas.
- **US5** — Como atleta, quiero seguir creando ejercicios míos que nadie más ve.
- **US6** — Como atleta, si el profe borra un ejercicio donde tengo marcas, quiero decidir si me lo quedo.

## Criterios de aceptación

### Admin

- **CAT-A1** — El rol de admin no se puede obtener ni quitar desde la app. Una cuenta común no ve ninguna acción de admin.
- **CAT-A2** — La primera vez que entra el admin y el catálogo no tiene los ejercicios base, se cargan los 11 de EJE-A1 (Back SQ, Front SQ, Snatch, Clean, Split Jerk, DL, Push Press, Press Militar, Floor Press, Hip Thrust, Thruster), comunes, sin observación y **sin marcas**. Ocurre una sola vez, aunque haya doble login o dos dispositivos.
- **CAT-A3** — Para el admin, "Nuevo ejercicio" crea en el catálogo. Debajo del título: "Lo ven todos los atletas de la app.". Campos: Nombre (EJE-A9), casilla "Ejercicio gimnástico" (EJE-A9) y "Observación (opcional)" (máx. 500). Sin campos de registro ni "Genera dolor". Botón "Guardar ejercicio". Al guardar navega al detalle, también sin señal. Enmienda MEJ-A5 (2026-12-17): con la casilla "Ejercicio público" desmarcada, crea un ejercicio propio del admin con el formulario del atleta.
- **CAT-A4** — El admin edita un ejercicio del catálogo con las cards de EJE-A13 (nombre) y EJE-A14 sin la casilla "Genera dolor". Cambiar el modo no toca las marcas de nadie (EJE-A16).
- **CAT-A5** — El admin borra un ejercicio del catálogo desde el detalle o desde editar. Confirmación: "¿Eliminar «{nombre}» para todos?" / "Deja de aparecer para todos los atletas. Quien tenga marcas cargadas va a poder conservarlas." / "Eliminar". Al confirmar vuelve a la Home sin el ejercicio.
- **CAT-A6** — El admin registra sus propias marcas en los ejercicios del catálogo igual que cualquier atleta (CAT-A9, A10). No ve las marcas de otros.

### Atleta

- **CAT-A7** — La Home muestra en una sola lista los ejercicios del catálogo y los propios, con el orden y el buscador de la spec 003.
- **CAT-A8** — En un ejercicio del catálogo sin marcas del atleta, la fila de la Home dice "Sin RM" ("Sin marca" en gimnásticos). El detalle no muestra calculadora ni historial: muestra "Todavía no registraste tu RM en este ejercicio." ("…tu marca…" en gimnásticos), el botón "Registrar RM" ("Registrar marca") de REG-A10 y la sección de estimación abierta (spec 010). _(enmienda 2026-12-22, spec 015)_ El formulario de registro arranca abierto (USO-A12).
- **CAT-A9** — Registrar, editar y borrar marcas propias en un ejercicio del catálogo funciona como en la spec 004, también sin señal. Como no tiene pantalla de edición (CAT-A11), editar y borrar se hace desde el historial del detalle: cada registro suma "Editar registro del {fecha}" y "Borrar registro del {fecha}" (decisión de `FE-12`, ver bitácora).
- **CAT-A10** — En un ejercicio del catálogo **sí** se puede borrar el único registro (REG-A14 vale solo para ejercicios propios): el ejercicio sigue en la lista y vuelve a "Sin RM".
- **CAT-A11** — En el detalle de un ejercicio del catálogo, el atleta ve el badge "Recomendado" (enmienda MEJ-A2, 2026-12-17; antes "Del profe") y la observación del admin si hay (caja de EJE-A19), pero no las acciones editar ni eliminar ni la caja "Genera dolor". Entrar a `/exercises/:id/edit` de un ejercicio del catálogo lleva al detalle.
- **CAT-A12** — Lo que cambia el admin (nombre, modo, observación, alta) aparece en todas las cuentas sin que el atleta haga nada: con señal, al instante; sin señal, al volver.

### Ejercicio borrado por el admin

- **CAT-A13** — Si el atleta no tenía marcas, el ejercicio deja de aparecer.
- **CAT-A14** — Si tenía marcas, el ejercicio sigue en la Home con "Eliminado por el profe" en lugar de la fecha. En el detalle, arriba, un aviso "El profe eliminó este ejercicio" / "Tus marcas siguen guardadas. Podés conservarlo como ejercicio tuyo o eliminarlo." con los botones "Conservar" y "Eliminar". Mientras no elija, la calculadora y el historial funcionan igual.
- **CAT-A15** — "Conservar" lo convierte en ejercicio propio con el mismo nombre, modo, observación y todas sus marcas. Desde ahí se edita y se borra como cualquier propio, sin aviso. Funciona sin señal.
- **CAT-A16** — "Eliminar" pide confirmación: "¿Eliminar «{nombre}»?" / "Se borran tus marcas de este ejercicio. No se puede deshacer." / "Eliminar". Al confirmar vuelve a la Home sin el ejercicio.

### Seguridad

- **CAT-A17** — Solo el admin escribe el catálogo; toda cuenta con sesión lo lee; sin sesión no se lee nada. Las marcas de cada atleta siguen siendo solo suyas, también para el admin. Se rechaza aunque se salteen las pantallas.
- **CAT-A18** — Un ejercicio del catálogo con nombre u observación fuera de los límites de spec 000 §4 se rechaza aunque se salteen las pantallas.

## Edge cases

- El admin renombra un ejercicio mientras un atleta lo tiene abierto → el título cambia en el lugar; lo que el atleta estaba tipeando no se pierde.
- El admin cambia el modo a gimnástico → las marcas en kg de los atletas se ven como en EJE-A16; la calculadora desaparece.
- El admin borra un ejercicio mientras un atleta registra una marca sin señal → al sincronizar, el atleta ve el aviso de CAT-A14.
- Un atleta borra la única marca de un ejercicio que el admin ya había borrado → el ejercicio deja de aparecer (CAT-A13).
- Un ejercicio propio y uno del catálogo con el mismo nombre → son dos ejercicios distintos y se listan los dos.
- La cuenta del admin se elimina (spec 002) → el catálogo queda como está; otra cuenta marcada como admin lo sigue manteniendo.
- Sin señal en el primer login del admin → la carga de CAT-A2 se completa sola en un login posterior con señal.

## Fuera de alcance

- Más de un box o catálogos por grupo.
- Que un atleta proponga ejercicios al catálogo.
- Restaurar un ejercicio borrado del catálogo desde la app.
- Que el profe vea las marcas de sus atletas.
- Gestionar admins desde la app.
