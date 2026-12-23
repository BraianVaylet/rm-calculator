# Spec técnica 011 — Estadísticas

## 1. Dominio (`src/domain/stats.ts`)

```
type Period = '3m' | '6m' | '1y' | 'all'
PERIODS: readonly { value: Period; label: string }[]   // «3 meses», «6 meses», «1 año», «Todo»

periodStart(today: IsoDate, period: Period): IsoDate | null
  'all' → null
  si no → today − N meses calendario; día inexistente → último día del mes (STA-A10)

type Evolution =
  | { status: 'ok'; base: number; current: number; percent: number }   // percent sin redondear
  | { status: 'single' }        // una sola marca con valor
  | { status: 'stale' }         // ≥ 2 marcas, ninguna con fecha ≥ inicio
  | { status: 'none' }          // ninguna marca con valor

evolution(entries: readonly RmEntry[], gimnastico: boolean, start: IsoDate | null): Evolution
  points = progressPoints(entries, gimnastico)          // de chart.ts: orden fecha, createdAt
  0 puntos → none · 1 punto → single
  current = último punto
  start null → base = primer punto
  si no → base = último punto con date < start; si no hay, el primero con date ≥ start
  current.date < start → stale
  percent = (current − base) / base × 100

type StatsRow = { id: string; name: string; gimnastico: boolean; evolution: Evolution }

summarize(rows: readonly StatsRow[]): { rows: StatsRow[]; average: number | null; count: number }
  rows sin 'none'; orden: 'ok' por percent desc, después el resto por nombre (localeCompare es)
  average = media de percent de los 'ok' (null si no hay); count = cantidad de 'ok'

formatPercent(percent: number): string
  redondeo a 1 decimal; > 0 → «+12,5 %»; < 0 → «−3,2 %» (U+2212); 0 (también −0,04 → 0) → «0 %»
```

- Puras, sin `Date.now()`: `today` llega de `todayLocal()` (format.ts) desde la UI.
- `base > 0` siempre (límites de 004: `rmKg > 0`, `reps ≥ 1`).

## 2. Datos (`src/hooks/useStats.ts`)

Sin método nuevo en el puerto. El hook compone lo que ya existe:

```
useStats(uid) → { items: ExerciseListItem[] | undefined;
                  details: Record<id, ExerciseDetail | null> ;   // de los que tienen marca
                  loading: boolean; error: AppError | null }
  1. useExercises(uid) → watchList
  2. por cada item con currentRm o currentReps: exercises(uid).watchDetail(id) (efecto con la lista de ids como clave)
  3. loading = items undefined o falta el primer snapshot de algún detalle
```

- Firestore sirve los `watchDetail` desde la caché sin red (006), así que funciona offline con lo que haya (STA-A9).
- Una lista de N ejercicios con marca abre N suscripciones de detalle mientras la pantalla está montada; se cierran al salir.

## 3. Versión de la app (CTA-A11)

- Fuente única: `version` de `package.json` (arranca en `0.1.0`).
- `vite.config.ts`: `define: { __APP_VERSION__: JSON.stringify(pkg.version) }`; declarado en `src/vite-env.d.ts`. Vitest hereda la config de Vite.
- `src/app/version.ts`: `export const APP_VERSION: string = __APP_VERSION__;` (único lector del global).

## 4. Nombre (APA-A10)

`BRAND.name = 'RM-DQ'` en `src/domain/brand.ts`. De ahí salen el header, el `<title>` (`brandHtml`) y el manifest (`name`, `short_name`). Los SVG del ícono (`public/icons/*`, `design-system/assets/Brand/*`) llevan el nombre en `aria-label` y `<title>`.

## 5. UI

```
/estadisticas → StatsPage (RequireAuth + AppLayout)
  BackLink «Tu cuenta» → /cuenta · h1 title-xl «Estadísticas»
  Alert si error
  section «Evolución» (h2 title-md)
    Segmented label="Período" full, PERIODS
    Card promedio: caption «Promedio», cifra display (tabular-nums), caption «en {n} ejercicio(s)»
    lista de StatsEvolutionRow (Link a /exercises/:id): nombre · % tabular-nums · «{base} → {vigente} kg»
  section «RM por ejercicio» (h2 title-md): ExerciseRow de los items con marca
/cuenta: ButtonLink secondary full «Estadísticas» bajo la card de identidad; al pie, caption «Versión {APP_VERSION}» en ink-muted
```

- CSS en `src/styles/app.css` con tokens (`bv-stats__*`). El % no usa color: el signo dice la dirección (acento solo en selección, regla 7).
- Filas ≥ 44 px. 320 y 360 px.

## 6. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| STA-A1 | Componente | Ruta `/estadisticas` renderiza título y BackLink a `/cuenta` |
| STA-A2 | Componente | Cuatro opciones, «Todo» marcada; cambiar recalcula |
| STA-A3 | Unit | Base = vigente al inicio; sin previa → primera del período; «Todo» → primera; gimnástico usa reps |
| STA-A4 | Unit + componente | `formatPercent` (+, −, 0, redondeo); fila con «100 → 112,5 kg» y link al detalle |
| STA-A5 | Unit + componente | `single` y `stale` con su texto; fuera del promedio |
| STA-A6 | Unit | Orden por % desc y resto por nombre |
| STA-A7 | Unit + componente | Promedio y «en 1 ejercicio» / «en 2 ejercicios»; texto vacío |
| STA-A8 | Componente | Solo con marca, por nombre; texto vacío |
| STA-A9 | Componente | Esqueleto, `Alert` con el error del fake |
| STA-A10 | Unit | 2026-05-31 − 3m → 2026-02-28; 2028-05-31 − 3m → 2028-02-29; 1 año; `all` → null |
| CTA-A11 | Unit + componente | `APP_VERSION` = `package.json`; «Versión 0.1.0» en la cuenta |
| CTA-A12 | Componente | Link «Estadísticas» a `/estadisticas` |
| APA-A10 | Unit | `pwaOptions.manifest.name` y `short_name` = «RM-DQ» |
