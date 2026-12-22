# Plan 009 — Catálogo del profe (DATA-8 · DATA-9 · DATA-10 · DATA-11 · FE-12 · FE-13)

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md). Tareas en [`tasks.md`](tasks.md). Se apoya en lo que ya existe: reglas R1–R5 (DATA-3), `ExercisesRepository` offline-first (DATA-6), contrato compartido `runDataContract` (`src/test/contracts/dataContract.ts`), `MemoryBackend` (`src/test/memoryRepositories.ts`), `SessionProvider` (`src/app/session.tsx`) y las pantallas de FE-2..FE-5.

**Objetivo:** el profe mantiene una lista de ejercicios que ven todos; cada atleta registra ahí sus marcas, sigue teniendo ejercicios propios privados y decide qué hacer si el profe borra uno donde tenía datos.

**Arquitectura:** el catálogo es una colección de primer nivel con su propio puerto (`CatalogRepository`). `ExercisesRepository` lo fusiona con los documentos del usuario, así la UI sigue viendo una sola lista y un solo detalle; lo nuevo para la UI son `source`, `orphaned`, `keepOrphan` y `isAdmin` en la sesión. Las reglas, y no la UI, autorizan.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III).

## Decisiones

1. **`Repositories` suma `catalog: CatalogRepository`** (uno para toda la app: el catálogo no depende del uid). `exercises(uid)` recibe el catálogo por composición en `createFirebaseRepositories` y en `fakeRepositories`, así el adaptador de ejercicios no crea una segunda suscripción al catálogo por su cuenta.
2. **`SessionUser` suma `isAdmin: boolean`.** `SessionProvider` llama `account.isAdmin(uid)` en paralelo con `getProfile`, con el mismo tope `PROFILE_TIMEOUT_MS`; si no llega, `false` y se vuelve a pedir en `refresh`. Con `isAdmin`, dispara `catalog.ensureSeeded()` sin esperarlo (como la precarga de cuenta: un fallo se reintenta en el próximo login). Desde `FE-13` suma también `roleKnown: boolean`, para la pantalla que no puede decidir con el `false` provisorio (ver bitácora).
3. **El vínculo se lee del caché igual que hoy** (`read(id)` de `exercisesRepository.ts` con `getDoc`/`getDocs`): sirve sin red y no es una transacción. `read` pasa a devolver también el documento del catálogo cuando `source` es `catalog` o el vínculo no existe.
4. **`ExerciseDetail` de un ejercicio del catálogo sin vínculo** tiene `entries: []` y `createdAt` del catálogo. Hoy la UI supone `entries.length ≥ 1`: FE-12 agrega el estado "sin marcas" (CAT-A8) antes de tocar la calculadora.
5. **`MemoryBackend` modela admins y catálogo** con la misma semántica (borrado lógico, vínculo con el mismo id, `CATALOG_READ_ONLY`) y el contrato compartido corre contra los dos. Lo que el fake no puede probar (reglas, `exists()`, transacción concurrente) va en integración contra emuladores.
6. **Precarga del catálogo con ids deterministas** (`slug`): `slugify(name)` en `src/domain/exercises.ts`, puro y probado (`'Press Militar'` → `'press-militar'`, `'Back SQ'` → `'back-sq'`).
7. **`schemaVersion` 2** en `validNewUser` (reglas) y `ensureSeeded`. No hay migración: los datos de producción se borraron antes de publicar la v2 (DEC-4).
8. **La UI del admin reusa las pantallas** (`NewExercise`, `EditExercise`) con variantes por `isAdmin` / `source`, sin pantallas nuevas: los textos cambian poco y duplicar formularios duplica validaciones.
9. **Rutas:** ninguna nueva. `/exercises/:id/edit` sobre un ejercicio del catálogo y sin `isAdmin` → `<Navigate to="/exercises/:id" replace>` (CAT-A11).

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `firestore.rules`, `tests/rules/{setup,catalog,admins,exercises,users}.test.ts` | R6, R7, R4', R3' |
| `src/domain/models.ts`, `src/domain/exercises.ts` | `CatalogItem`, `source`/`orphaned`, `slugify`, `mergeExercises` |
| `src/domain/errors.ts` | `CATALOG_READ_ONLY` |
| `src/data/ports.ts` | `CatalogRepository`, `isAdmin`, `keepOrphan`, tipos ampliados |
| `src/data/firebase/catalogRepository.ts` | Adaptador del catálogo |
| `src/data/firebase/{exercisesRepository,accountRepository,converters,repositories}.ts` | Fusión, vínculo, perfil v2, composición |
| `src/test/{memoryRepositories,fakes}.ts`, `src/test/contracts/dataContract.ts` | Fake y contrato extendidos |
| `src/app/session.tsx` | `isAdmin` y precarga del catálogo |
| `src/pages/{Home,ExerciseDetail,EditExercise,NewExercise}.tsx`, `src/ui/{ExerciseRow,OrphanNotice}.tsx` | Pantallas |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| IV.1, IV.7 | Deny-by-default; cada regla nueva con test permitido y denegado; mutaciones de reglas |
| IV.2 (v3) | Catálogo: lee toda cuenta, escribe solo quien tiene `admins/{uid}`; el admin no lee datos ajenos (test) |
| IV.3 | Límites del catálogo desde `limits.ts` en Zod y en las tablas de reglas |
| Offline-first | Vínculo, `keepOrphan` y escrituras del admin sin lectura transaccional; prueba sin red |
| Capas | Nada de `firebase/*` fuera de `src/data/firebase/`; la UI solo ve puertos |
| Dependencias | Ninguna nueva |
| TDD | Cada tarea: test que falla → código |
| Idioma | Textos literales de spec 009 |

## Criterio → test

| Criterio | Test |
| --- | --- |
| CAT-A1, A17, A18 | `tests/rules/{admins,catalog}.test.ts` |
| CAT-A2 | `tests/integration/catalogRepository.test.ts` (concurrencia) + `session.test.tsx` (solo el admin la dispara) |
| CAT-A3, A4, A5 | `NewExercise.test.tsx`, `EditExercise.test.tsx` (admin) + contrato |
| CAT-A6, A9 | Contrato (`addEntry` sobre catálogo crea vínculo) + `tests/integration/exercisesOffline.test.ts` |
| CAT-A7, A12 | Contrato (`watchList` fusiona) + integración con dos usuarios |
| CAT-A8, A11 | `ExerciseDetail.test.tsx`, `EditExercise.test.tsx` (atleta) |
| CAT-A10 | Contrato: borrar el último registro de un vínculo |
| CAT-A13, A14, A15, A16 | Contrato + `ExerciseDetail.test.tsx` + `Home.test.tsx` + reglas (vínculo → propio) |
