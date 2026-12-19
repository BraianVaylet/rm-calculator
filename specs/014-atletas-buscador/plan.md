# Plan 014 — Buscar y abrir atletas en «Estadísticas»

> Implementa [`spec.md`](spec.md). Tareas `DOM-15`, `DATA-16`, `FE-30` y `SEC-4` en `docs/ACTION_PLAN.md`, bloque J. Enmienda MEJ-A10 (012).

## Punto de partida

DOM-14, DATA-15 y FE-28 (plan 012, decisión 9) dejaron lista la lectura acotada:
- `listActiveAthletes(sources): AthleteSummary[]` en `src/domain/athletes.ts`. `AthleteSummary` es `{ uid, alias }` y las fuentes ya traen el `current` de cada ejercicio.
- `AthletesRepository.list(adminUid)` lee `users`, el collection group de `exercises` y `catalog`. `load(uid)` lee los registros de un solo atleta y devuelve `AthleteExercise[]`, vacío si no hay.
- `useAthletes(adminUid)` trae la lista. `useAthleteExercises(uid)` pide cada atleta una vez mientras `AthletesStats` está montado.
- `AthletesStats` (en `src/pages/Stats.tsx`) muestra un `<select>`, el período y `AthleteExerciseCard`.

Este cambio es de UX: no hay reglas, esquema ni lecturas nuevas. La lista cuesta lo mismo (~2.200 lecturas con 200 atletas) y cada atleta unas 140.

## Decisiones

1. **El resumen suma dos campos.** Salen de las fuentes que `listActiveAthletes` ya recibe, así que ni el adaptador ni el fake cambian para producirlos.

   ```ts
   export type AthleteSummary = {
     uid: string;
     alias: string;
     /** Fecha más nueva entre las marcas vigentes en su modo (ATL-A1). */
     lastMarkDate: IsoDate;
     /** Ejercicios con marca vigente en su modo (ATL-A1). */
     exerciseCount: number;
   };
   ```

2. **Búsqueda y orden en el dominio** (`src/domain/athletes.ts`):
   - `filterAthletes(items, query)` usa `matchesQuery(text: string, query: string): boolean`, nuevo y exportado de `src/domain/exercises.ts`. `filterByQuery` pasa a usarlo y su comportamiento no cambia.
   - `type AthleteSort = 'recent' | 'name'` y `ATHLETE_SORTS: readonly { value: AthleteSort; label: string }[]`, con «Recientes» y «A–Z» en ese orden para el `Segmented`.
   - `parseAthleteSort(value: string | null): AthleteSort`, que devuelve `'recent'` por defecto.
   - `sortAthletes(items, sort)`. En `'recent'` ordena por `lastMarkDate` desc y desempata por alias. Los alias se comparan con `localeCompare(…, 'es')`. No muta su argumento.

3. **Sin señal se lee del servidor.** `list` y `load` usan `getDocsFromServer`. Sin red rechazan con `unavailable`, que `mapFirestoreError` convierte en `NETWORK` (ATL-A6). Es el único cambio en el adaptador. El fake no simula red para atletas y no cambia.

4. **Navegación con parámetros de búsqueda**, sin ruta nueva. `StatsContent` usa `useSearchParams`:
   - La vista es `athletes` si `user.isAdmin && params.get('vista') === 'atletas'`. El `Segmented` escribe `vista` con `replace` y lo borra en «Mías».
   - `atleta={uid}` se abre con `navigate({ search }, { state: { fromList: true } })`, que es un push.
   - «Todos los atletas» hace `navigate(-1)` si `location.state?.fromList`. Si no, navega con `replace` a `?vista=atletas`.

5. **`AthletesStats` no se desmonta al cambiar `atleta`.** Ahí viven `useAthletes`, `useAthleteExercises`, la búsqueda (`useState`), el orden y el período. Muestra la lista o la vista según el parámetro. El alias del título sale de la lista: un `uid` que no está en ella muestra «Este atleta no tiene marcas.» sin llamar a `load`. Un `load` que devuelve `[]` muestra lo mismo. Al volver, un `useEffect` enfoca la fila del último atleta abierto (`ref` por uid, guardado al tocar) y llama a `scrollIntoView({ block: 'center' })`.

6. **Archivos:**
   - `AthletesStats` y `AthleteExerciseCard` salen de `Stats.tsx` a `src/pages/StatsAthletes.tsx`.
   - La fila es `src/ui/AthleteRow.tsx`: `Link` con `bv-row`, igual que `EvolutionRow`. Lleva `bv-row__name` (alias), `bv-row__meta` («Última marca …» y, en otra línea, «{n} ejercicios») y el chevron. Usa `forwardRef` o el `ref` como prop de React 19.
   - El buscador repite el marcado de la Home (`bv-list-tools`, `bv-search`, `bv-empty`). El orden es un `Segmented` con la etiqueta «Orden», `full`. No hay CSS nuevo.

7. **El orden se recuerda** en `useAthleteSort()` (`src/hooks/useAthleteSort.ts`, como `useSort`) con `writePref('bv-athletes-sort', …)`. `PrefKey` suma la clave. No lleva el prefijo `rmdq:v1:`, así que el cierre de sesión no la borra.

## Verificación constitucional

- **Capas:** `firebase/*` solo en `athletesRepository.ts`. La UI conoce el puerto y el dominio.
- **Offline-first:** no hay escrituras. Leer del servidor (decisión 3) es a propósito: es una consulta del profe, no algo que se use entre series.
- **Reglas:** no cambian. El permitido y el denegado ya tienen test (`tests/rules/adminRead.test.ts`).
- **Dependencias y CSS:** ninguna dependencia nueva (Art. III). Solo clases `bv-*` existentes.
- **Táctil:** filas `bv-row` (≥ 44 px), `Segmented` y botones. Probado a 320 y 360 px, en claro y oscuro.
- **Textos:** los de la spec, con voseo. Las fechas con `formatDate` y los números con `es-AR`.

## Criterio → test

| Criterio | Test |
| --- | --- |
| ATL-A1 | `src/domain/athletes.test.ts` (`listActiveAthletes` con fecha y cuenta), `src/pages/StatsAthletes.test.tsx` (filas) |
| ATL-A2 | `athletes.test.ts` (`filterAthletes`), `src/domain/exercises.test.ts` (`matchesQuery`), `StatsAthletes.test.tsx` (buscar, borrar, sin coincidencias) |
| ATL-A3 | `athletes.test.ts` (`sortAthletes`, `parseAthleteSort`), `StatsAthletes.test.tsx` (por defecto, recordado) |
| ATL-A4 | `StatsAthletes.test.tsx` (abrir, volver con búsqueda y foco) |
| ATL-A5 | `StatsAthletes.test.tsx` (entrar por la dirección, uid ajeno a la lista, `load` vacío) |
| ATL-A6 | `StatsAthletes.test.tsx` (esqueletos, errores), `tests/integration/athletesRepository.test.ts` (`NETWORK` sin red) |
| MEJ-A10 (enmendado) | los tests de tarjetas de `StatsAthletes.test.tsx`, adaptados a abrir desde la lista |

## Riesgos

- El orden «Recientes» usa la fecha de la marca, no la de la carga. Un atleta que hoy carga una marca vieja no sube. Se acepta: es lo que dice «Última marca».
- Con `getDocsFromServer`, sin señal el profe no ve nada aunque la caché tenga datos. Se acepta: una lista parcial se confunde con la real.
- Entrar directo a un atleta lee la lista entera (~2.200 lecturas) para sacar el alias. Se acepta: así una persona sin marcas no tiene vista, y el caso es raro.
