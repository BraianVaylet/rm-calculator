# Tareas 006 — Sin conexión (FE-7)

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate al final: `pnpm lint && pnpm typecheck && pnpm test`.

## Restricciones globales

- Textos literales de OFF-A4 y OFF-A5.
- Solo `var(--token)` y clases `bv-*`; el acento solo como relleno.
- Animaciones quietas con `prefers-reduced-motion: reduce`.
- Probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **Live region montada con el texto** → el lector no lo anuncia; la región tiene que existir antes (T1).
2. **Rechazo después de cerrar el banner** → vuelve a aparecer (T3).
3. **Varias escrituras pendientes que resuelven de a una** → el aviso sigue hasta la última (T3).
4. **Reduced motion** → el punto no late (verificación en navegador).
5. **Banner con el teclado abierto** → «Entendido» no roba el foco del campo (T2).

---

### T1 · `SyncStatus`

**Archivos:** `src/ui/SyncStatus.tsx` (+ `.test.tsx`)
**Produce:** `SyncStatus({ count }: { count: number })`.

- [x] Tests: región `status` presente y vacía con 0; con 2, texto literal y punto `aria-hidden`.
- [x] Verlos fallar; implementar; verlos pasar.

### T2 · `SyncErrorBanner`

**Archivos:** `src/ui/SyncErrorBanner.tsx` (+ `.test.tsx`)
**Produce:** `SyncErrorBanner({ error, onDismiss }: { error: AppError | null; onDismiss: () => void })`.

- [x] Tests: sin error no renderiza; con error, `alert` con el mensaje y «Entendido» que llama a `onDismiss` sin mover el foco al montar.
- [x] Verlos fallar; implementar; verlos pasar.

### T3 · `AppLayout` y estilos

**Archivos:** `src/app/AppLayout.tsx`, `src/ui/Shells.test.tsx`, `src/styles/app.css`

- [x] Tests: escritura pendiente → aviso arriba de la página; dos pendientes resuelven de a una → el aviso sigue hasta la última; rechazo → banner; «Entendido» lo cierra; otro rechazo lo vuelve a mostrar.
- [x] Verlos fallar; implementar; verlos pasar.
- [x] Verificación en navegador contra emuladores: escritura sin red → aviso; al volver la red → se va; reduced-motion; 320 y 360 px, claro y oscuro.
