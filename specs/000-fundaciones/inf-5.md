# INF-5 — Hosting endurecido (plan y tareas)

**Referencia:** [`tech.md`](tech.md) §8 · DoD de `INF-5` en [`docs/ACTION_PLAN.md`](../../docs/ACTION_PLAN.md).

## Decisiones

1. **CSP con los orígenes que el SDK instalado usa de verdad**, leídos de `@firebase/auth` y `@firebase/app-check`:

   | Directiva | Valor | Por qué |
   | --- | --- | --- |
   | `default-src` | `'self'` | |
   | `script-src` | `'self' https://apis.google.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/` | `apis.google.com` lo carga Auth para Google por popup o redirect. reCAPTCHA Enterprise es el proveedor de App Check |
   | `style-src` | `'self' 'unsafe-inline'` | |
   | `img-src` | `'self' data: https://www.google.com/images/cleardot.gif` | Sin red, el WebChannel de Firestore prueba la conectividad con esa imagen (lo encontró la E2E) |
   | `font-src` | `'self'` | Fuentes self-hosted |
   | `connect-src` | `'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://content-firebaseappcheck.googleapis.com https://www.google.com/recaptcha/ https://apis.google.com/js/gen_204` | `gen_204` es el ping de uso del script que carga Auth (lo encontró la E2E). URLs exactas, no dominios |
   | `frame-src` | `'self' https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/` | El iframe de Auth vive en `authDomain`, que **tiene que ser el mismo dominio que sirve la app** (bitácora, `INF-3`): por eso alcanza `'self'`. Con dos direcciones, el cliente elige `authDomain` según la que se abrió (`INF-6`) |
   | `worker-src`, `manifest-src` | `'self'` | |
   | `object-src` | `'none'` | |
   | `base-uri`, `form-action` | `'self'` | |
   | `frame-ancestors` | `'none'` | |

   Esto **enmienda `tech §8`**, que pedía `script-src 'self'` a secas: con eso Google y App Check no andan. Sin `upgrade-insecure-requests`: Hosting ya sirve solo por HTTPS, y la directiva rompería el emulador por `http`.
2. **Cabeceras extra:**
   - `X-Content-Type-Options: nosniff`;
   - `Referrer-Policy: strict-origin-when-cross-origin`;
   - `X-Frame-Options: DENY`, para navegadores sin `frame-ancestors`;
   - `Permissions-Policy` que apaga cámara, micrófono, geolocalización y pagos;
   - `Cross-Origin-Opener-Policy: same-origin-allow-popups`. `same-origin` cortaría el canal con el popup de Google.
3. **Caché: `**` primero y excepciones después.** `**` lleva `no-cache` por defecto, así que las rutas reescritas a `index.html`, `sw.js`, el manifest y `theme-init.js` se revalidan siempre. Las excepciones:
   - `/assets/**`, con hash de contenido: un año, `immutable`;
   - `/icons/**`: un día, `must-revalidate`.

   Las reglas se pisan: para la misma cabecera gana la posterior. Se verificó en el emulador, y un orden invertido lo atrapa `check-hosting.mjs`.
4. **`/__/**` no se toca en `rewrites`.** Hosting reserva ese espacio y lo atiende antes que los `rewrites`. El emulador no implementa `/__/auth`: ahí `/__/auth/handler` cae en el rewrite, y localmente no hace falta, porque Auth usa su propio emulador. Excluirlo con un `regex` necesitaría lookahead, que RE2 (el motor de Hosting) no tiene. El service worker ya lo excluye (FE-8). Se verifica en producción en `REL-1`.
5. **La E2E corre bajo la CSP de producción.** `vite preview` sirve las cabeceras globales de `firebase.json` con `src/build/hostingHeaders.ts`. Cada test de Playwright falla si el navegador reporta una violación de CSP. Se agrega el login con Google contra el popup del emulador de Auth. Los orígenes de los emuladores van a `connect-src` y a `frame-src`, por el iframe del emulador de Auth.
6. **Chequeo de cabeceras en CI** (`scripts/check-hosting.mjs`, en el emulador de Hosting). En Windows ese emulador no aplica `headers`: `glob-slasher` convierte `**` en `\**`. En local se verificó parcheando ese módulo solo para la prueba.

## Criterio → test

| Criterio | Test |
| --- | --- |
| Cada cabecera de `firebase.json` | `src/build/hostingHeaders.test.ts` (unit, parsea `firebase.json`) |
| Rewrite SPA | Unit + `check-hosting.mjs` |
| `/__/` reservado | Producción, `REL-1` (el emulador no lo implementa) |
| Caché por tipo de archivo y orden de reglas | Unit + `check-hosting.mjs` en CI |
| Google funciona bajo la CSP | `e2e/google-login.spec.ts` |
| Ninguna pantalla viola la CSP | Guarda en `e2e/fixtures.ts`, en cada test |

## Tareas

- [x] T1 · Test de `firebase.json` → verlo fallar → cabeceras y caché.
- [x] T2 · `hostingHeaders.ts` (cabeceras globales + orígenes de emulador) con su test; `vite.config` `preview.headers`.
- [x] T3 · E2E: guarda de violaciones de CSP y login con Google; verlos fallar con una CSP rota.
- [x] T4 · Emulador de Hosting: cabeceras y caché (`check-hosting.mjs`). `/__/auth/handler` no se puede probar ahí (decisión 4).
- [x] T5 · Enmienda de `tech §8`, gate y cierre.
