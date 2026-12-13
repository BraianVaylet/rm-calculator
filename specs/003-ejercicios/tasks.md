# Tareas 003 — Ejercicios (FE-2: Home · FE-3: Nuevo ejercicio · FE-4: Detalle)

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate al final: `pnpm lint && pnpm typecheck && pnpm test`.

## Restricciones globales

- Textos literales de `spec.md` (EJE-A3, A7, A8); voseo.
- Solo `var(--token)` y clases `bv-*`.
- Ningún import de `firebase/*` fuera de `src/data/firebase/`.
- Mínimo táctil 44 px; probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **Error antes del primer snapshot** → banner, sin skeletons que laten para siempre (T1, T2).
2. **Error después de tener datos** → la lista sigue visible con el banner arriba (T1, T2).
3. **Cambio de cuenta sin desmontar** (logout + login con otro uid) → nunca se ven los ejercicios del uid anterior (T1).
4. **Lista corta** (uno o dos ejercicios) → el CTA queda al pie de la pantalla, no a mitad (T3, verificación visual).
5. **Última fila con lista larga** → el degradado del CTA no la tapa ni le roba el toque (T3, verificación visual).

---

### T1 · `useExercises`

**Archivos:** `src/hooks/useExercises.ts` (+ `.test.tsx`)
**Consume:** `useRepositories().exercises(uid).watchList`.
**Produce:** `useExercises(uid: string): { items: ExerciseListItem[] | undefined; error: AppError | null }`.

- [ ] Tests: primero `undefined`, después los ítems del snapshot; `onError` → `error` y conserva `items`; desmontar llama al `Unsubscribe`; `rerender` con otro uid → `undefined` y suscripción al repositorio del uid nuevo.
- [ ] Verlos fallar; implementar; verlos pasar.

### T2 · Home

**Archivos:** `src/pages/Home.tsx` (+ `.test.tsx`)
**Consume:** T1, `useSession`, `ExerciseRow`, `EmptyState`, `Skeleton`, `Alert`, `ButtonLink`.

- [ ] Tests: EJE-A3 (alias de perfil y provisorio), A4 (orden), A5 (link y valor), A6 (3 skeletons; banner sin skeletons), A7 (textos, un solo «Nuevo ejercicio»), A8 (CTA a `/exercises/new` solo con datos).
- [ ] Verlos fallar; implementar; verlos pasar.

### T3 · Ruta, estilos y verificación

**Archivos:** `src/app/router.tsx` (+ `router.test.tsx`), `src/pages/placeholders.tsx`, `src/styles/app.css`

- [ ] `router.test`: `/` con sesión muestra la Home real (lista sembrada).
- [ ] Verlo fallar; cambiar la ruta y borrar `HomePlaceholder`; verlo pasar.
- [ ] `app.css`: reset de la `<ul>` y `bv-cta-bar--fixed` (decisión 6).
- [ ] Navegador contra emuladores: 320 y 360 px, claro y oscuro; lista corta y larga; vacío; sin overflow horizontal.

---

## FE-3 — Nuevo ejercicio

### Foco de revisión

1. **Nombre y RM vacíos a la vez** → los dos errores juntos, no uno por envío (T4, T7).
2. **Toque entre el `create` y el cambio de pantalla** → no crea un segundo ejercicio (T7).
3. **Sin señal** → navega igual al detalle (T7).
4. **Cambiar de modo con algo tipeado** → no se pierde ni se guarda lo del otro modo (T5, T7).
5. **«Siguiente» del teclado de Android** → pasa de campo, no envía (T6).

### T4 · `exerciseFormToInput`

**Archivos:** `src/domain/commands.ts` (+ `commands.test.ts`)
**Produce:** `type NewExerciseForm = { name: string; gimnastico: boolean; observacion: string; dolor: boolean; entry: EntryFormValues }`; `exerciseFormToInput(form: NewExerciseForm): CreateExerciseInput`.

- [ ] Tests (contra `prepareCreate`): RM `72,5` → 72.5; RM vacío en común → error `entry.rmKg` «Ingresá un número mayor a 0» junto con `name` «Ingresá un nombre»; reps vacías en gimnástico → `reps: null`; reps `2,5` y `abc` → «Ingresá un número entero mayor a 0»; en gimnástico el RM tipeado se descarta.
- [ ] Verlos fallar; implementar; verlos pasar.

### T5 · `useAction` y `EntryFields`

**Archivos:** `src/hooks/useAction.ts`, `src/hooks/useAuthAction.ts`, `src/ui/EntryFields.tsx` (+ `EntryFields.test.tsx`)
**Produce:** `useAction<K extends string>(): { busy: K | null; error; fields; run(kind: K, action); clearError }`; `EntryFields({ gimnastico, values, errors, onChange })`.

- [ ] `useAuthAction.test` sigue verde tras mover la implementación a `useAction`.
- [ ] Tests de `EntryFields`: común muestra «RM (kg)» y no reps; gimnástico al revés; placeholders e `inputMode`; error bajo su campo; `onChange` con el campo tocado.
- [ ] Verlos fallar; implementar; verlos pasar.

### T6 · `advanceOnEnter` y deudas de FE-1

**Archivos:** `src/ui/advanceOnEnter.ts` (+ test), `src/pages/Login.tsx`, `Register.tsx`, `Recover.tsx` (+ tests), `src/styles/app.css`

- [ ] Tests: Enter en input con `enterKeyHint="next"` enfoca el siguiente control y no envía; Enter con `go`/`send` envía; Login y Registro lo usan; Recover enfoca «Revisá tu correo».
- [ ] Verlos fallar; implementar; verlos pasar. Divisor con `var(--text-caption)`.

### T7 · Pantalla y ruta

**Archivos:** `src/pages/NewExercise.tsx` (+ test), `src/app/router.tsx` (+ `router.test.tsx`)

- [ ] Tests EJE-A9..A11 del plan (incluye sin señal y doble envío) y la ruta real en `router.test`.
- [ ] Verlos fallar; implementar; verlos pasar.
- [ ] Navegador contra emuladores: 320 y 360 px, claro y oscuro; crear común y gimnástico; errores; teclado.

---

## FE-4 — Detalle, calculadora e historial

### Foco de revisión

1. **Base histórica borrada** (desde otro dispositivo) → la base vuelve a la vigente sin romper (T11).
2. **Base común sin RM** → sin calculadora con 0 kg (T11).
3. **Doble toque en Guardar del registro** → un solo registro (T11).
4. **% personalizado `0`, `-5`, `201`, `abc`** → error y «—», sin `NaN` en pantalla (T10).
5. **Redondeo guardado inválido** (`bv-round = 'x'`) → 2,5 (T9).

### T8 · `entryFormToInput` y `lastHint`

**Archivos:** `src/domain/entries.ts` (+ test), `src/domain/commands.ts`, `src/ui/EntryFields.tsx` (+ test), `specs/004-registros/tech.md`
**Produce:** `entryFormToInput(gimnastico: boolean, values: EntryFormValues): EntryInputData`.

- [ ] Tests contra `prepareEntry`: RM vacío en común → `rmKg` «Ingresá un número mayor a 0» junto con `date` inválida; reps vacías en gimnástico → `null`; reps `2,5` → entero; coma decimal.
- [ ] Verlos fallar; implementar; `exerciseFormToInput` la usa; borrar `buildEntryPayload` y sus tests; verlos pasar.
- [ ] `EntryFields` con `lastHint="go"` → el comentario lleva `enterkeyhint="go"`.

### T9 · `useExercise` y `useRounding`

**Archivos:** `src/hooks/useExercise.ts`, `src/hooks/useRounding.ts` (+ tests)

- [ ] Tests de T1 adaptados al detalle (incluye `null`) y de `useRounding` (default, persistencia, inválido).
- [ ] Verlos fallar; implementar; verlos pasar.

### T10 · `Calculator`

**Archivos:** `src/ui/Calculator.tsx` (+ test)
**Produce:** `Calculator({ rmKg: number })`.

- [ ] Tests CAL-A3..A7, A9 y CAL-A5 al remontar.
- [ ] Verlos fallar; implementar; verlos pasar.

### T11 · Pantalla, técnica y ruta

**Archivos:** `src/pages/ExerciseDetail.tsx` (+ test), `src/ui/techniqueImages.ts` (+ test), `src/assets/exercises/`, `src/app/router.tsx`, `src/styles/app.css`

- [ ] Tests EJE-A18..A21, REG-A9, A10, CAL-A1, A2, A8 y la ruta real.
- [ ] Verlos fallar; implementar; verlos pasar.
- [ ] Navegador: 320 y 360 px, claro y oscuro; común, gimnástico, técnica, borrar, registrar sin red.

---

## FE-5 — Editar ejercicio

### Foco de revisión

1. **RM de 1000 kg al editar** → se precarga «1000» y se guarda 1000, no 1 (T12).
2. **Snapshot de otro dispositivo mientras se edita** → no pisa el nombre ni la observación tipeados (T14).
3. **Tocar el tacho del único registro** → mensaje, sin llamada al repositorio (T14).
4. **Salir de la pantalla durante «✓ Guardado»** → el timer se limpia, sin warnings (T13).
5. **Borrar el ejercicio** → no aparece «No encontramos» antes de volver a la Home (T13, compartido con el detalle).

### T12 · `entryToFormValues`

**Archivos:** `src/domain/entries.ts` (+ test)
**Produce:** `entryToFormValues(entry: EntryData): EntryFormValues`.

- [ ] Tests: 72.5 → «72,5»; 1000 → «1000»; reps 12 → «12»; `null` → «»; comentario `null` → «».
- [ ] Verlos fallar; implementar; verlos pasar.

### T13 · `useSavedFlash`, `useRemoveExercise`, `EntryForm`

**Archivos:** `src/hooks/useSavedFlash.ts` (+ test), `src/hooks/useRemoveExercise.ts`, `src/ui/EntryForm.tsx`, `src/pages/ExerciseDetail.tsx`
**Produce:** `useSavedFlash(): [boolean, () => void]`; `useRemoveExercise(uid, id)`; `EntryForm({ title, gimnastico, initial, save, onCancel })`.

- [ ] `useSavedFlash`: `true` al llamar, `false` a los 2000 ms, se reinicia si se vuelve a llamar, sin timer vivo al desmontar.
- [ ] Refactor del detalle a `EntryForm` y `useRemoveExercise` con sus tests en verde.

### T14 · Pantalla y ruta

**Archivos:** `src/pages/EditExercise.tsx` (+ test), `src/app/router.tsx` (+ test), `src/styles/app.css`

- [ ] Tests de la tabla del plan y la ruta real.
- [ ] Verlos fallar; implementar; verlos pasar.
- [ ] Navegador: 320 y 360 px, claro y oscuro; renombrar, metadatos, editar/borrar/agregar registro sin red, único registro, eliminar.
