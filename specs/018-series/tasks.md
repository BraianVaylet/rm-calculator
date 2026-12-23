# Tareas 018 — Series por RM

Pares test → implementación. El detalle de cada tarea está en `docs/ACTION_PLAN.md`, fase 8.

## PR A — Dominio, reglas y datos (sin cambios visibles)

1. `DOM-19` · test: límites, esquema con sus textos, `risenEstimate` con los valores de SER-A12, orden y textos → `series.ts`, `limits.ts`, `schemas.ts`, `commands.ts`.
2. `DATA-24` · test de reglas: agregar y borrar de a una, 20 ✓ / 21 ✗, forma, reemplazo, serie y RM juntos, otro usuario, anónimo, edición desde una versión anterior → `firestore.rules`, `firestore.indexes.json`.
3. `DATA-25` · test: contrato en memoria y en el emulador, con y sin copias; dos clientes a la vez; reabrir sin leer; copia vieja sin `series` → `ports.ts`, `converters.ts`, `exercisesRepository.ts`, `localSnapshot.ts`, `trackWrites.ts`, `memoryRepositories.ts`.

## PR B — Pantallas

4. `FE-49` · test: plegado, errores, foco, anuncio, borrado, tope, doble toque; sin RM no hay sección → `SeriesSection.tsx`, `SeriesList.tsx`, `RmEstimate.tsx`, `ExerciseDetail.tsx`.
5. `FE-50` · test: desplegar, fila sin series, la base no cambia, texto de borrado en detalle y edición → `HistoryRow.tsx`, `ExerciseDetail.tsx`, `useEntryEditor.ts`.
6. `FE-51` · test: aviso con la sección cerrada, formulario precargado, cuándo se va → `SeriesSection.tsx`, `ExerciseDetail.tsx`.
7. `SEC-7` · revisión de seguridad y `aikido:scan`.
8. `TEST-5` · E2E del ejemplo del autor y trazabilidad sin pendientes.

Sin test previo (Art. VIII.4): los estilos de `design-system/` y `app.css`.
