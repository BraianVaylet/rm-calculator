# Tech 018 — Series por RM

> Modelo, reglas, contratos y costo de [`spec.md`](spec.md).

## 1. Modelo

```
users/{uid}/exercises/{id}/entries/{entryId}
  rmKg, reps, date, comment, createdAt        sin cambios
  + series?: { id, reps, kg, date }[]         opcional; hasta 20
```

- **Dentro del RM y no en documentos propios.** El historial ya se lee entero al abrir un ejercicio, así que las series llegan sin lecturas nuevas, se borran con su RM y no hay que tocar el borrado de ejercicios ni el de la cuenta.
- **No van en el ejercicio** (`current`): cada alta, edición o borrado de un RM reescribe `current` completo, y una versión anterior de la app borraría las series.
- **`series` no existe hasta la primera.** Los RM guardados siguen siendo válidos: no hay migración.
- **`id`** lo genera el cliente (20 letras o números, como los de Firestore). Sin él, `arrayUnion` descartaría una serie igual a otra del mismo día.
- **El orden del array es el de carga.** No hace falta una hora por serie (Firestore no admite `serverTimestamp` dentro de un array).
- **Tope de 20** (decisión del autor): Firestore cobra por documento y no por tamaño, pero el documento se descarga entero. 20 series pesan unos 1,3 KB en la copia del dispositivo.
- **`series` queda fuera de los índices automáticos** (`fieldOverrides` en `firestore.indexes.json`): nadie consulta por ese campo y cada elemento ocuparía lugar en el índice.

## 2. Reglas (R5)

- **Alta:** como hoy, sin `series`.
- **Modificación:** una de dos, nunca juntas.
  - **El registro:** cambian solo `rmKg`, `reps`, `date` o `comment`, con sus límites. `series` queda igual. Es lo que hace una versión anterior de la app.
  - **Las series:** cambia solo `series`, y agrega una válida o saca una.

Las reglas no pueden recorrer un array. Alcanza con validar la que se agrega:

```
function seriesOf(data) { return data.get('series', []); }

function validSerie(serie) {
  return exactly(serie, ['id', 'reps', 'kg', 'date'])
    && serie.id is string && serie.id.matches('^[A-Za-z0-9]{20}$')
    && serie.reps != null && validReps(serie.reps)
    && serie.kg != null && validRmKg(serie.kg)
    && validDate(serie.date);
}

function addsOneSerie(before, after) {
  let added = after.removeAll(before);
  return after.size() <= 20 && after.size() == before.size() + 1
    && after.hasAll(before) && added.size() == 1 && validSerie(added[0]);
}

function removesOneSerie(before, after) {
  return after.size() == before.size() - 1 && before.hasAll(after);
}
```

**Probado en el emulador el 2026-12-22** con una prueba descartable de 20 casos: primera serie sin el campo, dos iguales, límites, forma, dos a la vez, reemplazo, la que pasa el tope, borrado, serie junto con `rmKg`, otro usuario y edición desde una versión anterior. Ninguna regla nueva lee documentos: no suma costo.

## 3. Límites

`LIMITS.series = { perRm: 20, estimateReps: 10 }` en `src/domain/limits.ts`. `reps` y `kg` usan los de `reps` y `rmKg`. Se suma `MIN_ESTIMATE_RISE_KG = 0.5`, el paso del redondeo «Aproximado» (CAL-A5): menos que eso no cambia lo que se carga en la barra.

El corte en 10 repeticiones es a propósito menor que el de la calculadora de estimación (20): ahí el atleta la pide, y acá la app opina sola. Con muchas repeticiones la fórmula exagera: 20 × 60 kg daría 127,17 kg.

## 4. Dominio (`src/domain/series.ts`, puro)

```ts
export type Serie = { id: string; reps: number; kg: number; date: IsoDate };
/** Un RM con lo que se cargó mientras era el vigente. */
export type RmWithSeries = RmEntry & { series: Serie[] };

export function newestFirst(series: readonly Serie[]): Serie[];
export function canAddSerie(count: number): boolean;
export function serieText(serie: Pick<Serie, 'reps' | 'kg'>): string;      // «5 × 80 kg»
export function seriesCountText(count: number): string;                    // «1 serie», «3 series»
/** El mejor estimado de las series si supera al RM (SER-A11); si no, `null`. */
export function risenEstimate(rmKg: number | null, series: readonly Serie[]): { rmKg: number; serie: Serie } | null;
```

- `risenEstimate` usa `estimateRm` y compara ya redondeado a 2 decimales. Empate → la más nueva.
- `RmEntry` no cambia: el gráfico, las estadísticas y «Atletas» siguen igual. `RmWithSeries` lo usan solo el detalle y su copia local.
- Esquema `serieInputSchema` en `schemas.ts`, con los textos de SER-A3, y `prepareSerie` en `commands.ts`.

## 5. Puerto y adaptador

```ts
// ExerciseDetail
entries: RmWithSeries[];

// ExercisesRepository
addSerie(id: string, entryId: string, input: SerieInput): Promise<WriteResult<string>>;
removeSerie(id: string, entryId: string, serie: Serie): Promise<WriteResult>;
```

- **Un lote:** `arrayUnion` / `arrayRemove` en el RM y `updatedAt` en el ejercicio. Lo segundo es lo que avisa a los otros dispositivos que su copia quedó vieja (LEC-A9).
- **Sin lectura previa,** a diferencia de `addEntry`: `current` no cambia. El tope y la vigencia los mira la pantalla, y el tope también las reglas.
- `arrayUnion` y no reescribir la lista: dos dispositivos que agregan a la vez no se pisan.
- `trackWrites` cuenta las dos como cualquier otra escritura.

## 6. Copia en el dispositivo

La copia del historial y la del detalle guardadas por una versión anterior no traen `series`. **Se descartan si a algún RM le falta el campo** y se leen de nuevo, una vez por ejercicio. No se cambia el prefijo `rmdq:v2:`: eso borraría también el catálogo, el acceso y la lectura del día de «Atletas».

## 7. Costo

Estimado, sin medir en producción. Supone 3 series por ingreso y un historial de 10 RM. Por ingreso: 10 lecturas por releer ese historial una vez, más 2 por serie (el RM y el ejercicio, al confirmarse).

| Ingresos por día | Lecturas sin series (v3) | Lecturas con series | Escrituras de series |
|---|---|---|---|
| 60 | ~2.800 | ~3.700 (7 %) | ~360 (2 %) |
| 176 | ~8.300 | ~11.100 (22 %) | ~1.060 (5 %) |
| 500 | ~23.000 | ~31.000 (62 %) | ~3.000 (15 %) |

Incluye «Atletas» una vez por día. Los porcentajes son sobre el plan Spark: 50.000 lecturas y 20.000 escrituras por día.

**Alternativa descartada, un documento por serie:** con 30 series acumuladas por RM serían ~46.000 lecturas a 500 ingresos (92 %), y crecen con el uso.

## 8. Tests

| Criterio | Nivel | Caso |
| --- | --- | --- |
| SER-A3, A6, A15 | Unit + reglas | Tablas de límites desde `limits.ts`: permitido y denegado; 20 ✓ / 21 ✗; de a una; otro usuario y anónimo |
| SER-A11, A12 | Unit | Los valores de referencia de la spec; empate; > 1000; sin series; `rmKg` nulo |
| SER-A4, A5, A7, A13, A14 | Integración (contrato, con y sin copias) | Agregar, dos iguales, borrar, dos clientes a la vez, RM nuevo, borrar el vigente, copia vieja sin `series`, reabrir sin leer |
| SER-A14 | Reglas | Modificar solo los campos del registro conserva `series` |
| SER-A1..A6 | Componente | `SeriesSection`: plegado, errores, foco, anuncio, borrado, tope, doble toque |
| SER-A2 | Componente | Sin RM no hay sección; al guardar el primero, aparece |
| SER-A8..A10 | Componente | Historial: despliega, no elige base; texto de borrado en detalle y edición |
| SER-A11, A12 | Componente | Aviso con la sección cerrada; formulario precargado; se va al guardar o borrar |
| Camino completo | E2E | El ejemplo del autor: RM 100, tres series, aviso, RM 110, lista vacía, historial con las tres |
