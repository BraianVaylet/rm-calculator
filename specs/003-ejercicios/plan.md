# Plan 003 — Ejercicios (FE-2: Home · FE-3: Nuevo ejercicio)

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
