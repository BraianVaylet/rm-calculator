# Tareas 002 — Tu cuenta (FE-6)

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate al final: `pnpm lint && pnpm typecheck && pnpm test`.

## Restricciones globales

- Textos literales de `spec.md` (CTA-A1, A3, A5, A6, A8); voseo.
- Solo `var(--token)` y clases `bv-*`.
- Ningún import de `firebase/*` fuera de `src/data/firebase/`.
- Errores siempre del catálogo (`AppError.message`).
- Mínimo táctil 44 px; probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **Escrituras de la instancia terminada** que resuelven o rechazan después del logout → no tocan el contador ni disparan el banner de rechazo de la cuenta siguiente (T2).
2. **Contraseña mala varias veces** → el modal sigue abierto, el error se actualiza y el reintento correcto borra (T3).
3. **Escritura nueva con el diálogo de baja abierto** → el diálogo se cierra y el botón queda bloqueado (T3).
4. **Señal que cae entre reauth y borrado** → `deleteAllData` puede quedar colgado; se acepta y queda como deuda (verificación manual).
5. **Volver atrás tras logout o baja** → login, nunca datos del usuario anterior (T3 + navegador).

---

### T1 · `provider` en `AuthUser`

**Archivos:** `src/data/ports.ts`, `src/data/firebase/authService.ts` (+ `.test.ts`), `src/test/fakes.ts`, `specs/000-fundaciones/tech.md` §2
**Produce:** `AuthUser.provider: 'google' | 'password'`.

- [x] Tests: `onChange` con `providerData: [{ providerId: 'google.com' }]` → `'google'`; con `[{ providerId: 'password' }]` → `'password'`; con ambos → `'google'`.
- [x] Verlos fallar; implementar; verlos pasar. `makeUser` arranca en `'password'`.

### T2 · `PendingTracker.reset()`

**Archivos:** `src/data/pendingTracker.ts` (+ `.test.ts`), `src/data/firebase/repositories.ts` (+ `.test.ts`), `specs/006-offline/tech.md` §3
**Produce:** `reset(): void`.

- [x] Tests: `reset` deja `count()` en 0 y avisa a los suscriptores; una promesa de antes que resuelve o rechaza después no cambia el conteo ni llama a `onError`; las nuevas cuentan normal. Composición: tras `auth.signOut()` y `auth.deleteAccount()` el tracker queda en 0.
- [x] Verlos fallar; implementar; verlos pasar.

### T3 · Pantalla «Tu cuenta» y flujo de baja

**Archivos:** `src/hooks/useAccountDeletion.ts`, `src/pages/Account.tsx` (+ `.test.tsx`), `src/app/router.tsx` (+ `router.test.tsx`), `src/pages/placeholders.tsx`, `src/styles/app.css`
**Consume:** T1, `usePendingWrites`, `useAction`, `useSession`, `ConfirmDialog`, `Modal`, `Field`.

- [x] Tests: CTA-A1..A10, doble toque y los focos 2, 3 y 5 (ver tabla del plan).
- [x] Verlos fallar; implementar; verlos pasar.
- [x] `/cuenta` → `AccountPage`; se borra `AppPlaceholder`.
- [x] Verificación en navegador contra emuladores: 320 y 360 px, claro y oscuro; logout con pendientes offline; baja con email (contraseña mala y buena); el emulador queda sin datos del uid. La baja con Google queda para verificar a mano: el panel del navegador abre el popup en la misma pestaña.
