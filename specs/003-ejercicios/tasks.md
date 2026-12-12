# Tareas 003 — Ejercicios (FE-2: Home)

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
