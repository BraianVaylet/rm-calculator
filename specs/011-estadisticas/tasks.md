# Tareas 011 — RM-DQ, versión y estadísticas

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar, commit. Gate: `pnpm lint && pnpm typecheck && pnpm test`. Cada criterio sale de `PENDING_CRITERIA` cuando su primer test lo nombra.

## Restricciones globales

- Sin dependencias nuevas. Solo `var(--token)` y clases `bv-*`; nunca hex literales.
- Textos literales de la spec, con voseo. Números con `formatNumber` (es-AR); fechas `dd/mm/aaaa`; «hoy» = `todayLocal()`.
- Ningún import de `firebase/*` fuera de `src/data/firebase/`. Errores siempre `AppError`.
- Mínimo táctil 44 px; probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **Ejercicio con marcas solo fuera del período** → «Sin marcas en el período», no «0 %» (T3: caso `stale`).
2. **Promedio con −0,04 %** → «0 %», nunca «−0 %» ni «+0 %» (T3: `formatPercent(-0.04)`).
3. **Borrar o agregar una marca con la pantalla abierta** → la fila se recalcula sola, sin recargar (T4: el fake emite de nuevo y el hook entrega el detalle nuevo).
4. **Un ejercicio pasa a tener su primera marca** → aparece en las dos secciones sin salir de la pantalla (T4: la lista de ids cambia y se suscribe al nuevo).
5. **Nombres largos a 320 px** → el % no se corta ni se va a otra línea (T5: verificación visual con un nombre de 60 caracteres).

---

### Task 0: Specs, trazabilidad y plan de acción

**Archivos:** `specs/011-estadisticas/*`, `specs/002-cuenta/spec.md`, `specs/007-apariencia-instalable/spec.md`, `specs/README.md` (índice y prefijo `STA`), `src/build/traceability.ts` (`'STA'` en `PREFIXES`), `src/build/traceability.manual.ts` (`PENDING_CRITERIA`: STA-A1..A10 → `DOM-12`/`FE-19`, CTA-A11 → `FE-18`, CTA-A12 → `FE-19`), `docs/ACTION_PLAN.md` (bloque G: `DEC-2`, `FE-18`, `DOM-12`, `FE-19`), `docs/BITACORA.md`.

- [ ] `pnpm test:unit src/build` verde (la trazabilidad acepta los criterios nuevos como pendientes).
- [ ] Commit `docs(spec): spec 011 estadísticas y enmiendas de nombre y versión`.

### Task 1: Nombre «RM-DQ» (DEC-2, APA-A10)

**Archivos:** `src/domain/brand.ts`, `src/build/pwaOptions.test.ts`, `public/icons/{icon,favicon}.svg`, `design-system/assets/Brand/{icon,favicon}.svg`, `design-system/{README.md,manifest.json,tokens.json,api/assets/Brand.md,assets/Brand/README.md,components/Logo/README.md}`, comentarios de `design-system/tokens.css` y `components/bundle.css` → `pnpm sync:ds`.

- [ ] Test en `pwaOptions.test.ts`: `expect(pwaOptions.manifest).toMatchObject({ name: 'RM-DQ', short_name: 'RM-DQ' })` (literal, no `BRAND.name`). Ver fallar.
- [ ] `BRAND.name = 'RM-DQ'`; quitar el comentario de placeholder. Reemplazar «BV Cross» en los archivos de arriba (`tokens.json` regenera `tokens.css` si el script lo hace; si no, editar el comentario en ambos y sincronizar). Ver pasar; `grep -rn "BV Cross" src public design-system` sin resultados fuera de `preview.html`.
- [ ] Commit `feat(marca): la app pasa a llamarse RM-DQ (DEC-2)`.

### Task 2: Versión en «Tu cuenta» (FE-18, CTA-A11)

**Archivos:** `package.json` (`"version": "0.1.0"`), `vite.config.ts` (`define`), `src/vite-env.d.ts` (`declare const __APP_VERSION__: string;`, o en el `.d.ts` de ambiente que ya exista), `src/app/version.ts` (+ `version.test.ts`), `src/pages/Account.tsx` (+ test).
**Produce:** `APP_VERSION: string` desde `src/app/version.ts`.

- [ ] `version.test.ts` — `it('CTA-A11: APP_VERSION es la versión de package.json')`: importa `package.json` con `with { type: 'json' }` y espera `APP_VERSION === pkg.version` y `/^\d+\.\d+\.\d+$/`.
- [ ] `Account.test.tsx` — `it('CTA-A11: muestra la versión de la app al pie')`: `screen.getByText(\`Versión ${APP_VERSION}\`)` visible.
- [ ] Ver fallar; implementar; ver pasar. `pnpm build` y buscar `0.1.0` en `dist/assets/*.js`.
- [ ] Commit `feat(cuenta): versión de la app en Tu cuenta (FE-18)`.

### Task 3: Dominio de estadísticas (DOM-12)

**Archivos:** `src/domain/stats.ts` (+ `stats.test.ts`)
**Consume:** `progressPoints` (`chart.ts`), `formatNumber` (`format.ts`), `RmEntry`, `IsoDate` (`models.ts`).
**Produce:** los tipos y funciones de `tech.md` §1 con esos nombres exactos: `Period`, `PERIODS`, `periodStart`, `Evolution`, `evolution`, `StatsRow`, `summarize`, `formatPercent`.

- [ ] Tests (tablas, `describe('stats (STA-…)')`, helper `entry(date, rmKg, reps = null, createdAt = 0)`):
  - STA-A10: `periodStart('2026-12-16','3m')` = `'2026-09-16'`; `('2026-05-31','3m')` = `'2026-02-28'`; `('2028-05-31','3m')` = `'2028-02-29'`; `('2026-12-16','1y')` = `'2025-12-16'`; `('2026-03-15','6m')` = `'2025-09-15'`; `('2026-12-16','all')` = `null`.
  - STA-A3: marcas 01/01 100, 01/10 110 con inicio 2026-06-16 → `{ status:'ok', base:100, current:110, percent:10 }`; sin marca previa (01/07 100, 01/10 120, inicio 2026-06-16) → base 100, percent 20; `start null` con 01/01 80, 01/06 90, 01/10 100 → base 80, percent 25; gimnástico con `reps` 10 y 12 (y una de kg sin reps en el medio) → base 10, current 12, percent 20.
  - STA-A5: una marca → `single`; 01/01 100, 01/02 110 con inicio 2026-06-16 → `stale`; sin valores → `none`.
  - Mismo día: dos del 01/10 (`createdAt` 1 → 105, 2 → 110) → current 110.
  - STA-A6/A7: `summarize` de [B ok 20, A single, C ok 10, D stale, E none] → orden B, C, A, D (E afuera), `average` 15, `count` 2; sin ningún `ok` → `average null`, `count 0`.
  - STA-A4: `formatPercent(12.46)` = `'+12,5 %'`; `(-3.21)` = `'−3,2 %'`; `(0)` = `'0 %'`; `(-0.04)` = `'0 %'`; `(0.04)` = `'0 %'`; `(100)` = `'+100 %'`.
- [ ] Ver fallar; implementar; ver pasar.
- [ ] Commit `feat(dominio): evolución por período y resumen de estadísticas (DOM-12)`.

### Task 4: `useStats`

**Archivos:** `src/hooks/useStats.ts` (+ `useStats.test.tsx`)
**Consume:** `useExercises` (`src/hooks/useExercises.ts`), `ExercisesRepository.watchDetail`, `useRepositories`.
**Produce:** `useStats(uid: string): { items: ExerciseListItem[] | undefined; details: Readonly<Record<string, ExerciseDetail | null>>; loading: boolean; error: AppError | null }`.

- [ ] Tests con `fakeRepositories` + `renderHook`:
  - con dos ejercicios con marca y uno del catálogo sin marca → `details` tiene los dos con marca y no el tercero; `loading` false al llegar todos.
  - `addEntry` con la pantalla montada → `details[id].entries` crece sin re-montar (Foco 3).
  - el ejercicio del catálogo recibe su primera marca → aparece en `details` (Foco 4).
  - STA-A9: `watchDetail` que llama `onError(new AppError('NETWORK'))` (o el código que use el fake) → `error` es ese `AppError`.
  - al desmontar se cancelan todas las suscripciones (spy sobre el unsubscribe).
- [ ] Ver fallar; implementar: un efecto con clave = ids con marca ordenados y unidos; un `watchDetail` por id; estado por id. Ver pasar.
- [ ] Commit `feat(estadísticas): hook de datos sobre watchList y watchDetail`.

### Task 5: Pantalla y acceso (FE-19)

**Archivos:** `src/pages/Stats.tsx` (+ `Stats.test.tsx`), `src/app/router.tsx` (+ `router.test.tsx` si lista rutas), `src/pages/Account.tsx` (+ test), `src/styles/app.css`, `design-system/01-paginas.md`.
**Consume:** T3, T4, `Segmented`, `ExerciseRow`, `BackLink`, `ButtonLink`, `Skeleton`, `Alert`, `todayLocal`.
**Produce:** `StatsPage()` en `/estadisticas`.

- [ ] Tests de página (render con `RepositoriesProvider` + `SessionProvider` + router; `vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 11, 16))`):
  - STA-A1: `heading` nivel 1 «Estadísticas»; link «Tu cuenta» → `/cuenta`.
  - STA-A2: `radiogroup` «Período» con «3 meses», «6 meses», «1 año», «Todo»; «Todo» checked. Con Back squat 01/01 100 y 01/10 110 → «+10 %»; elegir «3 meses» → «Sin marcas en el período».
  - STA-A4: fila «Back squat» con «+10 %» y «100 → 110 kg», link a `/exercises/{id}`; gimnástico → «10 → 12 reps».
  - STA-A5: ejercicio con una marca → «Una sola marca».
  - STA-A7: «Promedio», «+15 %», «en 2 ejercicios»; con uno solo «en 1 ejercicio»; sin datos → «Todavía no hay marcas para comparar en este período.».
  - STA-A8: sección «RM por ejercicio» con las filas por nombre; sin marcas → «Todavía no registraste ningún RM.».
  - STA-A9: lista que nunca emite → esqueletos (`aria-busy` o el `Skeleton` del proyecto); error del fake → `Alert` con su `message`.
  - CTA-A12 (en `Account.test.tsx`): link «Estadísticas» con `href` `/estadisticas`.
- [ ] Ver fallar; implementar la página (`tech.md` §5), la ruta dentro de `AppLayout` y el link en la cuenta; CSS `bv-stats__*` con tokens. Ver pasar.
- [ ] `design-system/01-paginas.md`: secciones `/cuenta` (agregados) y `/estadisticas`.
- [ ] Navegador (`pnpm emulators` + `pnpm dev`): 320 y 360 px, claro y oscuro, nombre de 60 caracteres (Foco 5), sin errores de consola. Screenshot.
- [ ] Commit `feat(estadísticas): pantalla de estadísticas desde Tu cuenta (FE-19)`.

### Task 6: Cierre

- [ ] Gate completo `pnpm lint && pnpm typecheck && pnpm test`; `PENDING_CRITERIA` vacío; `pnpm trace`.
- [ ] `/cerrar-tarea` para `DEC-2`, `FE-18`, `DOM-12`, `FE-19`.
