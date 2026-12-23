# Spec técnica 004 — Registros

## 1. Dominio

```
EntryInput = { rmKg?: number|null, reps?: number|null, date: 'YYYY-MM-DD', comment?: string }
EntryData  = { rmKg: number|null, reps: number|null, date, comment: string|null }
Current    = { rmKg, reps, date }

sortEntries(entries)    // date desc; a igual date, createdAt desc
pickCurrent(entries)    // primero de sortEntries → Current | null (lista vacía → null)

buildEntry(gimnastico, input):
  comment = input.comment no vacío ? input.comment : null
  si gimnastico → { rmKg: null, reps: input.reps ?? null, date, comment }
  si input.rmKg == null → AppError VALIDATION { rmKg: ['Ingresá un número mayor a 0'] }
  → { rmKg: input.rmKg, reps: null, date, comment }

canRemoveEntry(count) = count > 1
LAST_ENTRY_MESSAGE = 'Es el único registro del ejercicio. Si querés sacarlo, eliminá el ejercicio completo.'
```

### Parseo de formularios

```
entryFormToInput(gimnastico, values{rm, reps, date, comment}) → EntryInputData:
  n(s) = s.trim() == '' ? null : Number(s.trim().replace(',', '.'))   // ilegible → NaN
  gimnastico: { rmKg: null, reps: n(reps), date, comment }             // reps vacías → null
  común:      { rmKg: n(rm) ?? NaN, reps: null, date, comment }        // RM vacío → NaN
```

El `NaN` lo rechaza el esquema con el mensaje del campo («Ingresá un número mayor a 0» / «Ingresá un número entero mayor a 0»), así un envío informa **todos** los errores juntos (RM y fecha, por ejemplo). Reemplaza a `parseRm`/`parseReps`/`buildEntryPayload`, que cortaban en el primer error (003 plan FE-4, decisión 7).

Esquema `entryInputSchema`: `rmKg` y `reps` opcionales/nullable (la obligatoriedad la decide `buildEntry` según el modo); límites de 000 §4.

## 2. Operaciones y mantenimiento de `current`

| Operación | Pasos |
| --- | --- |
| `addEntry(id, input)` | Leer ejercicio (modo) y registros → `buildEntry` → nuevo `current = pickCurrent(registros + nuevo)` → **lote**: crear Entry + actualizar `current`/`updatedAt` |
| `updateEntry(id, entryId, input)` | Leer → `buildEntry` → recalcular `current` con el registro modificado (conserva su `createdAt`) → lote: actualizar Entry + Exercise |
| `removeEntry(id, entryId)` | Leer registros → si `!canRemoveEntry(count)` → rechazar `LAST_ENTRY` sin escribir nada → recalcular `current` sin el registro → lote: borrar Entry + actualizar Exercise |

- Las escrituras son **lotes atómicos sin transacción con lectura**, para que funcionen sin conexión (spec 006).
- Las lecturas previas usan el servidor si hay red y **caen a la caché local** ante error de red.
- Un `createdAt` asignado por el servidor que todavía no llegó (escritura pendiente) se trata como "ahora" para ordenar.
- Conflicto entre dispositivos editando el mismo registro sin señal: gana el último en llegar (last-write-wins).

## 3. Reglas de autorización (R5)

_(enmienda 2026-12-22, spec 018, implementa `DATA-24`)_ Se suma `series`, opcional y ausente en el alta. Modificar cambia los campos del registro o las series, nunca las dos cosas: `018 tech` §2.

Entry: campos exactamente `{rmKg, reps, date, comment, createdAt}`; `rmKg` null o número `0 < x ≤ 1000`; `reps` null o entero `1..1000`; `comment` null o string ≤ 300; `date` string con regex `^\d{4}-\d{2}-\d{2}$` **y** reconstrucción año/mes/día para rechazar fechas inexistentes; `createdAt` = hora del servidor al crear, inmutable al modificar. Ambos `rmKg` y `reps` null es válido en reglas (el modo lo valida el dominio).

> Si el lenguaje de reglas de la plataforma no permite verificar fechas inexistentes, caer a rangos mes 01–12 / día 01–31, documentar el hueco en el plan (solo afecta datos propios) y dejar el test marcado como falla esperada.

## 4. Estado de UI en el detalle

_(enmienda 2026-12-22, spec 018, implementa `FE-50`)_ `baseId` se retira: `base = entries[0]`, sin «Histórico».

- `baseId` (registro elegido) en estado local; `base = entries.find(baseId) ?? entries[0]`.
- `isCurrent = base.id == entries[0].id` → badge "Vigente" / "Histórico" en la card de base (spec 005).
- Tras `addEntry`, `baseId = id devuelto`.
- Guardado con guarda de doble toque (ref síncrono).

## 5. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| REG-A4, A16 | Unit (esquemas) + reglas | `rmKg`: 0 ✗, -1 ✗, 0.5 ✓, 72.5 ✓, 1000 ✓, 1000.01 ✗; `reps`: 0 ✗, 1 ✓, 1000 ✓, 1001 ✗, 2.5 ✗; comentario 300 ✓ / 301 ✗; fechas `2024-02-29` ✓, `2026-02-28` ✓, `2026-02-29` ✗, `2026-13-01` ✗, `2026-1-01` ✗, `hola` ✗ |
| REG-A5 | Unit | `buildEntry(true, {rmKg:50, reps:10})` → `{rmKg:null, reps:10}`; `comment:''` → `null`; común sin rmKg → `VALIDATION` |
| REG-A6 | Unit | `pickCurrent([])` → null; marzo gana a enero; misma fecha → `createdAt` mayor |
| REG-A7 | Integración | Fecha más vieja no cambia `current`; mover la vigente al pasado recalcula; borrar la vigente recalcula |
| REG-A9, A10 | Componente | Tocar registro cambia base; guardar nuevo lo selecciona |
| REG-A13 | Componente | Texto de confirmación con valor y fecha |
| REG-A14 | Unit + integración + componente | `canRemoveEntry(1)` false / `(2)` true; `removeEntry` del único rechaza `LAST_ENTRY` sin borrar; UI muestra el mensaje |
| Parseo | Unit | `entryFormToInput`: `'72,5'` → 72.5; RM vacío → error junto con la fecha; reps `'2.5'` → error de entero. `entryToFormValues`: 1000 → `'1000'` (sin separador de miles) |
