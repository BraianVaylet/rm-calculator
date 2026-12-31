# Spec 015 — Uso diario: calculadora, registro, inicio y compartir

> **Estado:** lista para implementar (2026-12-22). Pedidos del autor del 2026-12-22, después de un análisis de UX sobre `main`. Decisiones en `DEC-6` (`docs/ACTION_PLAN.md`) y en `docs/BITACORA.md`. Enmienda criterios de 000, 002, 003, 004, 005, 007, 009 y 011: cada uno lleva su nota con fecha.

## Por qué

- **El requisito duro no se cumple.** A 360×640, los seis porcentajes empiezan a los 633 px: hay que desplazarse para verlos. El peso, que es lo que se busca, es la cifra más chica del chip.
- **Registrar cuesta y no confirma.** El botón está a 983 px y guardar no avisa nada. Una marca menor que la mejor baja la base de la calculadora sin decirlo.
- **El inicio mezcla lo propio con lo que nunca se usó,** y su elemento más llamativo es «Nuevo ejercicio», que con el catálogo del profe casi no se usa.
- **Volver borra la búsqueda** y deja la lista arriba de todo.
- **Sumar a alguien es a mano:** el profe dicta la dirección.

La app sigue siendo simple: registra la evolución de los RM. Nada de esta spec agrega datos nuevos ni lecturas a Firestore.

## Criterios de aceptación

### Controles

- **USO-A1** — Todo lo que se toca (botones, links con forma de fila o botón, chips, opciones, casillas) cambia de aspecto mientras está presionado, en claro y oscuro y sin movimiento.
- **USO-A2** — Los campos de texto usan letra de 16 px, para que el iPhone no haga zoom al enfocarlos. El zoom del navegador sigue habilitado.
- **USO-A3** — A 320 y 360 px, todo control mide al menos 44×44 px y las áreas de dos controles vecinos no se superponen.

### Calculadora

- **USO-A4** — A 360×640, al abrir un ejercicio común con marca se ven enteros los seis porcentajes sin desplazarse, también si tiene observación o genera dolor. Orden: card de base, porcentajes, dial, porcentaje personalizado y redondeo. La observación va debajo de la calculadora. _(enmienda 2026-12-22, spec 018, implementa `FE-49`)_ Entre las dos va «Series», plegada (SER-A1). _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ **Orden nuevo:** card de base, «Genera dolor» si corresponde, dial, porcentajes, porcentaje personalizado y redondeo, «Mis notas», «Notas de la profe», «Mis Series», «Estimación de RM» e «Historial». A 360×640 el dial y los seis porcentajes siguen entrando enteros, por encima del botón fijo. Con «Genera dolor» la segunda fila de porcentajes queda en parte debajo del botón y hay que desplazarse.
- **USO-A5** — En cada chip manda el peso: grande y en `ink`, con el porcentaje más chico y en `ink-muted`. A 320 px, un peso de cinco cifras («111,5 kg») entra en una línea sin cortarse.

### Registrar

- **USO-A6** — En un ejercicio con marcas, «Registrar nuevo RM» («Registrar nueva marca» en gimnásticos) queda fijo abajo, a la vista en toda la pantalla. Con el formulario abierto, el botón fijo no está. No tapa el final del contenido.
- **USO-A7** — Al guardar una marca aparece un aviso abajo, durante 6 segundos y anunciado como estado, también sin señal. Compara con la marca anterior por fecha: «Guardado: +2,5 kg contra tu marca anterior.», «Guardado: −12,5 kg contra tu marca anterior.» o «Guardado: igual que tu marca anterior.». En gimnásticos, «reps». Si es la primera: «Guardado. Es tu primera marca.». Si no hay con qué comparar (sin reps): «Guardado.». _(enmienda 2026-12-31, spec 019)_ Si la marca es la mejor, el aviso ofrece compartirla y queda hasta que se responde (COM-A5).
- **USO-A8** — Si la marca vigente es menor que la mejor de la historia _(enmienda 2026-12-22, spec 018: ya no se elige otra base)_, la card de base suma «Mejor marca: 117,5 kg · 03/11/2026» («12 reps» en gimnásticos). La base de la calculadora sigue siendo la vigente (REG-A6).
- **USO-A9** — Cada registro del historial muestra la diferencia con el anterior por fecha: «+2,5 kg», «−5 kg» o «igual». El más viejo, y los que no tienen valor para comparar, no la muestran. No lleva color: el signo dice la dirección.

### Inicio

- **USO-A10** — Primero van los ejercicios con marca y después, bajo el título «Sin marca», los demás. Cada grupo respeta el orden elegido (EJE-A24) y la búsqueda filtra en los dos. Si solo hay un grupo, no se muestra el título. _(enmienda 2026-12-31, spec 019)_ Con el orden «Sin marca» los grupos se invierten y el segundo se titula «Con marca» (COM-A18).
- **USO-A11** — Un ejercicio del catálogo sin marca del atleta, creado después que su cuenta, lleva el tag «Nuevo». Se va al cargar la primera marca, también sin señal. No aparece en ejercicios propios ni eliminados por el profe. Una cuenta recién creada no ve ninguno, y si falta alguna de las dos fechas tampoco se muestra.
- **USO-A12** — Un ejercicio sin marcas abre con el formulario de registro a la vista. «Cancelar» lo cierra y deja el botón «Registrar RM» («Registrar marca»).

### Navegación

- **USO-A13** — El encabezado del inicio tiene el logo con el nombre, instalar (cuando aplica), «Estadísticas» y «Tu cuenta». El color y el tema pasan a la card «Apariencia» de «Tu cuenta».
- **USO-A14** — Las demás pantallas con sesión muestran, en lugar del logo, «‹» y el título de la pantalla, que es su único `h1`, con las acciones de la pantalla a la derecha. «‹» lleva siempre a la pantalla de arriba, no al historial, y su nombre accesible dice a dónde va: «Volver a Ejercicios», «Volver al ejercicio», «Volver a Atletas». Un título largo se corta con puntos suspensivos sin tapar las acciones.
- **USO-A15** — Después de cerrar sesión a propósito, el siguiente ingreso va al inicio. Un link directo abierto sin sesión sigue volviendo a su destino (FUN-A4).
- **USO-A16** — «Nuevo ejercicio» es un botón «+» junto al título «Tus ejercicios», siempre visible, también con una búsqueda sin resultados. El inicio no tiene barra fija abajo. El estado vacío conserva su botón con texto (EJE-A7). _(Enmienda 2026-12-22, `FE-45`: el «+» va relleno con el color de la app, con las esquinas de los demás botones.)_
- **USO-A17** — Al volver al inicio desde un ejercicio, con «‹» o con el atrás del celular, la lista está como se la dejó: la misma búsqueda y la misma posición. También sin señal. La búsqueda se olvida al cerrar la app o la sesión. Las demás pantallas abren arriba.
- **USO-A18** — En «Tu cuenta», «Eliminar cuenta» es un enlace en `danger` al final de la pantalla, con la explicación de CTA-A8 al lado. La confirmación, la reautenticación y el bloqueo con cambios sin sincronizar no cambian (CTA-A5 a A9).

### Compartir la app

- **USO-A19** — Al pegar el link de la app en un chat se ve una vista previa con el nombre, la descripción y el logo. Es la misma para todos los links y no muestra datos de nadie.
- **USO-A20** — En «Tu cuenta», solo el admin ve «Compartir la app». Abre un diálogo con un QR y el botón «Enviar por WhatsApp». Un atleta no ve la opción. Funciona sin señal y no lee Firestore. _(enmienda 2026-12-22, spec 016)_ El QR sigue sin necesitar señal; el código de acceso sí se lee del servidor al abrir el diálogo (ACC-A14). _(enmienda 2026-12-31, spec 019)_ El atleta también la ve, en la card del box, con un aviso previo y sin el código (COM-A1 a A3).
- **USO-A21** — El QR lleva la dirección pública de la app, aunque se la abra desde otra dirección. Va oscuro sobre blanco y con margen, también con tema oscuro, y mide 240 px o más a 320 px de ancho.
- **USO-A22** — «Enviar por WhatsApp» abre WhatsApp con el mensaje escrito; el profe elige a quién y lo envía. El texto es «Sumate a RM DN'T-QT., la app del box para registrar tus RMs y saber cuánto cargar: {dirección}». _(enmienda 2026-12-22, spec 016)_ Con un código de acceso publicado, suma «Código de acceso: {código}» en otra línea; si no se pudo leer, el botón no se ofrece (ACC-A14).

## Edge cases

- Un nombre de 60 caracteres: se corta en el encabezado. Entero se lee en «Editar ejercicio» y en la fila del inicio lo corta como hoy (EJE-A5).
- Dos marcas el mismo día: la anterior es la cargada antes (REG-A6), y la diferencia se calcula contra esa.
- Se guarda una marca con fecha vieja: el aviso compara con la anterior a esa fecha, no con la vigente.
- La mejor marca está repetida: se muestra la fecha de la primera vez.
- Un ejercicio cambia a gimnástico: la mejor marca y las diferencias usan las reps; los registros con kg no cuentan (EJE-A16).
- El servidor rechaza una marca ya confirmada con «Guardado»: aparece el aviso de OFF-A5, como hoy.
- El profe renombra o cambia la observación de un ejercicio viejo: no pasa a ser «Nuevo», porque cuenta la fecha de alta.
- Se abre un ejercicio con un link directo: «‹» lleva al inicio.
- Hay una versión nueva para instalar: su barra va debajo del botón fijo y del aviso «Guardado».

## Fuera de alcance

- Notificaciones, rankings, calculadora de discos y rutinas.
- Un aviso o un filtro de ejercicios nuevos: alcanza con el tag.
- Recordar la búsqueda entre aperturas de la app.
- Que un atleta comparta la app: el link es público, pero la opción suma ruido.
- Enviar el mensaje desde la app: el profe lo envía desde WhatsApp.
