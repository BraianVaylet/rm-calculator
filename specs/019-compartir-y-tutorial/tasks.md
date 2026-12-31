# Tareas 019 — Compartir la app y las marcas, y tutorial

> Pares test → implementación del [`plan.md`](plan.md). Cada paso: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate: `pnpm lint && pnpm typecheck && pnpm test`.

## Restricciones globales

- Sin dependencias nuevas. Solo `var(--token)`. Textos literales de la spec. Sin emoji en `src/`.
- 44 px táctiles; 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **Marca vieja cargada después** (fecha anterior a la vigente, valor más alto) → no ofrece compartir (T3).
2. **Cancelar el menú del sistema** (`AbortError`) → sin error (T4).
3. **Portapapeles negado** → se comparte igual y se avisa (T4).
4. **Nombre de 60 caracteres** → entra en la imagen (T4).
5. **Toque en la cruz** → cierra, no avanza (T5).

### T0 · Specs y trazabilidad
- [x] Spec, enmiendas, prefijo `COM`, índice, fase 11 del plan de acción.

### T1 · Orden «Sin marca» (`FE-67`, COM-A18)
- [x] `exercises.test.ts`: `sortExercises(items, 'unmarked')`. → `SORT_OPTIONS` suma `'unmarked'`.
- [x] `Home.test.tsx`: opción en el menú, orden de grupos y títulos. → `Home.tsx`.

### T2 · Compartir la app para atletas (`FE-68`, COM-A1..A3)
- [x] `share.test.ts`: `athleteInvitationText()`. 
- [x] `ShareApp.test.tsx`: aviso, cancelar, aceptar, sin leer el código. → `ShareApp({ audience })`.
- [x] `Account.test.tsx`: dónde la ve cada uno. E2E: `share.spec.ts`.

### T3 · Cuándo y qué se comparte (`FE-69`, COM-A5, A8)
- [x] `entries.test.ts`: `newRecord`. `share.test.ts`: `markPostText`.

### T4 · Imagen y diálogo (`FE-69`, COM-A4..A12)
- [x] `lib/share.test.ts`: `canShareImages`, `shareFile`, `copyText`, `downloadFile`.
- [x] `lib/markImage.test.ts`: textos, colores del tema oscuro, zona segura, nombre largo.
- [x] `ShareMarkDialog.test.tsx`, `SavedNotice.test.tsx`, `ExerciseDetail.test.tsx`.
- [x] E2E `share-mark.spec.ts`: con `navigator.share` simulado, descarga y sin señal.

### T5 · Tutorial (`FE-70`, COM-A13..A17)
- [x] `tourPlacement.test.ts`, `Tour.test.tsx`, `ExerciseDetail.test.tsx`.
- [x] E2E `tour.spec.ts` a 320 × 568 y 360 × 640.

### T7 · Compartir en una card propia (`FE-71`, COM-A4, A6, A16)
- [x] `ExerciseDetail.test.tsx`: posición, textos y sin botón en la card de base; orden nuevo del tutorial. → `ShareMarkCard({ gimnastico, onShare })`.
- [x] `ShareMarkDialog.test.tsx` y E2E `share-mark.spec.ts` con el título nuevo.

### T6 · Cierre
- [x] Versión 1.4.0, `design-system/`, `pnpm trace`, gate, E2E, 320/360 px en claro y oscuro, bitácora.
