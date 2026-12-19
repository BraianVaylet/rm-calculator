# Tareas 014 — Buscar y abrir atletas en «Estadísticas»

> Pares test → implementación del [`plan.md`](plan.md). En cada paso se escribe el test, se lo **ve fallar**, se implementa y se lo ve pasar. Gate: `pnpm lint && pnpm typecheck && pnpm test`. Los criterios ATL salen de `PENDING_CRITERIA` (`src/build/traceability.manual.ts`) cuando el primer test los nombra: ese mismo commit borra su entrada.

## Restricciones globales

- Sin dependencias nuevas ni cambios en `firestore.rules`. Solo clases `bv-*` existentes; nada de CSS nuevo.
- `firebase/*` solo en `src/data/firebase/athletesRepository.ts`.
- Textos literales de la spec, con voseo. Fechas `dd/mm/aaaa` con `formatDate`.
- Mínimo táctil de 44 px. Probado a 320 y 360 px, en claro y oscuro.
- TDD con la skill `tdd`. Los `describe`/`it`, los comentarios y los commits van en español, y cada `it` nombra su criterio (`ATL-A2: …`).
- Commits en Conventional Commits en español y con el ID de la tarea, como `feat(estadísticas): … (FE-30)`.

## Foco de revisión

1. **Volver de un atleta:** la búsqueda sigue, no se vuelve a llamar a `list` y el foco queda en la fila (T3: espía y `toHaveFocus`).
2. **Entrar directo a `?vista=atletas&atleta=x`:** «Todos los atletas» no saca de la app con `navigate(-1)`, sino que reemplaza por la lista (T3).
3. **Sin señal:** el profe ve el mensaje de `NETWORK`, no «Todavía ningún atleta registró marcas.» (T2: emulador sin red; T3: fake que rechaza).
4. **Un atleta (no admin) con `?vista=atletas`:** ve «Mías» y no se llama a `list` (T3).
5. **`sortAthletes` no muta** el arreglo que recibe, porque viene del estado de React (T1).

---

### Task 0: Specs, trazabilidad y plan de acción (hecha por el controlador)

**Archivos:**
- `specs/014-atletas-buscador/*`
- `specs/012-profe-y-arranque/spec.md`: enmienda de MEJ-A10.
- `specs/README.md`: índice y prefijo `ATL`.
- `src/build/traceability.ts`: `'ATL'`.
- `src/build/traceability.manual.ts`: en `PENDING_CRITERIA`, ATL-A1..A3 → `DOM-15` y ATL-A4..A6 → `FE-30`.
- `src/build/traceability.repo.test.ts`: «quince specs».
- `docs/ACTION_PLAN.md`: bloque J.

### Task 1 (`DOM-15`): Resumen con fecha y cuenta, filtro y orden

**Archivos:** `src/domain/athletes.ts` + test, `src/domain/exercises.ts` + test, `src/build/traceability.manual.ts`.

**Produce:** `AthleteSummary` con `lastMarkDate` y `exerciseCount`, más `filterAthletes`, `AthleteSort`, `ATHLETE_SORTS`, `parseAthleteSort`, `sortAthletes` (plan, decisiones 1 y 2) y `matchesQuery`.

- [ ] **Tests de `listActiveAthletes` (ATL-A1).** Los que ya existen comparan con `{ uid, alias }`: se actualizan con los dos campos nuevos. Se agregan:
  - Un atleta con un ejercicio propio vigente `2026-11-01` y un vínculo vigente `2026-12-01` → `lastMarkDate: '2026-12-01'` y `exerciseCount: 2`.
  - Un gimnástico con `current.reps: null` no suma a la cuenta ni a la fecha.
- [ ] **Tests de `matchesQuery` y `filterAthletes` (ATL-A2):**
  - `matchesQuery('Ana', 'ána')` → `true`; `matchesQuery('Beto', 'an')` → `false`; con texto vacío o solo espacios → `true`.
  - `filterAthletes` con «bet» deja solo a Beto.
- [ ] **Tests de `sortAthletes` y `parseAthleteSort` (ATL-A3):**
  - `recent`: `2026-12-01` antes de `2026-11-01`, y en la misma fecha desempata por alias.
  - `name`: «Ángel» antes de «Beto».
  - El arreglo de entrada queda igual.
  - `parseAthleteSort(null)` y `parseAthleteSort('x')` → `'recent'`; `parseAthleteSort('name')` → `'name'`.
  - `ATHLETE_SORTS` → `[{ value: 'recent', label: 'Recientes' }, { value: 'name', label: 'A–Z' }]`.
- [ ] Verlos fallar e implementar. Los tests de `filterByQuery` siguen en verde.
- [ ] Borrar ATL-A1..A3 de `PENDING_CRITERIA`.
- [ ] Gate y commit `feat(dominio): atletas con última marca, búsqueda y orden (DOM-15)`.

### Task 2 (`DATA-16`): Sin señal, `NETWORK`

**Archivos:** `src/data/firebase/athletesRepository.ts`, `tests/integration/athletesRepository.test.ts`.

**Consume:** `AthleteSummary` (Task 1). **Produce:** `list` y `load` que rechazan con `AppError('NETWORK')` sin red.

- [ ] **Test de integración (ATL-A6):** con `disableNetwork(services.db)` después de un `list` exitoso (así la caché tiene datos), `list(profe)` y `load(ana)` rechazan con un `AppError` de código `NETWORK`. Al final, `enableNetwork`.
- [ ] **Test de integración (ATL-A1):** el test MEJ-A13 que ya existe compara también `lastMarkDate` y `exerciseCount`.
- [ ] Verlos fallar y cambiar `getDocs` por `getDocsFromServer` en `list`, en `load` y en `catalogItems` (plan, decisión 3).
- [ ] Gate y commit `fix(datos): sin señal «Atletas» avisa en lugar de mostrar la caché (DATA-16)`.

### Task 3 (`FE-30`): Lista buscable y vista del atleta

**Archivos:**
- `src/pages/Stats.tsx`
- `src/pages/StatsAthletes.tsx` (nuevo)
- `src/pages/StatsAthletes.test.tsx`
- `src/ui/AthleteRow.tsx` (nuevo)
- `src/hooks/useAthleteSort.ts` (nuevo)
- `src/app/storage.ts`
- `src/build/traceability.manual.ts`

**Consume:** Task 1 (`filterAthletes`, `sortAthletes`, `ATHLETE_SORTS`, `parseAthleteSort`) y los hooks `useAthletes` y `useAthleteExercises`, que ya existen.

- [ ] **Tests.** Se adaptan los de MEJ-A10/A12/A13 que eligen con el `<select>`: ahora tocan la fila. `renderStats` acepta `initialEntries`. «Hoy» sigue fijo en 16/12/2026. En la semilla, Beto tiene `2026-12-01` y Ana `2026-11-20`.
  - **ATL-A1:** filas «Beto» y «Ana» en ese orden, con «Última marca 01/12/2026» y «1 ejercicio», y «Última marca 20/11/2026» y «2 ejercicios».
  - **ATL-A2:** «bet» deja solo a «Beto». «Borrar búsqueda» vacía el campo y le devuelve el foco. «zz» muestra «No hay atletas que coincidan con «zz».», y «Limpiar búsqueda» vuelve a mostrar todos.
  - **ATL-A3:** «A–Z» pone primero a «Ana». Al desmontar y volver a montar, sigue «A–Z» (`bv-athletes-sort`).
  - **ATL-A4:** con «an» en el buscador, tocar «Ana» muestra un `h2` «Ana» y sus tarjetas (MEJ-A10). «Todos los atletas» vuelve con «an» en el buscador y el foco en la fila de Ana, y `list` se llamó 1 vez.
  - **ATL-A5:** con `initialEntries` en `/estadisticas?vista=atletas&atleta=ana`, se ve Ana. Con `atleta=carla`, se ve «Este atleta no tiene marcas.» y no se llamó a `load`. Desde ahí, «Todos los atletas» muestra la lista. Con un `load` que devuelve `[]`, se ve el mismo texto.
  - **ATL-A6:** esqueletos en la lista y en el atleta. `Alert` con el mensaje de `NETWORK` si `list` o `load` rechazan con `AppError('NETWORK')`.
  - **MEJ-A9:** un atleta en `/estadisticas?vista=atletas` ve «Mías» y no se llamó a `list`.
- [ ] Verlos fallar e implementar según el plan (decisiones 4 a 7).
- [ ] Borrar ATL-A4..A6 de `PENDING_CRITERIA`.
- [ ] Gate y commit `feat(estadísticas): lista de atletas con buscador, orden y vista propia (FE-30)`.

### Task 4 (`SEC-4`): Revisión y verificación (controlador)

- [ ] Probar en el navegador integrado con `scripts/seed-emulator.mjs`, a 360 px en claro y a 320 px en oscuro, emulando celular: buscar, ordenar, abrir, el atrás del navegador y entrar por la dirección. Sin errores en la consola.
- [ ] `/security-review` y `aikido:scan` sobre `athletesRepository.ts`, `StatsAthletes.tsx` y `AthleteRow.tsx`. El `uid` de la URL solo se usa para buscar en la lista ya cargada y en `load`, que las reglas restringen al admin.
- [ ] `/cerrar-tarea` de DOM-15, DATA-16, FE-30 y SEC-4. El deploy (solo hosting) se suma a `REL-3`.
