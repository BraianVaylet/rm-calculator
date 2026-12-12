# Tareas 001 — Identidad (FE-1)

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate al final: `pnpm lint && pnpm typecheck && pnpm test`.

## Restricciones globales

- Textos literales de `spec.md` (IDN-A2..A6, A12, A13, A15, A17, A19); voseo.
- Solo `var(--token)` y clases `bv-*`; sin hex salvo la G de Google.
- Ningún import de `firebase/*` fuera de `src/data/firebase/`.
- Mínimo táctil 44 px; probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

Casos que la spec implica y que ningún test de abajo cubriría si no se agregan explícitamente (cada uno tiene su test en la tarea indicada):

1. **Doble toque en Enter + clic** en el mismo envío → una sola llamada (T3, T6).
2. **Resolución de sesión vieja que llega tarde** (dos `onChange` seguidos, el primero con `getProfile` lento) → gana la última (T2).
3. **`getProfile` falla o no hay red** al resolver → alias provisorio, sin pantalla de error (T2).
4. **Email con mayúsculas y espacios** en login y recuperación → se normaliza antes de llamar al servicio (T4).
5. **Redirect de Google que vuelve con error** → banner en Login, sesión cerrada, sin spinner eterno (T2, T6).

---

### T1 · `completeGoogleRedirect` en el puerto

**Archivos:** `src/data/ports.ts`, `src/data/firebase/authService.ts` (+ `.test.ts`), `src/test/fakes.ts`
**Produce:** `AuthService.completeGoogleRedirect(): Promise<AuthUser | null>`; `FakeAuthService` con `redirectResult` configurable.

- [ ] Test unit (mock de `firebase/auth`): `getRedirectResult` → `{ user }` devuelve `AuthUser`; `null` → `null`; códigos de cancelación → `null`; `auth/account-exists-with-different-credential` → `USE_ORIGINAL_METHOD`.
- [ ] Verlo fallar; implementar con `getRedirectResult(auth)` y `mapAuthError`; verlo pasar.

### T2 · Sesión con alias y procesamiento del redirect

**Archivos:** `src/app/session.tsx` (+ `session.test.tsx`)
**Consume:** T1, `aliasFromProfile`, `todayLocal`, `AccountRepository`.
**Produce:** `Session` con `user: SessionUser` (`AuthUser & { alias }`); `useAuthFlow(): { refresh(): Promise<void>; redirectError: AppError | null; clearRedirectError(): void }`.

- [ ] Tests: alias del perfil gana; sin perfil → `aliasFromProfile`; `getProfile` rechaza → alias provisorio; dos `onChange` con el primero lento → queda el segundo; `refresh()` toma el alias guardado tras la precarga; redirect con usuario → `ensureSeeded(uid, aliasFromProfile(...), hoy)`; redirect que rechaza → `redirectError`, `CANCELLED` no.
- [ ] Verlos fallar; implementar; verlos pasar. Ajustar los consumidores de `session.user`.

### T3 · `useAuthAction`

**Archivos:** `src/hooks/useAuthAction.ts` (+ `.test.tsx`)
**Produce:** `useAuthAction(): { busy: 'email' | 'google' | null; error: AppError | null; fields: Record<string, string>; run(kind, action: () => Promise<unknown>): Promise<void>; clearError(): void }`.

- [ ] Tests (tech §6): dos `run` seguidos en el mismo tick → la acción corre una vez; `VALIDATION` → primer mensaje por campo y sin banner; `CANCELLED` → nada; otro → `error`; `busy` vuelve a `null` al terminar o fallar.
- [ ] Verlos fallar; implementar con un `useRef` síncrono; verlos pasar.

### T4 · `useIdentity`

**Archivos:** `src/hooks/useIdentity.ts` (+ `.test.tsx`), `src/domain/schemas.ts` (`recoverSchema`)
**Consume:** T2 (`refresh`), `useRepositories`.
**Produce:** `useIdentity(): { register(values: RegisterInput): Promise<void>; signInWithEmail(values: LoginInput): Promise<void>; signInWithGoogle(): Promise<void>; sendPasswordReset(values: { email: string }): Promise<void> }`.

- [ ] Tests con fakes: datos inválidos → `VALIDATION` con todos los campos y sin llamar al servicio; registro → `ensureSeeded(uid, alias tipeado, hoy)` y alias en la sesión; Google → `ensureSeeded` con `aliasFromProfile`; Google cancelado (`null`) → sin precarga; login → `ensureSeeded` idempotente; email `' Ana@Mail.com '` llega como `'ana@mail.com'` al servicio en login y reset.
- [ ] Verlos fallar; implementar; verlos pasar.

### T5 · `GoogleButton` y divisor

**Archivos:** `src/ui/GoogleButton.tsx` (+ test), `src/styles/app.css`, `design-system/README.md`
**Produce:** `GoogleButton({ loading, disabled, onClick })`, clase `bv-auth__divider`.

- [ ] Test: nombre accesible «Continuar con Google», `loading` → `aria-disabled` + spinner, la G es decorativa (`aria-hidden`).
- [ ] Verlo fallar; implementar; verlo pasar. Documentar la excepción de la G en `design-system/README.md`.

### T6 · Login

**Archivos:** `src/pages/Login.tsx` (+ test)
- [ ] Tests: textos de IDN-A2; Google arriba y divisor (IDN-A1); credenciales malas → «Email o contraseña incorrectos.»; demasiados intentos y sin red → mensajes exactos; Enter + clic → una llamada; durante la acción todos los botones deshabilitados y spinner solo en el activo; cancelar Google → sin banner; `redirectError` → banner.
- [ ] Verlos fallar; implementar; verlos pasar.

### T7 · Registro

**Archivos:** `src/pages/Register.tsx` (+ test)
- [ ] Tests: textos y hints de IDN-A3; envío vacío → todos los errores a la vez bajo cada campo; contraseñas distintas → «Las contraseñas no coinciden» bajo la segunda; `EMAIL_TAKEN` → banner con links a `/login` y `/recover`.
- [ ] Verlos fallar; implementar; verlos pasar.

### T8 · Recuperación

**Archivos:** `src/pages/Recover.tsx` (+ test)
- [ ] Tests: textos de IDN-A4; email existente e inexistente → la misma pantalla «Revisá tu correo» con el texto de IDN-A15 y «Volver a iniciar sesión»; sin red → mensaje de IDN-A17 y sigue en el formulario.
- [ ] Verlos fallar; implementar; verlos pasar.

### T9 · Rutas, saludo y verificación

**Archivos:** `src/app/router.tsx`, `src/pages/placeholders.tsx`, `src/app/router.test.tsx`
- [ ] Test: con sesión, `/` muestra «Hola, {alias}» (IDN-A19); `/login`, `/register`, `/recover` montan las pantallas reales.
- [ ] Verlo fallar; conectar; verlo pasar. Borrar los placeholders de auth.
- [ ] Navegador contra emuladores a 320 y 360 px, claro y oscuro: registro, login, Google con el emulador, recuperación. Revisión con `web-design-guidelines`.
