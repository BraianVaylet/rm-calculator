# TEST-1 — E2E del camino crítico (plan y tareas)

**Objetivo:** probar en un navegador real, contra el build de producción y los emuladores, el criterio de éxito de 000. Una persona nueva se registra, encuentra sus 11 ejercicios y ve la carga de un porcentaje en **≤ 3 toques** desde la Home. Además, lo que se carga sin señal se sincroniza al volver.

**Spec:** [`spec.md`](spec.md) (criterio de éxito, FUN-A1) · [`../006-offline/spec.md`](../006-offline/spec.md) (OFF-A1–A4, A8) · DoD de `TEST-1` en [`docs/ACTION_PLAN.md`](../../docs/ACTION_PLAN.md).

## Decisiones

1. **`@playwright/test` 1.65.1** (devDependency, ya prevista en `plan.md` §Dependencias). La 1.65.2 tiene menos de dos semanas publicada.
2. **Contra el build de producción** (`vite build` + `vite preview` en :4173), no contra `vite dev`. Así se prueban el service worker y el precache de FE-8. El build lleva `VITE_USE_EMULATORS=true`: nunca apunta al proyecto real (Art. V).
3. **`pnpm test:e2e`** envuelve Playwright en `firebase emulators:exec --only auth,firestore`, igual que `pnpm test`. Cada corrida arranca con emuladores vacíos.
4. **Fuera del gate.** El gate sigue siendo `lint && typecheck && test`: la E2E necesita bajar un navegador y un build completo. Se corre antes de mergear y en `REL-1`.
5. **Dos proyectos, los dos en Chromium:**
   - `pixel-7`: el dispositivo de Playwright.
   - `iphone`: el viewport y el táctil del iPhone 15, pero con motor Chromium.

   WebKit en Windows no es Safari: no prueba nada que la instalación real en iPhone no tenga que probar igual (manual, `REL-1`).
6. **Usuario por corrida**, con email único y contraseña generada en el test. No hay credenciales en el repo.
7. **Sin red con `context.setOffline(true)`.** Corta también el emulador, como el modo avión. Que el registro llegó al servidor se comprueba con la REST del emulador (`Authorization: Bearer owner`), no a través de la app.
8. **Toques contados**: se cuentan los `tap()` desde la Home hasta ver el peso en el dial. El test falla si pasan de 3.

## Archivos

- `playwright.config.ts`: los dos proyectos, `webServer` con build + preview y `baseURL` 127.0.0.1:4173.
- `e2e/critical-path.spec.ts`: registro → Home → detalle → 85 %.
- `e2e/offline.spec.ts`: alta de registro sin red → aviso → sincroniza → recarga sin red.
- `e2e/helpers.ts`: registrar usuario, sin scroll horizontal, contador de toques, lectura del emulador.
- `package.json` (script `test:e2e`), `tsconfig.json` (incluye `e2e` y la config), `.gitignore` (ya ignora `playwright-report/` y `test-results/`).

## Criterio → test

| Criterio | Test |
| --- | --- |
| Éxito 000: 11 ejercicios precargados y carga en ≤ 3 toques | `critical-path` · «registro, Home con 11 y 85 % en ≤ 3 toques» |
| FUN-A1: sin scroll horizontal desde 320 px | `critical-path` · «sin scroll horizontal a 320 y 360 px» (login, registro, Home, detalle) |
| OFF-A2, A4: alta sin red al instante con aviso | `offline` · «registro sin red» |
| OFF-A3: sincroniza solo al volver | `offline` · el mismo, con lectura del emulador |
| OFF-A1, A8: abre sin red con los datos | `offline` · «recarga sin red» |

## Tareas

- [x] **T1 · Infra.** `pnpm add -D -E @playwright/test@1.65.1`; bajar Chromium (`playwright install chromium`); config, script y tsconfig.
- [x] **T2 · Camino crítico.** Escribir los tests y verlos fallar por la razón correcta: el selector o el valor esperado, no la infraestructura. Después, verlos pasar.
- [x] **T3 · Offline.** Ídem.
- [x] **T4 · Mutaciones.** Romper la app y ver que la E2E lo atrapa:
  - la precarga crea 10 ejercicios en vez de 11;
  - la calculadora calcula mal el porcentaje;
  - la escritura espera al servidor;
  - el aviso de pendientes no aparece;
  - `navigateFallback: null`. Borrar la línea no sirve: el plugin pone `index.html` por defecto.
- [x] **T5 · Gate**, `pnpm test:e2e` en verde, y cierre.
