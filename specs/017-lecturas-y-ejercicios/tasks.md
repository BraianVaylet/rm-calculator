# Tareas 017 — Menos lecturas y marcas por ejercicio

Pares test → implementación. El detalle de cada tarea está en `docs/ACTION_PLAN.md`, bloque M.

## PR A — Menos lecturas

1. `DATA-20` · test: mapeo de `resource-exhausted` y mensaje → `errors.ts`, `firestoreErrors.ts`, `000 tech §5`.
2. `DATA-22` · test: copia local (guardar, versión rota, borrado al cerrar sesión) e integración con el emulador (sin cambios, alta, edición, borrado, sin señal, 30 días) → `localSnapshot.ts`, `catalogSource.ts`, `catalogRepository.ts`, `exercisesRepository.ts`, `athletesRepository.ts`.
3. `DATA-23` · test: integración (sin cambios, otro dispositivo, pendiente, desde la caché) → `exercisesRepository.ts`, `localSnapshot.ts`.

## PR B — Por ejercicio

4. `DOM-18` · test: tablas de `summarizeByExercise` e `isStaleMark` → `athletes.ts`, `ports.ts`, `athletesRepository.ts`, `localSnapshot.ts`.
5. `FE-38` · test: selector, direcciones, foco, sin lecturas nuevas, solo admin → `Stats.tsx`, `StatsAthletes.tsx`, `StatsExercises.tsx`, `useAthletes.ts`.
