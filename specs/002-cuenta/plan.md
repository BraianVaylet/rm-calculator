# Plan 002 — Tu cuenta (FE-6)

> Implementa [`spec.md`](spec.md) y [`tech.md`](tech.md) sobre lo que ya existe: `AuthService.reauthenticate/signOut/deleteAccount` y `AccountRepository.deleteAllData` (DATA-3, DATA-5), el `PendingTracker` (DATA-6), `usePendingWrites`, `ConfirmDialog`, `Modal`, `Field`, `Card` y la sesión con alias (FE-1). Tareas en [`tasks.md`](tasks.md).

**Objetivo:** ver con qué cuenta estás, salir sin dejar nada en el celular y borrar la cuenta con todos sus datos.

## Stack

El de [`000/plan.md`](../000-fundaciones/plan.md). **Sin dependencias nuevas** (Art. III).

## Decisiones

1. **`AuthUser.provider: 'google' | 'password'`.** La pantalla tiene que saber qué reautenticación pedir (CTA-A6): Google reabre su flujo, email abre el modal de contraseña. El adaptador lo deriva de `providerData`: `'google'` si hay un proveedor `google.com`, si no `'password'`. Con los dos vinculados gana Google (un toque en vez de tipear). Se descartó "probar Google y si falla pedir contraseña": a quien entró con email le abriría un popup de Google que no le corresponde. Cambia `000 tech §2`.
2. **Reautenticar siempre primero** (tech §2): el orden es confirmación → reauth → `deleteAllData` → `deleteAccount`. Con email el modal «Confirmá que sos vos» aparece siempre, no solo cuando Firebase devuelve `requires-recent-login`: borrar datos y que después falle la identidad es justo lo que tech §2 quiere evitar.
3. **Errores del modal, dentro del modal.** `BAD_CREDENTIALS` va como error del campo Contraseña (CTA-A6) y el modal queda abierto con el campo limpio para reintentar; cualquier otro error con el modal abierto va en un `Alert` dentro del modal (el banner de la pantalla queda inerte detrás del `<dialog>`). Por el camino de Google, el error va al banner; `CANCELLED` no muestra nada (CTA-A10).
4. **`REAUTH_REQUIRED` tras reautenticar** (no debería pasar): con email reabre el modal de contraseña sin error; con Google va al banner con el mensaje del catálogo. Reabrir el popup en bucle no.
5. **Sin señal, ni se intenta** (CTA-A9). Al confirmar, si `navigator.onLine === false` → banner `NETWORK` y no se abre ningún flujo. Si la señal cae a mitad, `reauthenticate` falla con `NETWORK` y el error sigue la regla 3.
6. **Eliminar deshabilitado con pendientes** (CTA-A8): `aria-disabled` + texto de espera, para que el botón siga siendo enfocable y el lector lea por qué. El conteo sale de `usePendingWrites`; si llega una escritura nueva con el diálogo abierto, el diálogo se cierra.
7. **Logout** (CTA-A2, A3): sin pendientes, `auth.signOut()` directo; con pendientes, `ConfirmDialog` y después `signOut`. La sesión pasa a `null` y `RequireAuth` lleva a `/login` con `replace`: atrás vuelve a `/cuenta`, que sin sesión redirige de nuevo al login (CTA-A4).
8. **"Reset equivalente" de tech §1.4: `PendingTracker.reset()`.** `clearLocalData` ya deja una instancia nueva de Firestore, pero las escrituras de la instancia terminada pueden no resolver nunca: el contador quedaría en N para la cuenta siguiente («Cambios sin sincronizar» y eliminar bloqueado sin motivo). `reset()` pone el conteo en 0 y descarta lo que resuelva o rechace de antes (ni conteo ni banner de rechazo). La raíz de composición lo llama después de cada `clearLocalData`. Sin recarga completa: offline y sin service worker (FE-8) la recarga muestra la página de error del navegador. Cambia `006 tech §3`.
9. **Layout sin página en `design-system/01-paginas.md`.** Se compone con piezas existentes, igual que Editar ejercicio: `BackLink` «Ejercicios», `h1` «Tu cuenta», `Card` con alias en `display` y email en `ink-muted`, `Button` secundario «Cerrar sesión» a lo ancho, y la zona de peligro `bv-card--danger` con `h2` «Borrar mi cuenta», el texto de CTA-A8 y `Button` danger «Eliminar cuenta».
10. **Un toque, una operación.** `useAction` es single-flight; `ConfirmDialog` y el botón del modal con `loading` no se descartan ni repiten mientras corre.

## Archivos

| Archivo | Responsabilidad |
| --- | --- |
| `src/data/ports.ts`, `src/data/firebase/authService.ts`, `src/test/fakes.ts` | `provider` en `AuthUser` |
| `src/data/pendingTracker.ts`, `src/data/firebase/repositories.ts` | `reset()` y su llamada tras `clearLocalData` |
| `src/hooks/useAccountDeletion.ts` | Flujo de baja: confirmación, reauth, borrado y errores |
| `src/pages/Account.tsx` | Pantalla, logout y diálogos |
| `src/app/router.tsx`, `src/pages/placeholders.tsx` | `/cuenta` pasa a la pantalla real; se borra `AppPlaceholder` |
| `src/styles/app.css` | Card de identidad |

## Verificación constitucional

| Artículo | Cómo se cumple |
| --- | --- |
| Mobile-first, una mano | Botones a lo ancho ≥ 44 px; probado a 320 y 360 px |
| Offline-first | Logout anda sin red (confirmación si hay pendientes); la baja exige red y lo dice |
| Seguridad | Reauth antes de borrar; nada del usuario queda en IndexedDB ni en el tracker |
| Tokens / CSS propio | Solo `var(--token)` y clases `bv-*` |
| Dependencias mínimas | Ninguna nueva |
| Dark mode | Verificado en claro y oscuro |
| TDD | Cada tarea: test que falla → código |
| Idioma | Textos literales de spec 002, voseo |

## Criterio → test

| Criterio | Test |
| --- | --- |
| CTA-A1 | `Account.test`: link «Ejercicios» a `/`, `h1`, alias y email, «Cerrar sesión», región «Borrar mi cuenta» |
| CTA-A2 | `Account.test`: sin pendientes, `signOut` sin diálogo y la ruta termina en el login |
| CTA-A3 | `Account.test`: con pendientes, diálogo con textos literales; Cancelar no cierra sesión; «Cerrar sesión igual» sí |
| CTA-A4 | `pendingTracker.test` (`reset`) + `repositories.test` (reset tras `signOut`/`deleteAccount`) + integración existente de `clearLocalData`; `Account.test`: tras logout, volver atrás muestra el login |
| CTA-A5 | `Account.test`: diálogo con textos literales; Cancelar no borra |
| CTA-A6 | `Account.test`: email → modal literal; contraseña mala → error en el campo y reintento OK; Google → `reauthenticate()` sin contraseña; `REAUTH_REQUIRED` reabre el modal |
| CTA-A7 | `Account.test`: orden `reauthenticate` → `deleteAllData(uid)` → `deleteAccount`, y login al final (+ integración de DATA-5) |
| CTA-A8 | `Account.test`: con pendientes, texto de espera y botón `aria-disabled` que no abre nada; sin pendientes, «Se borran tu cuenta y todos tus RMs.» |
| CTA-A9 | `Account.test`: `navigator.onLine` falso → banner `NETWORK` y no se llama a `reauthenticate` |
| CTA-A10 | `Account.test`: Google `CANCELLED` → sin banner y sin borrar |
| Doble toque | `Account.test`: dos clics en «Confirmar y eliminar» → una sola reauth |
| Proveedor | `authService.test`: `providerData` con `google.com` → `'google'`; solo `password` → `'password'` |
