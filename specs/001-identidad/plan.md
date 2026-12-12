# Plan 001 — Identidad (FE-1)

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md) sobre lo que ya existe: `AuthService` (DATA-4), `AccountRepository` (DATA-5), guardas y `AuthLayout` (UI-3). Tareas en [`tasks.md`](tasks.md). Tarea del plan de acción: `FE-1`.

**Objetivo:** login, registro y recuperación usables con una mano, con sesión que muestra el alias y cuenta precargada al primer acceso.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III).

## Decisiones

1. **El puerto `AuthService` suma `completeGoogleRedirect(): Promise<AuthUser | null>`.** Envuelve `getRedirectResult`: devuelve el usuario si se vuelve de un redirect de Google, `null` si no hubo redirect o se canceló, y rechaza con `AppError` (p. ej. `USE_ORIGINAL_METHOD`). Cierra la deuda de DATA-4: sin esto, los errores del redirect se perdían y nadie precargaba la cuenta (tech §4: «al volver, el resultado se procesa en el arranque»).
2. **La sesión resuelve el alias** (tech §2). `SessionUser = AuthUser & { alias: string }`. Por cada cambio de `onChange`: `getProfile(uid)` (si falla → `null`), `alias = profile?.alias ?? aliasFromProfile(displayName, email)`, y se descarta una resolución vieja que llega tarde (contador de secuencia). `useSession()` no cambia de forma para las guardas; un segundo hook `useAuthFlow()` expone `refresh()` (re-resolver al terminar una precarga), `redirectError` y `clearRedirectError()`.
3. **El arranque procesa el redirect** en `SessionProvider`: `completeGoogleRedirect()` → si hay usuario, `ensureSeeded(uid, aliasFromProfile(...), todayLocal())` y `refresh()`; si rechaza, `redirectError` (Login y Registro lo muestran en el banner).
4. **Toda entrada exitosa precarga** (`useIdentity`): registro con el alias tipeado; Google y email con `aliasFromProfile`. `ensureSeeded` es idempotente (`'existing'` cuesta ~55 ms), así una cuenta cuya precarga falló (sin señal tras el alta) se completa en el próximo login, en vez de quedar vacía para siempre. Desvío menor de tech §3–§4, que solo la piden en registro y primer Google.
5. **`useIdentity` valida con Zod antes de llamar al servicio** (`registerSchema`, `loginSchema`, `recoverSchema` nuevo = `{ email }`) y lanza `fromZodError`, así `useAuthAction` muestra todos los errores de campo juntos.
6. **La navegación tras entrar la hace `RequireGuest`**: al pasar la sesión a `signedIn` redirige a `from` o `/`. Las pantallas no navegan. La precarga sigue aunque la pantalla se desmonte; la Home se llena al terminar.
7. **`EMAIL_TAKEN` va al banner con los links** «Iniciar sesión» y «Recuperar contraseña» (IDN-A6); `useAuthAction` solo lleva a los campos los errores `VALIDATION`.
8. **Botón de Google** (`GoogleButton`): `Button` `secondary` `lg` a ancho completo con la «G» oficial a color. **Excepción a la regla 6** (hex literales), acotada a esa marca de terceros: decisión del autor del 2026-12-12, registrada en la bitácora y en `design-system/README.md`. Divisor «o con tu email» en `app.css`, solo con tokens.
9. **Formularios:** `noValidate` (los errores son los nuestros, bajo cada campo), `autoComplete` (`email`, `current-password`, `new-password`, `nickname`), `inputMode="email"`, `autoCapitalize="none"`, `spellCheck={false}` en el email. Submit `primary` `lg` a ancho completo, último control (design-system/AuthLayout).
10. **IDN-A19** («Hola, {alias}»): la página provisoria de `/` lo muestra hasta que FE-2 la reemplace.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/data/ports.ts`, `src/data/firebase/authService.ts`, `src/test/fakes.ts` | `completeGoogleRedirect` en puerto, adaptador y fake |
| `src/app/session.tsx` | Sesión con alias, secuencia, `refresh`, procesamiento del redirect |
| `src/hooks/useAuthAction.ts` | Una acción a la vez, `busy`, `error`, `fields` (tech §6) |
| `src/hooks/useIdentity.ts` | Validar → servicio → precarga → `refresh` |
| `src/domain/schemas.ts` | `recoverSchema` |
| `src/ui/GoogleButton.tsx`, `src/styles/app.css` | Botón de Google y divisor |
| `src/pages/Login.tsx`, `Register.tsx`, `Recover.tsx` | Pantallas IDN-A1..A4 |
| `src/pages/placeholders.tsx`, `src/app/router.tsx` | Saludo en `/` y rutas reales |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Mobile-first, una mano | Columna de 448 px, submit al pie, controles de 44 px; probado a 320 y 360 px |
| Tokens / CSS propio | Solo `var(--token)` y clases `bv-*`; única excepción, la G de Google (decisión 8) |
| Dependencias mínimas | Ninguna nueva |
| Seguridad | Mensaje único de credenciales, reset sin enumeración (DATA-4); `from` saneado (`safeRedirect`) |
| Dark mode | Verificado en claro y oscuro |
| TDD | Cada tarea: test que falla → código |
| Idioma | Textos literales de spec 001, voseo |

## Criterio → test

| Criterio | Test |
| --- | --- |
| IDN-A1..A4 | `Login.test`, `Register.test`, `Recover.test`: títulos, subtítulos, campos, botones, footers literales |
| IDN-A5 | `schemas.test` (ya existe) + `Register.test`: todos los errores bajo sus campos a la vez |
| IDN-A6 | `Register.test`: banner con dos links; integración de `EMAIL_TAKEN` en DATA-4 |
| IDN-A7 | integración DATA-4 (`VERIFY_EMAIL` en `oobCodes`) |
| IDN-A8, A9 | `useIdentity.test` (precarga con el alias correcto); idempotencia en integración DATA-5 |
| IDN-A10 | `alias.test` (ya existe) + `useIdentity.test` (Google usa `aliasFromProfile`) |
| IDN-A11 | `useAuthAction.test` + `Login.test`: cancelar no muestra banner |
| IDN-A12, A13, A17 | `authErrors.test` (ya existe) + `Login.test`: mensajes exactos en el banner |
| IDN-A14 | persistencia del SDK; `session.test`: estado inicial `loading` hasta `onChange` |
| IDN-A15 | `Recover.test`: mismo «Revisá tu correo» exista o no; integración DATA-4 |
| IDN-A16 | Sin código propio: la página de acción de Firebase define la contraseña nueva. Manual en el emulador (link de `oobCodes`) y en `INF-3` con las plantillas en español |
| IDN-A18 | `useAuthAction.test` + `Login.test`: doble submit → una llamada; todos los botones deshabilitados, spinner solo en el activo |
| IDN-A19 | `router.test`: «Hola, {alias}» en `/` |
| Redirect | `session.test`: vuelta del redirect → precarga + alias; error → `redirectError` en el banner de Login |
| Guardas | `router.test` (ya existe) |
