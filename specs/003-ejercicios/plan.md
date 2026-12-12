# Plan 003 — Ejercicios (FE-2: Home)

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
