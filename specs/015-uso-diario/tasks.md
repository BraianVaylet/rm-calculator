# Tareas 015 — Uso diario

Pares test → implementación. El detalle de cada tarea está en `docs/ACTION_PLAN.md`, bloque K.

## PR A — Calculadora a la vista

1. `UI-8` · test: reglas de `bundle.css` y `app.css` (presionado, 16 px, `size-control-md`) y `e2e/touch.spec.ts` → `design-system/components/bundle.css`, `src/styles/app.css`. Excepción TDD declarada: los colores del estado presionado se miran en el navegador.
2. `FE-31` · test: orden en el detalle, jerarquía del chip y `e2e/calculator.spec.ts` a 360×640 → `Calculator`, `PercentGrid`, `ExerciseDetail`, `bundle.css`.

## PR B — Registrar e inicio

3. `DATA-17` · test: contrato de datos y copia local → `ports.ts`, `accountRepository`, `exercisesRepository`, `localSnapshot`, `session`.
4. `DOM-16` · test: tablas de `isNew`, `splitByMark`, `bestEntry` y `changeFromPrevious` → `exercises.ts`, `entries.ts`.
5. `FE-32` · test: botón fijo, aviso, mejor marca y diferencias → `ExerciseDetail`, `HistoryRow`, `SavedNotice`.
6. `FE-33` · test: grupos, tag y formulario abierto → `Home`, `ExerciseRow`, `ExerciseDetail`.

## PR C — Navegación

7. `FE-34` · test: encabezado, «Apariencia» y destino → `AppHeader`, `Account`, `Login`.
8. `FE-40` · test: `PageHeader`, un solo `h1` por pantalla → todas las páginas con sesión.
9. `FE-42` · test: enlace, bloqueo → `Account`.
10. `FE-41` · test: «+», sin barra fija → `Home`.
11. `FE-39` · test: búsqueda y posición (E2E con los dos caminos) → `HomeSearchProvider`, `AppLayout`.

## PR D — Compartir

12. `FE-43` · test: etiquetas en el HTML generado → `index.html`, `brand.ts`, `brandHtml.ts`, `generate-icons.mjs`.
13. `FE-44` · test: solo admin, dirección y mensaje → `ShareApp`, `generate-qr.mjs`.
