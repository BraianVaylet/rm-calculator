# Spec 003 — Ejercicios: lista, alta, edición, borrado y precarga

> **Estado:** lista para planificar.

## Por qué

El ejercicio es la unidad central: cada atleta tiene su lista (Back Squat, Snatch, Muscle-up…) con su marca vigente a la vista, y puede anotar observaciones técnicas o si le genera dolor.

## Conceptos

- **Ejercicio común (RM):** se mide por peso máximo en kg y tiene calculadora de cargas (spec 005).
- **Ejercicio gimnástico:** se mide por máximo de repeticiones (opcional); no tiene calculadora.
- **Marca vigente:** el registro de fecha más reciente (spec 004).
- **Observación:** nota libre del ejercicio (técnica, cuidados).
- **Dolor:** marca "genera dolor (lesión o molestia)".

## User stories

- **US1** — Como atleta nuevo, quiero encontrar los ejercicios más comunes ya cargados, para empezar sin tipear.
- **US2** — Como atleta, quiero ver todos mis ejercicios con su marca vigente, para elegir rápido.
- **US3** — Como atleta, quiero crear un ejercicio con su primera marca.
- **US4** — Como atleta, quiero renombrar un ejercicio, cambiar su modo, anotar observaciones y marcar si me genera dolor.
- **US5** — Como atleta, quiero eliminar un ejercicio con todo su historial.
- **US6** — Como atleta, quiero ver una imagen de la técnica de los ejercicios precargados.

## Criterios de aceptación

### Precarga

- **EJE-A1** — Una cuenta nueva arranca con 11 ejercicios: Back SQ, Front SQ, Snatch, Clean, Split Jerk, DL, Push Press, Press Militar, Floor Press, Hip Thrust, Thruster; cada uno común, con un RM inicial de 20 kg fechado el día del registro (fecha local del dispositivo), sin comentario, observación ni dolor.
- **EJE-A2** — La precarga ocurre **una sola vez** por cuenta, aunque haya doble toque, dos dispositivos o logins repetidos.

### Home (`/`)

- **EJE-A3** — Encabezado "Hola, {alias}" + título "Tus ejercicios".
- **EJE-A4** — Lista en orden alfabético sin distinguir mayúsculas ni acentos (`snatch`, `Back SQ`, `clean` → `Back SQ`, `clean`, `snatch`).
- **EJE-A5** — Cada ítem muestra: nombre (truncado si es largo); ícono de rayo rojo si genera dolor; ícono de mensaje si tiene observación; debajo "RM del dd/mm/aaaa" (o "Marca del dd/mm/aaaa" en gimnásticos); a la derecha el valor vigente en grande ("72,5 kg" o "12 reps") o "Sin RM" / "Sin marca" si no hay valor; chevron. Tocar el ítem abre el detalle.
- **EJE-A6** — Mientras carga: 3 skeletons. Error de carga: banner.
- **EJE-A7** — Sin ejercicios: estado vacío con ícono de barra, "Todavía no cargaste ejercicios", "Registrá tu primer RM para empezar a calcular cargas." y botón "Nuevo ejercicio".
- **EJE-A8** — Con ejercicios: botón flotante "Nuevo ejercicio" fijo abajo.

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

- **EJE-A19** — Link "Ejercicios"; acciones: ver técnica (solo si hay imagen), editar, eliminar. Título con el nombre; badge "Gimnástico" si corresponde. Si tiene observación, se muestra en una caja con ícono de mensaje; si genera dolor, caja roja "Genera dolor".
- **EJE-A20** — Ejercicio inexistente (o eliminado) en detalle o edición: estado vacío "No encontramos ese ejercicio" / "Puede que lo hayas eliminado." / "Ir a mis ejercicios".

### Imagen de técnica

- **EJE-A21** — Los ejercicios cuyo nombre coincide (sin distinguir mayúsculas ni espacios en los extremos) con uno precargado muestran el botón "Ver técnica del ejercicio", que abre un modal "Técnica · {nombre}" con la imagen. Front SQ y Clean comparten imagen. Ejercicios sin imagen no muestran el botón.

### Validación profunda

- **EJE-A22** — Los datos fuera de límites se rechazan aunque se salteen las validaciones de pantalla (spec 000, R4).

## Edge cases

- Nombres repetidos: permitidos (son ejercicios distintos).
- Nombre con espacios alrededor: se guarda recortado.
- Renombrar a un nombre con imagen (p. ej. "snatch") hace aparecer el botón de técnica.
- Ejercicio con muchísimos registros (> 500): el borrado elimina todos.
- Borrar desde el detalle mientras otro dispositivo agrega un registro: no quedan registros huérfanos visibles.

## Fuera de alcance

- Reordenar manualmente, categorías, buscador, favoritos.
- Subir imágenes propias.
- Ejercicios compartidos o plantillas públicas.
