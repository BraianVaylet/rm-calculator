# Spec 003 — Ejercicios: lista, alta, edición, borrado y precarga

> **Estado:** lista para planificar. **Enmienda v2** (`DEC-5`, 2026-12-13): la precarga pasa al catálogo del profe (spec 009), se suman buscador y orden en la Home (EJE-A23–A25) y se retiran las imágenes de técnica (EJE-A21, retirado en `FE-10`).

## Por qué

El ejercicio es la unidad central: cada atleta tiene su lista (Back Squat, Snatch, Muscle-up…) con su marca vigente a la vista, y puede anotar observaciones técnicas o si le genera dolor.

## Conceptos

- **Ejercicio común (RM):** se mide por peso máximo en kg y tiene calculadora de cargas (spec 005).
- **Ejercicio gimnástico:** se mide por máximo de repeticiones (opcional); no tiene calculadora.
- **Marca vigente:** el registro de fecha más reciente (spec 004).
- **Observación:** nota libre del ejercicio (técnica, cuidados).
- **Dolor:** marca "genera dolor (lesión o molestia)".

## User stories

- **US1** — Como atleta nuevo, quiero encontrar los ejercicios más comunes ya cargados, para empezar sin tipear. _(Enmienda v2: los carga el profe en el catálogo, spec 009.)_
- **US2** — Como atleta, quiero ver todos mis ejercicios con su marca vigente, para elegir rápido.
- **US3** — Como atleta, quiero crear un ejercicio con su primera marca.
- **US4** — Como atleta, quiero renombrar un ejercicio, cambiar su modo, anotar observaciones y marcar si me genera dolor.
- **US5** — Como atleta, quiero eliminar un ejercicio con todo su historial.
- ~~**US6** — Imagen de la técnica de los ejercicios precargados.~~ _(Retirada en la v2.)_
- **US7** — Como atleta, quiero buscar un ejercicio por nombre y ordenar la lista por nombre, carga o fecha, para encontrarlo rápido entre muchos.

## Criterios de aceptación

### Precarga

- **EJE-A1** _(enmienda v2, implementa `DATA-11`)_ — Una cuenta nueva arranca **sin ejercicios propios** y ve los del catálogo del profe (spec 009), que incluye los 11 base: Back SQ, Front SQ, Snatch, Clean, Split Jerk, DL, Push Press, Press Militar, Floor Press, Hip Thrust, Thruster; comunes y sin marcas. _(Antes: 11 ejercicios propios con un RM inicial de 20 kg.)_
- **EJE-A2** _(enmienda v2)_ — El perfil de la cuenta se crea **una sola vez**, aunque haya doble toque, dos dispositivos o logins repetidos. La carga del catálogo base tiene la misma garantía (CAT-A2).

### Home (`/`)

- **EJE-A3** — Encabezado "Hola, {alias}" + título "Tus ejercicios".
- **EJE-A4** — Lista en orden alfabético sin distinguir mayúsculas ni acentos (`snatch`, `Back SQ`, `clean` → `Back SQ`, `clean`, `snatch`). Es el orden por defecto (EJE-A24). _(enmienda 2026-12-22, spec 015)_ Primero van los que tienen marca (USO-A10).
- **EJE-A5** — Cada ítem muestra: nombre (truncado si es largo); ícono de rayo rojo si genera dolor; ícono de mensaje si tiene observación; debajo "RM del dd/mm/aaaa" (o "Marca del dd/mm/aaaa" en gimnásticos); a la derecha el valor vigente en grande ("72,5 kg" o "12 reps") o "Sin RM" / "Sin marca" si no hay valor; chevron. Tocar el ítem abre el detalle. _(enmienda 2026-12-22, spec 015)_ Suma el tag «Nuevo» (USO-A11). _(enmienda 2026-12-23, `DEC-10`)_ Cada ítem dice de quién es con un tag: «Box» los que cargó la profe, que ven todos los atletas, y «Propio», con el ícono `user`, los que cargó el atleta y ve solo él. El orden es: nombre con los íconos de dolor y observación al lado; fecha; y un renglón solo para los tags («Box» o «Propio», y «Nuevo»), que está en todas las filas.
- **EJE-A6** — Mientras carga: 3 skeletons. Error de carga: banner.
- **EJE-A7** — Sin ejercicios: estado vacío con ícono de barra, "Todavía no cargaste ejercicios", "Registrá tu primer RM para empezar a calcular cargas." y botón "Nuevo ejercicio".
- **EJE-A8** — Con ejercicios: botón flotante "Nuevo ejercicio" fijo abajo. _(enmienda 2026-12-22, spec 015)_ Reemplazado por un «+» junto al título (USO-A16).

### Nuevo ejercicio (`/exercises/new`)

- **EJE-A9** — Campos: Nombre (placeholder "Ej: Clean, Back squat, Muscle-up…", foco automático, máx. 60); casilla "Ejercicio gimnástico" con texto "Sin cálculo de cargas. Registra el máximo de repeticiones (opcional)."; campos de registro (spec 004: RM en kg o repeticiones, fecha = hoy, comentario); "Observación (opcional)" (máx. 500); casilla "Genera dolor (lesión o molestia)"; botón "Guardar ejercicio".
- **EJE-A10** — Validaciones: nombre 1–60 tras recortar espacios ("Ingresá un nombre"); en modo común el RM es obligatorio ("Ingresá un número mayor a 0"); en gimnástico las reps son opcionales pero, si se cargan, enteras > 0 ("Ingresá un número entero mayor a 0"). Límites de spec 004.
- **EJE-A11** — Al guardar navega al detalle del ejercicio nuevo (también sin señal, spec 006). Doble toque crea un solo ejercicio.

### Editar (`/exercises/:id/edit`)

- **EJE-A12** — Link "Volver al ejercicio", título "Editar ejercicio".
- **EJE-A13** — Card "Nombre" con botón "Guardar nombre"; al guardar muestra "✓ Guardado" 2 segundos. Errores bajo el campo.
- **EJE-A14** — Card de metadatos con la casilla "Ejercicio gimnástico", "Observación" (placeholder "Ej: Mantener escápulas activas, cuidar la rodilla derecha…") y "Genera dolor", con botón "Guardar observación" (guarda los tres juntos; "✓ Guardado" 2 s). Observación vacía se guarda como sin observación.
- **EJE-A15** — Los formularios toman los valores la primera vez que llegan los datos; actualizaciones posteriores (p. ej. desde otro dispositivo) **no pisan** lo que el usuario está editando.
- **EJE-A16** — Cambiar el modo (común ↔ gimnástico) **no modifica** los registros existentes: solo cambia cómo se muestran y qué se carga de ahí en adelante.
- **EJE-A17** — Historial editable (spec 004) y, al final, zona de peligro "Eliminar ejercicio" con "Se borra «{nombre}» con todo su historial. No se puede deshacer.".

### Borrar

- **EJE-A18** — Se puede eliminar desde el detalle (ícono tacho) o desde editar. Confirmación: "¿Eliminar «{nombre}»?" / "Se borra el ejercicio con todo su historial. No se puede deshacer." / "Eliminar". Al confirmar vuelve a la Home sin el ejercicio.

### Detalle (cabecera)

- **EJE-A19** _(enmienda v2)_ — Link "Ejercicios"; acciones: editar, eliminar (solo en ejercicios propios, CAT-A11). Título con el nombre; badge "Gimnástico" si corresponde. Si tiene observación, se muestra en una caja con ícono de mensaje, **plegada** por defecto: se ve el encabezado "Observación" con un chevron y tocarlo muestra u oculta el texto; no se recuerda entre visitas _(enmienda 2026-12-16)_. Si genera dolor, caja roja "Genera dolor". El botón "Registrar RM" / "Registrar marca" (o su formulario) va debajo de la calculadora y antes de la estimación (spec 010) y del historial. _(enmienda 2026-12-22, spec 015)_ Se vuelve desde el encabezado, que lleva el nombre como título (USO-A14); los badges pasan a la card de base. La observación va debajo de la calculadora (USO-A4) y el botón de registro queda fijo abajo (USO-A6). _(enmienda 2026-12-23, `DEC-8`, implementa `FE-54`)_ «Observación» se divide en dos secciones plegables, cada una solo si tiene algo escrito: **«🗨️ Mis notas»**, con lo que escribió el atleta (la observación de un ejercicio propio y el comentario del RM vigente, que sale de la card de base), y **«🗨️ Notas de la profe»**, con la observación de un ejercicio del catálogo. Van debajo de la calculadora; en un gimnástico, debajo de la card de base. _(enmienda 2026-12-23, `DEC-10`)_ Los títulos llevan un ícono de la app en lugar del emoji, y debajo una línea que explica la sección, visible también cerrada: "Mis notas" / "Lo que querés recordar la próxima vez que entrenes." y "Notas de la profe" / "Indicaciones de la profe para entrenar mejor este ejercicio."
- **EJE-A20** — Ejercicio inexistente (o eliminado) en detalle o edición: estado vacío "No encontramos ese ejercicio" / "Puede que lo hayas eliminado." / "Ir a mis ejercicios".

### Imagen de técnica

- ~~EJE-A21~~ _(retirado en la v2, `FE-10`)_ — Las imágenes de técnica ya no existen: ningún ejercicio ofrece «Ver técnica del ejercicio».

### Buscar y ordenar (Home) — enmienda v2

- **EJE-A23** — Arriba de la lista, un campo de búsqueda (etiqueta "Buscar ejercicio", placeholder "Buscar…") que filtra al tipear por parte del nombre, sin distinguir mayúsculas ni acentos ("sq" encuentra "Back SQ" y "Front SQ"). Tiene botón para limpiar. La búsqueda no se recuerda al salir de la Home. _(enmienda 2026-12-22, spec 015)_ Se conserva al volver de un ejercicio y se olvida al cerrar la app o la sesión (USO-A17): antes, cada consulta obligaba a buscar de nuevo.
- **EJE-A24** — Junto al buscador, un botón "Ordenar: {criterio}" que abre un menú "Ordenar por" con **Nombre** (por defecto, EJE-A4), **Carga** (RM en kg de mayor a menor; después los gimnásticos por reps de mayor a menor; al final los que no tienen marca) y **Última actualización** (fecha de la marca vigente, de la más nueva a la más vieja; al final los que no tienen marca). Empates, por nombre. La elección se recuerda en el dispositivo. El menú se cierra al elegir, tocando afuera o con Escape. _(enmienda 2026-12-22, spec 015)_ El orden se aplica dentro de cada grupo, con marca y «Sin marca» (USO-A10). _(enmienda 2026-12-31, spec 019)_ Suma «Sin marca», que muestra primero los que no tienen marca (COM-A18).
- **EJE-A25** — Si la búsqueda no encuentra nada: "No hay ejercicios que coincidan con «{búsqueda}»." y un botón "Limpiar búsqueda". El CTA "Nuevo ejercicio" sigue visible. _(enmienda 2026-12-22, spec 015)_ Es el «+» del título (USO-A16).

### Validación profunda

- **EJE-A22** — Los datos fuera de límites se rechazan aunque se salteen las validaciones de pantalla (spec 000, R4).

## Edge cases

- Nombres repetidos: permitidos (son ejercicios distintos).
- Nombre con espacios alrededor: se guarda recortado.
- Ejercicio con muchísimos registros (> 500): el borrado elimina todos.
- Borrar desde el detalle mientras otro dispositivo agrega un registro: no quedan registros huérfanos visibles.

## Fuera de alcance

- Reordenar manualmente, categorías, favoritos.
- Subir imágenes propias.
- Ejercicios compartidos entre atletas, salvo el catálogo del profe (spec 009).
