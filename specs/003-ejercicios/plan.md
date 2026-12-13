# Plan 003 — Ejercicios (FE-2: Home · FE-3: Nuevo ejercicio · FE-4: Detalle)

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md) sobre lo que ya existe: `ExercisesRepository.watchList` (DATA-6), `ExerciseRow`, `EmptyState`, `Skeleton`, `ButtonLink` (UI-2) y la sesión con alias (FE-1). Tareas en [`tasks.md`](tasks.md). Este plan cubre `FE-2`; FE-3..FE-5 suman su sección cuando arranquen.

**Objetivo:** abrir la app y ver la lista de ejercicios con su marca vigente en un vistazo, o la salida para cargar el primero.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III).

## Decisiones

1. **`useExercises(uid): { items: ExerciseListItem[] | undefined; error: AppError | null }`.** Se suscribe a `watchList` del repositorio del uid y se desuscribe al desmontar. `undefined` = todavía no llegó el primer snapshot (tech §6). El estado queda atado al uid: si cambia, vuelve a `undefined` y se resuscribe, así nunca se ven los ejercicios de otra cuenta.
2. **Un error no borra la lista.** `onError` guarda el `AppError` y conserva el último `items`. Si el error llega antes de cualquier dato, la Home muestra solo el banner (sin skeletons eternos). El texto es el del catálogo (`error.message`), regla 10.
3. **El orden lo da el repositorio** (`sortByName` en el adaptador, EJE-A4, ya probado en DATA-6). La Home no reordena.
4. **El saludo usa `session.user.alias`.** La sesión ya resuelve el alias provisorio cuando el perfil no existe o tarda (FE-1, `PROFILE_TIMEOUT_MS`). Eyebrow `caption` en `ink-muted` sobre `h1` `title-xl` (design-system/01-paginas.md).
5. **Lista semántica:** `<ul>` con `bv-stack--tight` (`space-2.5`) y una `ExerciseRow` por `<li>`. El lector de pantalla anuncia «lista, N elementos».
6. **CTA flotante fijo, no sticky.** `.bv-cta-bar` del bundle es `sticky`: con dos o tres ejercicios quedaría a mitad de pantalla, y EJE-A8 pide «fijo abajo». `app.css` suma el modificador `bv-cta-bar--fixed`: `position: fixed` al pie de la columna de 448 px, padding inferior `space-4 + env(safe-area-inset-bottom)`, botón con `shadow-pop`. El degradado no captura toques (`pointer-events: none`, salvo el botón), así no bloquea la última fila. El `space-28` que el `main` ya reserva (112 px) cubre los 80 px del CTA.
7. **El CTA solo aparece con datos** (tech §6). Cargando: skeletons. Vacío: el botón del `EmptyState`, así no hay dos «Nuevo ejercicio».
8. **Skeletons:** tres de 81 px con el radio de la fila, dentro de un contenedor `aria-busy="true"`. Tech §6 decía 76, pero la fila del design-system mide 81 (1 + 16 + 25,5 + 19,5 + 16 + 1): con 76 la lista salta 15 px al llegar los datos. Se corrigen tech §6 y `01-paginas.md`.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/hooks/useExercises.ts` | Suscripción a `watchList` atada al uid |
| `src/pages/Home.tsx` | Estados de tech §6: skeletons, banner, vacío, lista + CTA |
| `src/styles/app.css` | Reset de la `<ul>` y `bv-cta-bar--fixed` |
| `src/app/router.tsx`, `src/pages/placeholders.tsx` | `/` pasa a la Home real; se borra `HomePlaceholder` |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Mobile-first, una mano | CTA al pie, alcanzable con el pulgar; filas y botón ≥ 44 px; probado a 320 y 360 px |
| Offline-first | `watchList` emite desde la caché local: la lista aparece sin red |
| Tokens / CSS propio | Solo `var(--token)` y clases `bv-*` |
| Dependencias mínimas | Ninguna nueva |
| Dark mode | Verificado en claro y oscuro |
| TDD | Cada tarea: test que falla → código |
| Idioma | Textos literales de spec 003, voseo |

## Criterio → test

| Criterio | Test |
| --- | --- |
| EJE-A3 | `Home.test`: «Hola, {alias}» y `h1` «Tus ejercicios»; sin perfil → alias provisorio |
| EJE-A4 | `Home.test`: `snatch`, `Back SQ`, `clean` → filas en orden `Back SQ`, `clean`, `snatch` (+ `sortByName` y integración de DATA-6, ya existen) |
| EJE-A5 | `ExerciseRow.test` (ya existe) + `Home.test`: la fila lleva al detalle y muestra «72,5 kg» |
| EJE-A6 | `Home.test`: tres skeletons antes del primer snapshot; error → banner con el mensaje del catálogo y sin skeletons |
| EJE-A7 | `Home.test`: textos literales y un solo link «Nuevo ejercicio» a `/exercises/new` |
| EJE-A8 | `Home.test`: con datos, CTA «Nuevo ejercicio» a `/exercises/new` |
| Suscripción | `useExercises.test`: `undefined` → datos; error conserva la lista; desmontar desuscribe; cambio de uid reinicia |

---

## FE-3 — Nuevo ejercicio (`/exercises/new`)

**Objetivo:** crear un ejercicio con su primera marca en un solo formulario y aterrizar en su detalle al instante, haya señal o no.

### Decisiones

1. **El repositorio es el validador.** `create` ya corre `prepareCreate` (Zod + `buildEntry`) antes de escribir, en el adaptador y en el fake. La pantalla no duplica reglas: arma el input y muestra los `VALIDATION` que vuelven.
2. **`exerciseFormToInput(values): CreateExerciseInput`** (dominio, `src/domain/commands.ts`) traduce el texto del formulario. Para que **todos** los errores salgan en una sola pasada (nombre vacío y RM vacío juntos), el texto numérico vacío o ilegible no se manda como `null` sino como `NaN`, que el esquema rechaza con su mensaje: RM vacío en modo común → «Ingresá un número mayor a 0»; reps ilegibles → «Ingresá un número entero mayor a 0». Reps vacías en gimnástico → `null` (opcional). Acepta coma decimal.
3. **Claves de error:** `name`, `observacion` y `entry.rmKg`, `entry.reps`, `entry.date`, `entry.comment` (prefijo de DATA-6). `EntryFields` recibe los errores ya sin prefijo, así sirve igual para FE-4.
4. **`EntryFields`** (`src/ui/EntryFields.tsx`): controlado, `{ gimnastico, values: EntryFormValues, errors, onChange(patch) }`. Común: «RM (kg)», `inputMode="decimal"`, placeholder «Ej: 100». Gimnástico: «Máximo de repeticiones (opcional)», `inputMode="numeric"`, «Ej: 12». «Fecha» `type="date"`, hoy local por defecto. «Comentario (opcional)», `maxLength` 300, «Ej: con cinturón, sin dolor de hombro…». Cambiar de modo no borra lo tipeado en el otro campo (se descarta al guardar, REG-A5).
5. **`useAction<K>()`** generaliza `useAuthAction` (que queda como `useAction<'email' | 'google'>`): un envío a la vez con ref síncrono, `busy`, `error`, `fields`.
6. **Navega sin esperar `synced`.** `create` resuelve con el id local; la pantalla navega a `/exercises/{id}` en el mismo envío. `synced` lo sigue el rastreador de pendientes (DATA-7).
7. **Doble toque → un ejercicio.** El ref de `useAction` cubre dos toques durante el envío. Además, tras crear, la pantalla queda bloqueada hasta desmontarse: la navegación de React Router es una transición y un toque que cae entre el `create` y el cambio de pantalla no debe crear otro.
8. **Formulario:** `noValidate`, nombre con `autoFocus` y `maxLength` 60, observación `textarea` `maxLength` 500, checks con `Check` (`boxed` para gimnástico; `tone="danger"` para dolor, título «Genera dolor», hint «(lesión o molestia)»), submit `primary` `lg` a ancho completo. Foco al primer error con `useFocusFirstInvalid`.
9. **Enter con «siguiente» pasa al campo siguiente** (deuda de FE-1). `advanceOnEnter`, en el `onKeyDown` del form: si el input tiene `enterKeyHint="next"`, Enter enfoca el próximo campo de texto habilitado del form (salta casillas y botones, como el teclado nativo) en vez de enviarlo. Se aplica también a Login y Registro. En Android, la tecla «Siguiente» manda Enter: sin esto, envía el formulario a medio llenar.
10. **«Revisá tu correo» recibe el foco** al aparecer (deuda de FE-1): el título lleva `tabIndex={-1}` y se enfoca al pasar al estado enviado.
11. **Divisor de auth con `font: var(--text-caption)`** en vez de `13px` literal (deuda de FE-1).

### Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/domain/commands.ts` | `exerciseFormToInput` |
| `src/hooks/useAction.ts`, `src/hooks/useAuthAction.ts` | Acción única genérica; la de auth pasa a ser un alias |
| `src/ui/EntryFields.tsx` | Campos del registro (spec 004 REG-A1..A3) |
| `src/ui/advanceOnEnter.ts` | Enter → siguiente campo |
| `src/pages/NewExercise.tsx` | Pantalla EJE-A9..A11 |
| `src/pages/Login.tsx`, `Register.tsx`, `Recover.tsx`, `src/styles/app.css` | Deudas de FE-1 |
| `src/app/router.tsx` | `/exercises/new` pasa a la pantalla real |

### Criterio → test

| Criterio | Test |
| --- | --- |
| EJE-A9 | `NewExercise.test`: labels, placeholders, hints y botón literales; foco en el nombre; fecha = hoy; checkbox gimnástico cambia RM por reps |
| EJE-A10 | `commands.test` (`exerciseFormToInput`) + `NewExercise.test`: nombre y RM vacíos dan los dos errores juntos y foco al nombre; reps `2,5` → entero; reps vacías en gimnástico → crea; RM `1001` → «Valor fuera de rango» |
| EJE-A11 | `NewExercise.test`: navega a `/exercises/{id}`; también sin señal (`synced` pendiente); doble clic → un ejercicio; segundo envío tras crear → nada |
| REG-A1..A3 | `EntryFields.test`: campos por modo, `inputMode`, placeholders, `onChange` |
| Deudas FE-1 | `advanceOnEnter.test` + `Login.test`/`Register.test` (Enter en email no envía y enfoca la contraseña); `Recover.test` (foco en «Revisá tu correo») |

---

## FE-4 — Detalle, calculadora e historial (`/exercises/:id`)

**Objetivo:** abrir un ejercicio, tocar un porcentaje y ver el peso; elegir otra marca del historial como base; registrar una marca nueva. Specs 003 (EJE-A18..A21), 004 (REG-A9, A10) y 005 (CAL-A1..A10). Sin dependencias nuevas.

### Decisiones

1. **`useExercise(uid, id): { detail: ExerciseDetail | null | undefined; error }`.** Mismo patrón que `useExercises`: estado atado a `uid` + `id`, `undefined` hasta el primer snapshot, `null` = no existe (EJE-A20), un error no borra lo que había.
2. **`useRounding(): [RoundOption, (r) => void]`** lee y escribe `bv-round` con `readPref`/`writePref` y `parseRoundOption` (CAL-A5). Valor inválido o sin almacenamiento → 2,5.
3. **`Calculator`** (`src/ui/Calculator.tsx`): estado local `pct` (80) y `custom` (''), redondeo de `useRounding`, todo derivado con `calculate()` (DOM-5). Compone `LoadDial`, `PercentGrid`, `Field` «Porcentaje personalizado» (sufijo `%`, «Ej: 72,5», `inputMode="decimal"`) y `Segmented` «Redondeo (kg)». Sin red ni I/O (CAL-A10). Sección con nombre accesible «Carga calculada».
4. **Base de la calculadora:** `baseId` local; `base = entries.find(baseId) ?? entries[0]`, así una base borrada vuelve sola a la vigente. Badge «Vigente» si `base` es `entries[0]`, si no «Histórico» (CAL-A2, A8).
5. **Base común sin RM** (un registro cargado en modo gimnástico y el ejercicio pasado a común, EJE-A16): la card muestra «— kg» y la calculadora no se muestra. Calcular sobre 0 kg mostraría «0 kg», que es falso.
6. **Registrar nueva marca (REG-A10):** botón `secondary` a ancho completo («Registrar nuevo RM» / «Registrar nueva marca») que despliega una `Card` con `EntryFields` (fecha = hoy) y Cancelar / Guardar. Guardar usa `useAction` (doble toque → un registro), y el id devuelto pasa a ser la base; el formulario se cierra y se resetea. No espera `synced`.
7. **`entryFormToInput(gimnastico, values): EntryInputData`** reemplaza a `buildEntryPayload`: texto → input con `NaN` para lo ilegible o el RM obligatorio vacío, así el repositorio informa **todos** los errores en una pasada (como `exerciseFormToInput`, que pasa a usarla). Se corrige 004 tech §1. Errores sin prefijo (`rmKg`, `reps`, `date`, `comment`).
8. **`EntryFields` suma `lastHint?: 'next' | 'go'`** (deuda de FE-3): en el detalle el comentario es el último campo y Enter guarda.
9. **Borrar desde el detalle (EJE-A18, parte del detalle):** el tacho abre `ConfirmDialog` («¿Eliminar «{nombre}»?» / «Se borra el ejercicio con todo su historial. No se puede deshacer.» / «Eliminar»); al confirmar, `remove` y vuelta a `/` sin esperar `synced`. FE-5 suma el borrado desde editar.
10. **Técnica (EJE-A21):** las diez WebP de `design-system/assets/Exercises/` se copian a `src/assets/exercises/` y se resuelven con `import.meta.glob` (URL con hash, caché larga). `IconButton` «Ver técnica del ejercicio» solo si `techniqueImageFor(name)` da algo; `Modal` «Técnica · {nombre}» con `<img loading="lazy" alt="Demostración de {nombre}">`.
11. **Editar** es un link con aspecto de `IconButton` a `/exercises/{id}/edit` (navegación, no acción).
12. **Estados:** `undefined` → skeletons (título y card de base); `null` → `EmptyState` «No encontramos ese ejercicio» / «Puede que lo hayas eliminado.» / «Ir a mis ejercicios»; error → banner.
13. **Estilos nuevos en `app.css`**, solo con tokens: fila superior del detalle, card de base (cifra `display-lg` como en `Card/preview.html`), caja de observación (`message-square` sobre `surface` con borde `line`), encabezado del historial.

### Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/domain/entries.ts`, `src/domain/commands.ts` | `entryFormToInput` (sale `buildEntryPayload`) |
| `src/hooks/useExercise.ts`, `src/hooks/useRounding.ts` | Suscripción al detalle y preferencia de redondeo |
| `src/ui/Calculator.tsx`, `src/ui/EntryFields.tsx` | Calculadora; `lastHint` |
| `src/ui/techniqueImages.ts`, `src/assets/exercises/*.webp` | Asset de técnica por clave |
| `src/pages/ExerciseDetail.tsx` | Pantalla |
| `src/app/router.tsx`, `src/styles/app.css` | Ruta real y estilos |

### Criterio → test

| Criterio | Test |
| --- | --- |
| EJE-A19 | `ExerciseDetail.test`: link «Ejercicios», acciones, título, badge «Gimnástico», observación y «Genera dolor» |
| EJE-A20 | `ExerciseDetail.test`: `null` → estado vacío literal con link a `/` |
| EJE-A21 | `techniqueImages.test` + `ExerciseDetail.test`: botón solo con imagen; modal con título y `alt` |
| EJE-A18 (detalle) | `ExerciseDetail.test`: confirmar borra y vuelve a `/`; cancelar no borra |
| REG-A9 | `ExerciseDetail.test`: «Historial» + ayuda; vigente con badge; tocar una fila la marca y cambia la base |
| REG-A10 | `ExerciseDetail.test`: registrar → nueva base, form cerrado y vacío; doble toque → un registro; errores juntos |
| CAL-A1 | `ExerciseDetail.test`: gimnástico sin calculadora |
| CAL-A2, A8 | `ExerciseDetail.test`: «RM base»/«Máximo de reps», «Vigente»/«Histórico», valor, fecha, comentario |
| CAL-A3..A7, A9 | `Calculator.test`: 80 % por defecto; chip; % libre válido e inválido («—» y error); chip vacía el libre; «exacto» solo si difiere; nivel con palabra; 80 % de 72,5 → 57,5 (exacto 58) |
| CAL-A5 | `useRounding.test` + `Calculator.test`: persiste y se recupera al remontar; inválido → 2,5 |
| CAL-A10 | Sin I/O: `Calculator` no recibe repositorios |
| Suscripción | `useExercise.test`: `undefined` → detalle; `null`; error conserva; cambio de id reinicia |

## FE-5 — Editar ejercicio (`/exercises/:id/edit`)

**Objetivo:** corregir nombre, modo, observación y dolor; editar, borrar y agregar registros; eliminar el ejercicio. Specs 003 (EJE-A12..A18, A20) y 004 (REG-A11..A15). Sin dependencias nuevas.

### Decisiones

1. **Textos de la spec sobre los de `01-paginas.md`:** «Guardar observación» (no «Guardar») y «Agregar RM» / «Agregar marca» (no «Agregar registro»). La card de metadatos conserva el título del design system, «Observación y dolor», y suma la casilla «Ejercicio gimnástico» que pide EJE-A14.
2. **EJE-A15 por montaje:** los formularios se montan recién con el primer snapshot y toman sus valores en el `useState` inicial; los snapshots siguientes no los tocan. `key={id}` reinicia todo si cambia el ejercicio.
3. **«✓ Guardado» 2 s** (`specs/design-system.md`): el botón cambia su texto por `check` + «Guardado» durante 2 s (`useSavedFlash`, timer limpiado al desmontar). El texto vive en un `aria-live="polite"` dentro del botón para que se anuncie.
4. **`EntryForm` compartido** (`src/ui/EntryForm.tsx`): card con título, `EntryFields` (`lastHint="go"`), Cancelar / Guardar, `useAction`, foco al primer campo al montar y errores sin prefijo. Lo usan registrar (detalle), agregar y editar. `save(input)` decide la operación.
5. **`entryToFormValues(entry)`** precarga la edición: RM con coma y **sin separador de miles** (`formatNumber(1000)` da «1.000», que se guardaría como 1).
6. **Un formulario de registro abierto a la vez** (`editing: entryId | 'new' | null`). Al cerrar, el foco vuelve al lápiz del registro o al botón «Agregar».
7. **Único registro (REG-A14):** subtítulo «El único registro no se puede borrar»; el tacho queda con `aria-disabled` y atenuado, y tocarlo muestra un `Alert` con el mensaje de `LAST_ENTRY`. No llama al repositorio.
8. **Borrar registro (REG-A13):** `ConfirmDialog` «¿Borrar este registro?» / «Se borra el registro de {valor} del {fecha}.» / «Borrar», con el valor según el modo actual («72,5 kg», «12 reps», «— reps»). Tras borrar, el foco va al título del historial.
9. **Eliminar ejercicio:** `Card` danger «Eliminar ejercicio» con «Se borra «{nombre}» con todo su historial. No se puede deshacer.» y `Button` danger. La confirmación y la salida a `/` (EJE-A18) se extraen del detalle a `useRemoveExercise`, que comparten las dos pantallas.
10. **Estados** como el detalle: skeletons, `EmptyState` EJE-A20, banner. El link de arriba es «Volver al ejercicio» → `/exercises/{id}`.
11. **Se corrige 004 tech §5**, que todavía pedía tests de `parseRm`/`parseReps` (salieron en FE-4).

### Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/domain/entries.ts` | `entryToFormValues` |
| `src/hooks/useSavedFlash.ts`, `src/hooks/useRemoveExercise.ts` | «✓ Guardado» 2 s; borrar y salir |
| `src/ui/EntryForm.tsx` | Formulario de registro en card |
| `src/pages/EditExercise.tsx` | Pantalla |
| `src/pages/ExerciseDetail.tsx` | Usa `EntryForm` y `useRemoveExercise` |
| `src/app/router.tsx`, `src/styles/app.css` | Ruta real y estilos |

### Criterio → test

| Criterio | Test |
| --- | --- |
| EJE-A12 | `EditExercise.test`: link a `/exercises/{id}`, título |
| EJE-A13 | `EditExercise.test`: renombra; «✓ Guardado» y vuelve a «Guardar nombre» a los 2 s; nombre vacío → error bajo el campo |
| EJE-A14, A16 | `EditExercise.test`: guarda los tres juntos; observación vacía → `null`; cambiar el modo no toca registros |
| EJE-A15 | `EditExercise.test`: un snapshot remoto posterior no pisa lo tipeado |
| EJE-A17, A18 | `EditExercise.test`: zona de peligro con texto literal; confirmar borra y vuelve a `/` |
| EJE-A20 | `EditExercise.test`: `null` → estado vacío |
| REG-A11 | `EditExercise.test`: título por modo; acciones con la fecha en el nombre |
| REG-A12 | `EditExercise.test`: editar precarga (1000 → «1000», 72.5 → «72,5»); guardar actualiza; cancelar no |
| REG-A13 | `EditExercise.test`: confirmación con valor y fecha; borrar |
| REG-A14 | `EditExercise.test`: con uno, subtítulo, tacho atenuado y mensaje sin llamar al repositorio |
| REG-A15 | `EditExercise.test`: «Agregar RM» / «Agregar marca» agrega |
| `entryToFormValues` | `entries.test` |
| `useSavedFlash` | `useSavedFlash.test` con timers falsos |
