# Tareas 009 — Catálogo del profe

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar** por la razón correcta, implementar, verlo pasar. Gate al cerrar cada tarea del plan de acción: `pnpm lint && pnpm typecheck && pnpm test`. Al terminar cada una, quitar sus criterios de `PENDING_CRITERIA` (`src/build/traceability.manual.ts`).

## Restricciones globales

- Textos literales de `spec.md`; voseo.
- Ningún import de `firebase/*` fuera de `src/data/firebase/`.
- Sin transacciones con lectura salvo `AccountRepository.ensureSeeded` y `CatalogRepository.ensureSeeded`.
- Límites solo desde `src/domain/limits.ts`.
- `isAdmin` decide qué se muestra, nunca qué se permite.

## Foco de revisión

1. **El admin sin señal en el primer login** → entra como atleta (`isAdmin: false`) y al volver la señal y reloguear ve sus acciones; la precarga del catálogo no se pierde (T5).
2. **Registrar sin señal en un ejercicio del catálogo que nunca tuvo marcas** → el vínculo y el registro se crean juntos, `value` llega al instante y la Home pasa de "Sin RM" al valor (T3).
3. **El admin borra mientras un atleta tiene el detalle abierto** → aparece el aviso de CAT-A14 sin recargar; si no tenía marcas, el detalle muestra EJE-A20 (T3, T6).
4. **Un atleta abre la URL de edición de un ejercicio del catálogo** → va al detalle, nunca ve el formulario (T6).
5. **"Conservar" sin señal y después editar el nombre** → funciona; el nombre ya no cambia si el admin renombra el del catálogo (T3, T6).

---

### T1 · Reglas R6, R7, R4', R3' — `DATA-8`

**Archivos:** `firestore.rules`, `tests/rules/setup.ts`, `tests/rules/admins.test.ts`, `tests/rules/catalog.test.ts`, `tests/rules/exercises.test.ts`, `tests/rules/users.test.ts`
**Produce:** en `setup.ts`, `ADMIN = 'carla'` con `admins/carla` sembrado, `CATALOG_PATH = 'catalog'`, `validCatalogItem()`, `validOwnExercise()` (la de hoy + `source: 'own'`), `validCatalogLink()`; `validUser()` con `schemaVersion: 2`.

- [ ] Tests `admins`: `get` propio sí; `get` ajeno, `list`, `create` (también de sí mismo), `update`, `delete` no.
- [ ] Tests `catalog`: anónimo ni lee; atleta `get`/`list` sí, `create`/`update` no; admin `create` con `deleted: false` y `createdAt == request.time` sí; `delete` no para nadie; tablas de `name` (60 pasa, 61 y `''` fallan) y `observacion` (500 pasa, 501 falla) desde `LIMITS`; campo extra y `deleted: 'si'` fallan; `createdAt` inmutable en `update`.
- [ ] Tests `exercises`: propio sin `source` falla; vínculo con `name` falla; vínculo a un `catalog/{id}` inexistente falla; vínculo → propio sí; propio → vínculo no; el admin no lee `users/{OWNER}`.
- [ ] Ver fallar; implementar las reglas de `009 tech` §4; ver pasar. Probar 3 mutaciones (sacar `exists()` del vínculo, permitir `delete` en catálogo, `isAdmin` siempre verdadero): cada una tiene que romper un test.

### T2 · Puertos, dominio y fake del catálogo — `DATA-9`

**Archivos:** `src/data/ports.ts`, `src/domain/{models,exercises,errors}.ts` (+ tests), `src/test/memoryRepositories.ts`, `src/test/fakes.ts`, `src/test/contracts/dataContract.ts`
**Produce:**
- `CatalogItem = { id: string; name: string; gimnastico: boolean; observacion: string | null; deleted: boolean }`
- `CatalogInput = { name: string; gimnastico: boolean; observacion: string | null }`
- `interface CatalogRepository { watch(onData: (items: CatalogItem[], meta: SnapshotMeta) => void, onError: ErrorCallback): Unsubscribe; create(input: CatalogInput): Promise<WriteResult<string>>; update(id: string, input: Partial<CatalogInput>): Promise<WriteResult>; remove(id: string): Promise<WriteResult>; ensureSeeded(): Promise<'created' | 'existing'> }`
- `AccountRepository.isAdmin(uid: string): Promise<boolean>`
- `Repositories.catalog: CatalogRepository`
- `slugify(name: string): string` y `AppError('CATALOG_READ_ONLY')` con el texto de `009 tech` §5.

- [ ] Tests de dominio: `slugify` (`'Back SQ'` → `'back-sq'`, `'Press Militar'` → `'press-militar'`, acentos fuera); mensaje literal de `CATALOG_READ_ONLY`.
- [ ] Contrato `runCatalogContract(make)`: `watch` incluye borrados con `deleted: true`; `remove` no borra el ítem; `create` devuelve id y emite; `ensureSeeded` → `created` con los 11 de `DEFAULT_EXERCISES` y ids `slugify`, segunda vez `existing`.
- [ ] Ver fallar; implementar en `MemoryBackend` (con `setAdmin(uid)` para tests); ver pasar.

### T3 · `ExercisesRepository` sobre catálogo + propios — `DATA-10`

**Archivos:** `src/data/ports.ts`, `src/domain/exercises.ts` (+ test), `src/test/memoryRepositories.ts`, `src/test/contracts/dataContract.ts`
**Consume:** T2.
**Produce:** `ExerciseListItem` y `ExerciseDetail` + `{ source: 'own' | 'catalog'; orphaned: boolean }`; `ExercisesRepository.keepOrphan(id: string): Promise<WriteResult>`; `StoredExercise = { id: string; source: 'own'; name: string; gimnastico: boolean; observacion: string | null; dolor: boolean; current: Current | null } | { id: string; source: 'catalog'; current: Current | null }` en `models.ts` (lo que hay bajo `users/{uid}/exercises`); `mergeExercises(catalog: CatalogItem[], stored: StoredExercise[]): ExerciseListItem[]` (puro, algoritmo de `009 tech` §3).

- [ ] Tests de `mergeExercises`: catálogo sin vínculo → `currentRm: null`, `source: 'catalog'`; borrado sin vínculo → no aparece; borrado con vínculo → `orphaned: true`; propio → `source: 'own'`.
- [ ] Contrato extendido: `addEntry` sobre catálogo sin vínculo crea vínculo + registro; `removeEntry` del único registro de un vínculo → no rechaza y el ítem vuelve a sin marca; el mismo caso en propio sigue rechazando `LAST_ENTRY`; `rename`/`updateMeta` sobre catálogo → `CATALOG_READ_ONLY`; `keepOrphan` → `source: 'own'` con nombre, modo, observación y registros; `remove` de vínculo borra marcas y vínculo, el catálogo sigue.
- [ ] Ver fallar; implementar en el fake; ver pasar.

### T4 · Adaptadores Firebase — `DATA-9`, `DATA-10`, `DATA-11`

**Archivos:** `src/data/firebase/{catalogRepository,exercisesRepository,accountRepository,converters,repositories}.ts`, `tests/integration/{catalogRepository,dataContract,exercisesOffline,accountRepository}.test.ts`
**Consume:** T1–T3.

- [ ] Integración: los contratos de T2 y T3 corren contra los emuladores; `ensureSeeded` del catálogo dos veces en paralelo → 11; `isAdmin` → `true` solo con `admins/{uid}`; usuario nuevo → perfil con `schemaVersion: 2` y **ningún** ejercicio (EJE-A1 v2); sin red, `addEntry` sobre catálogo resuelve `value` y sincroniza al volver; el admin renombra y la suscripción de otro usuario emite el nombre nuevo (CAT-A12).
- [ ] Ver fallar; implementar; ver pasar. Mutaciones: crear el vínculo con `update` en vez de `set`; leer el catálogo con `getDocFromServer`: cada una rompe un test.

### T5 · Sesión con `isAdmin` y precarga del catálogo — `DATA-11`

**Archivos:** `src/app/session.tsx` (+ test)
**Produce:** `SessionUser = AuthUser & { alias: string; isAdmin: boolean; roleKnown: boolean }` (`roleKnown` desde `FE-13`).

- [ ] Tests: atleta → `isAdmin: false` y `catalog.ensureSeeded` no se llama; admin → `true` y se llama una vez; `isAdmin` que tarda más que `PROFILE_TIMEOUT_MS` → entra con `false`; `ensureSeeded` que falla no bloquea la entrada.
- [ ] Ver fallar; implementar; ver pasar.

### T6 · Pantallas del atleta — `FE-12`

**Archivos:** `src/pages/{Home,ExerciseDetail,EditExercise}.tsx`, `src/ui/{ExerciseRow,OrphanNotice}.tsx` (+ tests)

- [ ] Tests: CAT-A7 (catálogo y propios en la misma lista); CAT-A8 (sin marcas: texto, "Registrar RM", sin calculadora ni historial); CAT-A10 (borrar el único registro de un vínculo sin el aviso de REG-A14); CAT-A11 (badge "Del profe", sin editar/eliminar, sin "Genera dolor", ruta de edición → detalle); CAT-A14 ("Eliminado por el profe" en la fila; aviso con "Conservar" y "Eliminar" en el detalle); CAT-A15 ("Conservar" llama `keepOrphan` y el aviso desaparece); CAT-A16 (textos de la confirmación, `remove` y vuelve a la Home).
- [ ] Ver fallar; implementar; ver pasar. Verificar con dos sesiones contra emuladores (admin + atleta) a 320 y 360 px, claro y oscuro.

### T7 · Pantallas del admin — `FE-13`

**Archivos:** `src/pages/{NewExercise,EditExercise,ExerciseDetail}.tsx` (+ tests)

- [ ] Tests: CAT-A3 (con `isAdmin`: texto "Lo ven todos los atletas de la app.", sin campos de registro ni "Genera dolor", `catalog.create` y navega al detalle sin esperar `synced`); CAT-A4 (editar sin "Genera dolor", `catalog.update`); CAT-A5 (textos de la confirmación, `catalog.remove`, vuelve a la Home); CAT-A6 (el admin registra marcas con el formulario de siempre); CAT-A1 (un atleta no ve ninguna de estas variantes).
- [ ] Ver fallar; implementar; ver pasar. Verificar en el navegador contra emuladores con `admins/{uid}` sembrado.
