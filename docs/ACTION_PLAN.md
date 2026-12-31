# Plan de acción — RM Calculator (nombre provisorio)

Webapp mobile-first para registrar RMs de CrossFit y calcular cargas por porcentaje. Derivada de bv-cross, **desde cero**, sobre **Firebase** (Auth + Firestore + Hosting) con **Google y email/contraseña**.

Tareas pequeñas, priorizadas y **autocontenidas**: cada una se puede tomar sin leer las demás ni la conversación que las originó.

**IDs:** `DEC` decisiones · `INF` infraestructura · `DOM` dominio puro · `UI` design system · `DATA` puertos y adaptadores Firebase · `FE` pantallas · `TEST` calidad · `REL` lanzamiento.
**Prioridad:** `P0` bloqueante (MVP) → `P1` necesario → `P2` mejora.
**Estado:** `[ ]` pendiente · `[~]` en curso · `[x]` hecho · 👤 la hace el autor (consola, cuentas, credenciales).

---

## Antes de empezar cualquier tarea

1. Leer [`CLAUDE.md`](../CLAUDE.md) y [`specs/constitution.md`](../specs/constitution.md).
2. Leer los documentos que la tarea referencia (`spec.md` **y** `tech.md` de la feature).
3. Tareas `FE-*` y `DATA-*` de una feature nueva: si no existen, escribir primero `specs/NNN/plan.md` (stack, archivos, deps justificadas, verificación constitucional, tabla criterio → test) y `specs/NNN/tasks.md` (pares test → implementación). Ver [`specs/README.md`](../specs/README.md).
4. **TDD siempre** (Art. VIII, skill `tdd`): el test se escribe primero y **se lo ve fallar** por la razón correcta.
5. Gate para cerrar: `pnpm lint && pnpm typecheck && pnpm test` en verde (Art. VII).
6. Al terminar: skill de proyecto `/cerrar-tarea` → marca `[x]` acá con una nota corta y agrega la entrada en [`BITACORA.md`](BITACORA.md).
7. Si toca auth, reglas, datos o entrada del usuario: `/security-review` antes de mergear.

**Reglas que no se rompen** (detalle en `CLAUDE.md`):
- Ningún acceso a Firestore/Auth fuera de `src/data/firebase/`. La UI solo ve **puertos**.
- Ningún límite ni regla de negocio fuera de `src/domain/`. Los límites viven en **un solo** módulo y las reglas de Firestore se testean contra él.
- Ninguna escritura espera al servidor para actualizar la UI (offline-first, spec 006).
- Ningún color crudo: solo tokens de `design-system/tokens.css`.
- Ninguna regla de Firestore se despliega sin tests de caso permitido **y** denegado.

---

## Mapa de dependencias

```
DEC-1 ─► INF-1 ─► INF-2 ─┬─► DOM-* (paralelizables entre sí)
                         ├─► UI-1 ─► UI-2 ─► UI-3 ─► UI-4
                         └─► DATA-1 ─► DATA-2 ─► DATA-3 ─► DATA-4..7
INF-3 👤 ─► DATA-2 (config real) ─► REL-*
DOM + UI + DATA ─► FE-1 ─► FE-2 ─► FE-3 ─► FE-4 ─► FE-5 ─► FE-6 ─► FE-7 ─► FE-8
```

Orden de features según `specs/README.md`: **000 → 007 (tema/acento) → 001 → 003 → 004 → 005 → 002 → 006 → resto de 007**. La spec 006 condiciona la capa de datos desde el día 1: leer `specs/006-offline/tech.md` antes de `DATA-6`.

---

# Fase 0 — Decisiones y entorno · P0

### `[x] DEC-1` · Decisiones de fundaciones
**Objetivo:** cerrar las decisiones abiertas de `specs/README.md` que bloquean empezar.
**Resultado:** registradas en [`BITACORA.md`](BITACORA.md) (2026-12-12). Resumen:
- Plataforma: **Firebase** (Auth + Firestore + Hosting). Acceso a datos: **cliente directo bajo Security Rules**. Sin Cloud Functions (Art. V).
- Identidad: **Google + email/contraseña** (spec 001 completa).
- Estilos: **CSS propio** — `design-system/tokens.css` + `design-system/components/bundle.css`, sin Tailwind.
- Código: **desde cero**; bv-cross solo como consulta, nunca copia.
- `design-system/` es **canónico** y manda sobre `specs/design-system.md` donde difieran.
- Región Firestore propuesta: `southamerica-east1` (São Paulo) — **irreversible**, se confirma en `INF-3`.

### `[x] DEC-2` · Nombre y marca del producto · P1
_(Hecho. Nombre «RM-DQ» (2026-12-16) en `brand.ts`, manifest (`name` y `short_name`), `<title>`, header y `<title>` de los SVG; el dibujo del ícono no cambia y no hay wordmark. APA-A10 enmendado con test. Ver BITACORA.md.)_
**Objetivo:** definir nombre, wordmark, ícono y acento por defecto.
**Referencia:** `design-system/assets/Brand/`, `specs/007-apariencia-instalable/spec.md` (APA-A10).
**DoD:** nombre decidido · `brand.ts`, `manifest`, `<title>` y logo actualizados · entrada en la bitácora.

### `[x] DEC-3` · Enmienda v2 de la constitución
_(Hecho. Constitución v2: Art. II apunta a `design-system/` y a la escala `load-1..5`; Art. V fija Firebase sin Cloud Functions. `specs/design-system.md` marcado como histórico, con las secciones que siguen vigentes. CAL-A7, spec 005 §3, APA-A4 y 007 tech §1 enmendados. Ver BITACORA.md.)_
**Objetivo:** reflejar DEC-1 en `specs/constitution.md` (historial de enmiendas) y marcar `specs/design-system.md` como reemplazado por `design-system/`.
**Diferencias a resolver explícitamente:** 5 acentos neón con cian por defecto (no 6 con naranja) · Archivo + IBM Plex Mono (no serif) · escala de carga `load-1..5` de `design-system/03-carga.md` (reemplaza la escala HSL de spec 005 §3) · APA-A4 pasa a "5 opciones".
**DoD:** enmienda v2 con fecha · `specs/design-system.md` con aviso al inicio apuntando a `design-system/README.md` · specs 005 y 007 con nota de enmienda donde aplique.

### `[x] INF-1` · Repositorio y gate
_(Hecho. Vite 8.4.0 + React 19.3.1 + TS 7.0.2 nativo + React Router 8.5.3 + Zod 4.6.7 + Vitest 5.1.2 + Biome 2.6.9, versiones exactas y con ≥ 2 semanas publicadas (`minimumReleaseAge` en `pnpm-workspace.yaml`). Deps justificadas en `specs/000-fundaciones/plan.md`. `lint`, `typecheck` y `test` en verde (1 test, visto fallar primero). Biome rechaza `firebase/*` fuera de `src/data/firebase/` (probado). Bundle inicial 68,6 KB gz. `pnpm test` todavía sin emuladores: los suma INF-2. Ver BITACORA.md.)_
**Objetivo:** proyecto único (sin monorepo: no hay servidor propio) listo para trabajar.
**Archivos:** `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `vite.config.ts`, `biome.json`, `vitest.config.ts`, `index.html`, `src/main.tsx`, `.gitignore`, `.env.example`, `.nvmrc`
**Stack:** Node 24 LTS · pnpm · Vite · React 19 · TypeScript `strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` · React Router · Zod · Vitest + Testing Library + jsdom · Biome. Cada dependencia justificada en `specs/000-fundaciones/plan.md` (Art. III).
**Scripts:** `dev`, `build`, `preview`, `typecheck`, `lint`, `test` (todo, con emuladores), `test:unit` (sin emuladores), `emulators`.
**DoD:** `pnpm install` limpio · `pnpm lint`, `pnpm typecheck`, `pnpm test:unit` en verde con un test trivial · `pnpm dev` levanta en :5173 · versiones fijadas · `.env.example` con todas las `VITE_FIREBASE_*`.

### `[x] INF-2` · Firebase local (emuladores)
_(Hecho. firebase-tools 15.37.0, firebase 13.4.0 y @firebase/rules-unit-testing 6.0.0 (las versiones del plan tenían menos de dos semanas). `demo-rm-calculator`, deny-all, proyecto Vitest `emulator`. `pnpm test` = `emulators:exec` con 487 tests (483 unit + 4 emulator); `pnpm emulators` levanta auth :9099, firestore :8080, hosting :5000 y UI :4000. Mutación probada: dejar leer al dueño hace fallar el test de reglas. Ver BITACORA.md.)_
**Objetivo:** dev y tests nunca tocan recursos reales (Art. V).
**Archivos:** `firebase.json`, `.firebaserc`, `firestore.rules` (deny-all), `firestore.indexes.json`, `vitest.workspace.ts` (proyectos `unit` y `emulator`)
**Prerrequisito 👤:** instalar **Java 21** (el emulador de Firestore lo exige; hoy no está en la máquina).
**Cómo:** `firebase-tools` como devDependency. Proyecto `demo-rm-calculator` (prefijo `demo-` = no puede tocar recursos reales). Emuladores: auth :9099, firestore :8080, hosting :5000, UI :4000. `pnpm test` = `firebase emulators:exec --only auth,firestore`.
**Referencia:** `specs/000-fundaciones/tech.md` §7, §9.
**DoD:** `pnpm emulators` levanta · un test de reglas prueba que deny-all niega lectura anónima y de dueño · `pnpm test` corre ambos proyectos.

### `[x] INF-3` 👤 · Proyecto Firebase real
_(Hecho. Proyecto `rm-calculator-bv` en plan **Spark** (sin facturación: no hay costo posible, la alerta de presupuesto no aplica). Firestore nativo en `southamerica-east1`; Auth con Google y correo/contraseña, protección contra enumeración y dominios autorizados solo de Hosting, verificados contra la API pública; web app registrada; App Check con reCAPTCHA Enterprise en monitoreo. Alias `prod` en `.firebaserc`. Enforcement de App Check queda en `SEC-1`, después del primer deploy. Ver BITACORA.md.)_
**Objetivo:** entorno de producción configurado. **Lo hace el autor en la consola**; Claude guía paso a paso (MCP `firebase` para verificar).
**Pasos:**
1. Crear proyecto (plan Blaze recomendado por App Check + alertas; con alerta de presupuesto **antes** de nada). _Se eligió Spark: sin cuenta de facturación no hay cargos; si algún día pasa a Blaze, la alerta de presupuesto va antes que nada._
2. Firestore en modo nativo, región **`southamerica-east1`** (confirmar: es permanente).
3. Authentication: habilitar **Google** y **Email/Password**; "Una cuenta por dirección de email"; **protección contra enumeración de emails** activada; plantillas de email en español.
4. Dominios autorizados: solo el de Hosting (+ el custom si hay).
5. App Check con reCAPTCHA Enterprise; enforcement en Firestore y Auth tras validar.
6. Registrar la web app y copiar la config pública a `.env.local` (nunca commitear).
**Referencia:** `specs/001-identidad/tech.md` §7, constitución Art. IV.5.
**DoD:** checklist completo anotado en la bitácora (sin valores secretos) · `firebase projects:list` muestra el proyecto.

### `[x] INF-4` · CI/CD en GitHub Actions · P1
_(Hecho. CI en cada PR y en `main`: gate con emuladores, build y tamaño del bundle, y E2E. Dependabot con cooldown de 14 días. Deploy por Workload Identity Federation (job de `ci.yml` desde SEC-1), solo `refs/heads/main` de este repo y environment `production`. Primer deploy de `main` (run 49153678355): reglas, índices y hosting en `rm-calculator-bv`, con 4 roles en la cuenta de servicio. Ver BITACORA.md y `specs/000-fundaciones/inf-4.md`.)_
**Archivos:** `.github/workflows/ci.yml`, `.github/dependabot.yml`
**Cómo:** en cada PR → lint + typecheck + `pnpm test` con emuladores (Java 21 para el emulador de Firestore) + tamaño de bundle en el resumen. En `main` → `firebase deploy --only firestore:rules,firestore:indexes,hosting` con credencial de servicio como secreto (preferir Workload Identity Federation).
**Referencia:** `specs/000-fundaciones/tech.md` §10.
**DoD:** PR de prueba en verde · deploy de `main` publicado · ningún secreto en el repo.

### `[x] INF-5` · Hosting endurecido · P1
_(Hecho. CSP con los orígenes reales del SDK y URLs exactas; cabeceras de seguridad; caché `no-cache` por defecto, assets immutable e íconos a un día. Test unitario de `firebase.json` (15), `check-hosting.mjs` en CI contra el emulador de Hosting, y la E2E bajo la CSP de producción, con login con Google por popup: 8 tests sin violaciones. `/__/auth` reservado: se verifica en `REL-1`. Ver BITACORA.md y `specs/000-fundaciones/inf-5.md`.)_
**Archivos:** `firebase.json` (`hosting.headers`, `rewrites`)
**Contenido:** SPA rewrite a `index.html`; CSP estricta de `000 tech §8` con `connect-src` limitado a los orígenes de Firebase Auth/Firestore/App Check y `font-src 'self'` (fuentes self-hosted); `frame-ancestors 'none'`; nosniff; referrer-policy; caché por tipo de archivo. Excluir `/__/auth/**` del rewrite y del service worker.
**DoD:** test que parsea `firebase.json` y verifica cada cabecera · login con Google funciona bajo la CSP en el emulador de hosting.

### `[~] INF-6` · Dominio propio · P1
_(En curso. Código hecho el 2026-12-30 en `feat/dominio-propio`, con el gate y la E2E en verde. Faltan los pasos 👤 y publicar. Ver BITACORA.md.)_
**Objetivo:** la app se abre desde `rmdontquit.site` y también desde la dirección de Firebase, donde están las PWA ya instaladas.
**Archivos:** `src/data/firebase/config.ts`, `src/data/firebase/app.ts`, `src/domain/brand.ts`, `src/ui/appQr.ts` + tests y E2E
**Pasos del autor 👤, antes de mergear a `main`:**
1. DNS del dominio con los registros que da Hosting, hasta ver «Conectado».
2. `rmdontquit.site` en los dominios autorizados de Auth, en el cliente OAuth web (origen y `/__/auth/handler`), en la clave de API si restringe por sitio y en la clave de reCAPTCHA. Se agrega: la dirección de Firebase queda en todos.
3. La variable `VITE_FIREBASE_AUTH_DOMAIN` **no se cambia**: es la de la dirección de Firebase.
**DoD:** `authDomain` según la dirección abierta, con test · link, QR y vista previa con la dirección nueva · login con Google probado en las dos direcciones, en el navegador y en la PWA instalada 👤.

---

# Fase 1 — Dominio puro · P0 · **TDD estricto**

> Sin I/O, sin React, sin Firebase. Cobertura objetivo 100 % de ramas. Lugar más barato para encontrar un bug.

### `[x] DOM-1` · Límites y esquemas
_(Hecho. 57 tests: tablas de límites, fecha existente (incluye 1900-02-29 y 2026-04-31), esquemas Zod de cuenta, ejercicio y registro con los mensajes de las specs. Ver BITACORA.md.)_
**Archivos:** `src/domain/limits.ts`, `src/domain/schemas.ts` + tests
**Referencia:** `specs/000-fundaciones/tech.md` §4
**DoD:** tablas de límites (máximo pasa / máximo + 1 falla) para cada campo · fecha existente (`2024-02-29` sí, `2026-02-29` no, `2026-1-01` no) · email normalizado · regex de alias con `\p{L}`.

### `[x] DOM-2` · Errores
_(Hecho. 20 tests: los 11 códigos con su mensaje literal, `EMAIL_TAKEN` marca `fields.email`, `fromZodError` y `toAppError` (FUN-A10). Ver BITACORA.md.)_
**Archivos:** `src/domain/errors.ts` + test
**Referencia:** `000 tech` §5 (catálogo completo, textos exactos)
**DoD:** `AppError` tipado con `code` · un test por código con su mensaje literal · `fromZod()` arma `fields`.

### `[x] DOM-3` · Formato es-AR y fecha local
_(Hecho. 21 tests. `todayLocal` probado con TZ de Buenos Aires a las 22:30; mutación a UTC detectada. Ver BITACORA.md.)_
**Archivos:** `src/domain/format.ts` + test
**Contenido:** `parseDecimal` (coma o punto), `formatKg` (máx. 2 decimales, `56,25`), `formatDate` (`dd/mm/aaaa`), `todayLocal()` (nunca UTC).
**DoD:** casos con TZ forzada a `America/Argentina/Buenos_Aires` y a `UTC` cerca de medianoche.

### `[x] DOM-4` · Alias desde perfil de Google
_(Hecho. 12 tests, incluidos NFC con tilde combinante y corte sin partir pares sustitutos; dos mutaciones detectadas. Ver BITACORA.md.)_
**Archivos:** `src/domain/alias.ts` + test
**Referencia:** `specs/001-identidad/tech.md` §4, IDN-A10
**DoD:** nombre con emojis, sin nombre (usa lo previo al @), colapso de espacios, recorte a 40, fallback "Atleta".

### `[x] DOM-5` · Ejercicios
_(Hecho. 25 tests: precarga, orden con colación `es`, imagen de técnica con guarda de prototipo (mutación detectada) y `toListItem`. Modelos en `src/domain/models.ts`. Ver BITACORA.md.)_
**Archivos:** `src/domain/exercises.ts`, `src/domain/defaults.ts` + tests
**Referencia:** `specs/003-ejercicios/tech.md` §1, EJE-A1, A4, A21
**DoD:** 11 ejercicios precargados con RM inicial 20 kg · orden alfabético sin mayúsculas ni acentos · `techniqueImageFor(name)` matchea ignorando mayúsculas y espacios en extremos.

### `[x] DOM-6` · Registros y vigente
_(Hecho. 31 tests: orden y desempate (mutación detectada), vigente, modo gimnástico, único registro y payload del formulario. Ver BITACORA.md.)_
**Archivos:** `src/domain/entries.ts` + test
**Referencia:** `specs/004-registros/tech.md` §1, REG-A5–A7
**DoD:** `currentOf(entries)` (fecha desc, luego `createdAt` desc) · parseo de formulario por modo (gimnástico descarta kg, común descarta reps) · `canRemoveEntry` (no el único).

### `[x] DOM-7` · Calculadora y nivel de carga
_(Hecho. 37 tests: casos literales de CAL-A9, % personalizado 1–200 con "—", chips, preferencia `bv-round` y `loadLevel`. Ver BITACORA.md.)_
**Archivos:** `src/domain/calculator.ts`, `src/domain/load.ts` + tests
**Referencia:** `specs/005-calculadora/tech.md` §1–2, `design-system/03-carga.md`
**DoD:** casos CAL-A9 literales (85 % de 100 = 85; 80 % de 72,5 con 2,5 = 57,5; `56,25000000000001` → `56,25`) · redondeo Exacto/1,25/2,5/5 · % libre >0 y ≤200 · `loadLevel(pct)` con los cortes 60/75/85/94 de la tabla.

### `[x] DOM-8` · Acento derivado
_(Hecho. 47 tests. `accent` y `accent-strong` reproducen la tabla; `accent-ink` sigue la regla escrita contra `raised` en ambos temas y no los hex de la tabla. Desvío en BITACORA.md.)_
**Archivos:** `src/domain/accent.ts` + test
**Referencia:** `design-system/02-acento.md`
**DoD:** los 5 acentos · `accent-ink` iterado hasta ≥ 4,5:1 contra `surface` y `raised` en ambos temas · test de contraste WCAG para cada par de la tabla de `design-system/README.md`.

---

# Fase 2 — Design system en React · P0

> CSS propio: `tokens.css` + `bundle.css` (clases `bv-*`). Cada componente React emite esas clases; **no** se escriben estilos nuevos salvo que falten en `bundle.css` (y entonces se agregan ahí, solo con tokens). Usar skill `frontend-design` para dirección visual y `web-design-guidelines` al terminar cada componente.

### `[x] UI-1` · Tokens, fuentes y anti-parpadeo
**Archivos:** `src/styles/{tokens.css,bundle.css,fonts.css}`, `public/fonts/*.woff2`, `public/theme-init.js`, `index.html`
**Referencia:** `design-system/04-implementacion.md` §1–3, `specs/007-apariencia-instalable/tech.md` §1–2
**Cómo:** actualizar primero `accent-ink` en `design-system/tokens.css` y `02-acento.md` con los valores de `DOM-8` (ver bitácora). Copiar tokens y bundle desde `design-system/` (fuente de verdad, no editar la copia a mano: script `pnpm sync:ds`). Archivo 400/500/600 e IBM Plex Mono 500/600 **self-hosted** (CSP `'self'` + offline). `theme-init.js` síncrono en `<head>`: lee `bv-theme` / `prefers-color-scheme`, aplica `data-theme`, `theme-color` y el acento con la misma matemática que `DOM-8`.
**DoD:** APA-A1, A2 · test de paridad: `theme-init.js` y `accent.ts` producen las mismas variables · sin FOUC en recarga con throttling (verificación manual con `chrome-devtools`).
**Resultado (2026-12-12):** `accent-ink` corregido en `design-system/` (aprobado), copias con `pnpm sync:ds` y test de igualdad, fuentes con Fontsource (5 woff2, ~73 KB), `public/theme-init.js` con paridad 5 acentos × 2 temas. Verificado en el navegador integrado: el script corre antes del bundle y aplica tema, `theme-color` y acento guardados. La recarga con throttling queda para `REL-1` (ver bitácora).

### `[x] UI-2` · Componentes base
**Archivos:** `src/ui/{Button,IconButton,Field,Card,Alert,Badge,Spinner,Skeleton,EmptyState,BackLink,Segmented,Modal,ConfirmDialog,Icons,Logo}.tsx` + tests de los que tienen comportamiento
**Referencia:** `design-system/components/*/README.md` (+ `preview.html` como referencia visual)
**DoD:** Button `loading` → `aria-disabled` y sin doble disparo · Field con label asociado y error/hint · Modal cierra con Escape y tocando afuera, bloquea scroll, atrapa el foco · ConfirmDialog con loading · íconos de `design-system/assets/Icons` inline con `currentColor` · cada uno revisado en claro/oscuro.
**Resultado (2026-12-12):** 15 componentes en `src/ui/` con 72 tests. Modal sobre `<dialog>` nativo con `showModal()`; íconos con test de paridad contra los SVG del design system; adaptaciones propias en `src/styles/app.css`. Verificado en el navegador integrado a 320, 360 y 720 px, claro y oscuro. Segmented subido a 44 px por decisión del autor (ver bitácora).

### `[x] UI-3` · Shells, router y guardas
**Archivos:** `src/app/{router.tsx,guards.tsx,AppLayout.tsx}`, `src/ui/{AuthLayout,AppHeader,AccentPicker,ThemeToggle}.tsx`, `src/pages/NotFound.tsx`
**Referencia:** `specs/000-fundaciones/spec.md` (mapa de pantallas, FUN-A1–A6), `specs/007` APA-A4–A6
**DoD:** rutas privadas redirigen a `/login` recordando destino y vuelven tras login · rutas de auth con sesión redirigen · spinner de pantalla completa mientras se resuelve la sesión · 404 con texto literal · AccentPicker con 5 opciones, Escape y click afuera · tests con `AuthService` fake.
**Resultado (2026-12-12):** router con el mapa de pantallas y páginas provisorias (se reemplazan en FE-1..6), guardas con destino validado, sesión con una sola suscripción, ThemeProvider, header y 404. Adelanta de `DATA-1` el puerto `AuthService`, su fake y `RepositoriesContext`. Verificado en el navegador integrado a 360 px, claro y oscuro.

### `[x] UI-4` · Componentes de dominio
_(Hecho. ExerciseRow, HistoryRow, PercentGrid, LoadDial y LoadScale sobre el markup del design-system; `Icon` suma `label` para íconos con significado y el dominio suma `loadLabel`. 450 tests (+42); 5 mutaciones probadas (tope del arco al 100 %, sentido del arco, modo gimnástico en las dos filas, regla de movimiento reducido). Verificado a 320/360 px en claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/ui/{ExerciseRow,HistoryRow,PercentGrid,LoadDial,LoadScale}.tsx` + tests
**Referencia:** READMEs de cada componente en `design-system/components/`, `specs/005` CAL-A3, A6, A7
**DoD:** LoadDial con `aria-label` completo, arco 0–100 % (lleno por encima), nivel con palabra visible, sin transición con `prefers-reduced-motion` · PercentGrid 65/75/80/85/90/95 en 3 columnas · cifras en `bv-num`.

---

# Fase 3 — Puertos y adaptadores Firebase · P0

### `[x] DATA-1` · Puertos, fakes e inyección
_(Hecho. `AccountRepository`, `ExercisesRepository`, `WriteResult` y `SnapshotMeta` en `ports.ts`; `MemoryBackend` en memoria con red simulada; contrato compartido `runDataContract` (19 casos) que en DATA-5/DATA-6 corre contra Firestore; `createExerciseSchema` y `domain/commands.ts` para que todas las implementaciones validen igual. 483 tests (+33); 9 mutaciones del fake, todas detectadas (una recién después de reforzar el contrato). Ver BITACORA.md.)_
**Ya hecho en `UI-3`:** `AuthService` + `AuthUser` en `ports.ts`, `FakeAuthService` en `src/test/fakes.ts` y `RepositoriesContext` con `auth`. Falta el resto de los puertos y el test de contrato.
**Archivos:** `src/data/ports.ts`, `src/data/RepositoriesContext.tsx`, `src/test/fakes.ts`
**Referencia:** `specs/000-fundaciones/tech.md` §2 (firmas exactas: `AuthService`, `AccountRepository`, `ExercisesRepository`, `WriteResult`, `meta.pending`)
**DoD:** fakes en memoria que cumplen los mismos contratos (incluido `synced`) · test de contrato compartido que luego corre también contra los adaptadores reales.

### `[x] DATA-2` · Inicialización de Firebase
_(Hecho. `parseFirebaseEnv` (pura, 8 tests) y `initFirebase`/`getFirebase` con caché persistente multi-pestaña, emuladores en dev/test y App Check en producción. Integración contra emuladores (2 tests); 497 tests en total. Mutaciones: sin conectar Auth o Firestore al emulador, falla. Verificado en el navegador: IndexedDB creada, dos pestañas a la vez, todo el tráfico a 127.0.0.1. Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/app.ts`, `src/data/firebase/config.ts`
**Cómo:** SDK modular. `initializeFirestore` con `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`. En dev/test conecta a emuladores; en prod activa App Check. Config desde `import.meta.env.VITE_FIREBASE_*` validada con Zod.
**Referencia:** `specs/006-offline/tech.md` §1
**DoD:** test de config (falla clara si falta una variable) · la app arranca contra emuladores.

### `[x] DATA-3` · Security Rules ⭐
_(Hecho. R1–R5 en `firestore.rules`: dueño, campos exactos, tipos, límites, `request.time`, `createdAt` inmutable, fecha existente (bisiestos incluidos) y collection group negado. 121 tests de reglas (matriz dueño/otro/anónimo × get/list/create/update/delete en las tres colecciones + tablas de límites desde `limits.ts`); 615 tests en total. 14 mutaciones de las reglas, todas detectadas. Falta `/security-review` antes de mergear a `main`. Ver BITACORA.md.)_
**Archivos:** `firestore.rules`, `tests/rules/*.test.ts`
**Referencia:** `000 tech` §3, §6 (R1–R5), `004 tech` §3
**Modelo:** `users/{uid}`, `users/{uid}/exercises/{exerciseId}`, `users/{uid}/exercises/{exerciseId}/entries/{entryId}`.
**DoD:** matriz dueño / otro usuario / anónimo × get / list / create / update / delete para cada colección · tablas de límites importadas de `src/domain/limits.ts` (máx. pasa, máx.+1 falla) · `createdAt`/`updatedAt` = `request.time` · campos extra rechazados · `createdAt` inmutable · consultas cruzadas (collection group) negadas.

### `[x] DATA-4` · AuthService ⭐
_(Hecho. `createAuthService` sobre Firebase Auth con mapeo completo a `AppError`, Google por popup o redirect (instalada / popup bloqueado), cancelación → `null`, reset anti-enumeración y logout/baja que cierran Firestore y borran su IndexedDB. La app ya arranca con el AuthService real; cuenta y ejercicios siguen provisorios. 50 tests nuevos (42 unit + 8 de integración con el emulador), 665 en total. 9 mutaciones, todas detectadas. Verificado en el navegador contra emuladores. Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/authService.ts`, `src/data/firebase/authErrors.ts` + tests (unit del mapeo + integración con emulador)
**Referencia:** `specs/001-identidad/tech.md` completo, `002 tech` §2 (reauth)
**DoD:** registro con email + verificación enviada · Google con popup, **redirect** en standalone o popup bloqueado · cancelación → `null` sin error · `sendPasswordReset` resuelve igual exista o no · mapeo de cada error de Firebase a `AppError` (`BAD_CREDENTIALS` único para credencial mala y email inexistente, `USE_ORIGINAL_METHOD`, `RATE_LIMITED`, `NETWORK`) · `signOut` llama `terminate` + `clearIndexedDbPersistence`.

### `[x] DATA-5` · AccountRepository
_(Hecho. `createAccountRepository`: precarga en una transacción (perfil + 11 ejercicios + 11 registros), `getProfile` y `deleteAllData` registros → ejercicios → perfil en lotes de ≤ 500. Borrar la identidad queda en `AuthService.deleteAccount` (DATA-4), orquestado en FE. La app ya usa el repositorio real; ejercicios sigue provisorio. 18 tests nuevos (11 unit + 7 de integración), 683 en total. 6 mutaciones, todas detectadas. Verificado en el navegador con caché persistente. Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/accountRepository.ts` + test de integración
**Referencia:** `003 tech` §3 (`ensureSeeded`), `002 tech` §2 (`deleteAllData`)
**DoD:** precarga idempotente en transacción (doble llamada concurrente → 11 ejercicios, no 22) · `deleteAllData` borra entries → exercises → user en lotes de ≤ 500 · luego `user.delete()` con `REAUTH_REQUIRED` mapeado.

### `[x] DATA-6` · ExercisesRepository ⭐
_(Hecho. `createExercisesRepository` offline-first: lotes sin transacción, ids del cliente, `current` recalculado en add/update/remove, `LAST_ENTRY`, borrado en cascada en lotes de ≤ 500, `watch*` con `includeMetadataChanges` y `pending` desde `hasPendingWrites`. Pasa el contrato de DATA-1 contra los emuladores (19 casos). La app ya usa los tres adaptadores reales; se borró `pending.ts`. 34 tests nuevos (10 unit + 24 de integración), 717 en total. 14 mutaciones detectadas. En el navegador sin red: alta en 5 ms, registro en 3 ms, sincroniza en 349 ms al volver. Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/exercisesRepository.ts`, `src/data/firebase/converters.ts` + tests de integración
**Referencia:** `003 tech` §4, `004 tech` §2, `006 tech` §2
**DoD:** pasa el test de contrato de `DATA-1` · ids generados en el cliente · **sin transacciones con lectura** (funciona offline) · `current` desnormalizado se recalcula en add/update/remove · `LAST_ENTRY` al borrar el único · borrado en cascada con `writeBatch` · `watch*` emite `meta.pending` desde `hasPendingWrites`.

### `[x] DATA-7` · PendingTracker
_(Hecho. `createPendingTracker` (cuenta, suscripción y aviso de rechazo con `AppError`), decorador `trackWrites` que registra cada `synced` sin depender de la UI, y `usePendingWrites` → `{ count, error, dismissError }` para OFF-A4/A5. `Repositories` suma `pending`; lo usan la app y los fakes. 12 tests nuevos (11 unit + 1 de integración con la composición real y una segunda instancia), 729 en total. 8 mutaciones detectadas. Ver BITACORA.md.)_
**Archivos:** `src/data/pendingTracker.ts`, `src/hooks/usePendingWrites.ts` + tests
**Referencia:** `006 tech` §3
**DoD:** casos de la tabla de tests de `006 tech` §6 (1 → 1, resuelve → 0, dos → 2, rechazo → 0 y `onError` con `AppError`).

---

# Fase 4 — Pantallas · P0

> Cada tarea: `plan.md` + `tasks.md` de la spec si no existen → tests de componente con fakes → implementación. Al terminar la pantalla: `web-design-guidelines` y revisión visual en claro/oscuro a 360 px con el navegador integrado.

### `[x] FE-1` · Identidad (spec 001)
_(Hecho. Login, registro y recuperación con textos literales; sesión con alias (perfil en caché, tope de 1,5 s y alias provisorio), vuelta del redirect de Google, precarga que se completa sola si falló. 808 tests en verde (+79), 24 mutaciones atrapadas. Verificado en navegador contra emuladores a 320 y 360 px, claro y oscuro, Google por redirect incluido. Revisión final con revisor nuevo: 2 Important corregidos. Ver BITACORA.md.)_
**Archivos:** `src/pages/{Login,Register,Recover}.tsx`, `src/ui/GoogleButton.tsx`, `src/hooks/useAuthAction.ts`
**DoD:** IDN-A1–A19 con test (salvo los manuales declarados) · un solo spinner y todos los botones deshabilitados durante la acción · textos literales de la spec.

### `[x] FE-2` · Home (spec 003)
_(Hecho. Saludo con alias, lista en orden, 3 skeletons, banner que no borra la lista, vacío con una sola salida y CTA fijo al pie con safe-area. 823 tests en verde (+15), 8 mutaciones atrapadas. Verificado contra emuladores a 320 y 360 px, claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/pages/Home.tsx`, `src/hooks/useExercises.ts`
**DoD:** EJE-A3–A8 · "Hola, {alias}" con alias provisorio si el perfil aún no existe · 3 skeletons · CTA flotante con safe-area.

### `[x] FE-3` · Nuevo ejercicio (spec 003)
_(Hecho. Alta con `EntryFields`, todos los errores en una pasada, navega al detalle sin esperar `synced` (59 ms sin red), doble toque y toque post-alta crean uno solo; Enter con «Siguiente» pasa de campo en todos los formularios y se cerraron las deudas de FE-1. 853 tests en verde (+30), 13 mutaciones atrapadas. Verificado contra emuladores a 320 y 360 px, claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/pages/NewExercise.tsx`, `src/ui/EntryFields.tsx`
**DoD:** EJE-A9–A11 · navega al detalle **sin esperar** `synced` · doble toque crea uno solo.

### `[x] FE-4` · Detalle + calculadora + historial (specs 003, 004, 005)
_(Hecho. Detalle con base elegible desde el historial, calculadora con redondeo recordado (80 % de 72,5 → 57,5, exacto 58), técnica en modal, borrar con confirmación y registrar marca nueva que pasa a ser la base, con o sin señal. 895 tests en verde (+42), 20 mutaciones atrapadas tras sumar 2 tests y borrar una guarda muerta. Verificado contra emuladores a 320 y 360 px, claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/pages/ExerciseDetail.tsx`, `src/hooks/{useExercise,useRounding}.ts`
**DoD:** EJE-A19–A21 · REG-A9–A10 · CAL-A1–A10 · redondeo persistido en `localStorage` · tocar historial cambia la base · gimnástico sin calculadora · ejercicio inexistente → estado vacío.

### `[x] FE-5` · Editar ejercicio (specs 003, 004)
_(Hecho. Nombre y metadatos con «✓ Guardado» 2 s, formularios que no pisan los snapshots remotos, historial editable en el lugar (1000 kg se precarga «1000»), único registro protegido, agregar y eliminar ejercicio; el detalle comparte `EntryForm` y el borrado. 923 tests en verde (+28), 16 mutaciones atrapadas tras sumar 2 tests. Verificado contra emuladores a 320 y 360 px, claro y oscuro, con edición sin red. Ver BITACORA.md.)_
**Archivos:** `src/pages/EditExercise.tsx`
**DoD:** EJE-A12–A18 · REG-A11–A15 · "✓ Guardado" 2 s · formularios no pisados por updates remotos (EJE-A15) · único registro no borrable.

### `[x] FE-6` · Tu cuenta (spec 002)
_(Hecho. Pantalla «Tu cuenta» con logout (confirmación con pendientes) y baja con reautenticación por contraseña o Google; `AuthUser.provider` y `PendingTracker.reset()` tras limpiar datos locales. 951 tests (+28), 24 mutaciones atrapadas, verificado contra emuladores a 320/360 px claro y oscuro. Falta verificar a mano la reauth de Google con popup. Ver BITACORA.md.)_
**Archivos:** `src/pages/Account.tsx`
**DoD:** CTA-A1–A10 · logout con pendientes pide confirmación · eliminar bloqueado con pendientes · reauth Google o contraseña · al volver atrás no se ven datos.

### `[x] FE-7` · Estado de sincronización (spec 006)
_(Hecho. `SyncStatus` con `role="status"` siempre montado y punto de acento que se aquieta con reduced-motion; `SyncErrorBanner` con «Entendido»; ambos en `AppLayout`. 958 tests (+7), 13 mutaciones atrapadas, verificado contra emuladores con un rechazo real del servidor. Ver BITACORA.md.)_
**Archivos:** `src/ui/SyncStatus.tsx`, `src/ui/SyncErrorBanner.tsx`
**DoD:** OFF-A4 (`role="status"`, punto pulsante sin animación con reduced-motion) · OFF-A5 con "Entendido".

### `[x] FE-8` · PWA instalable y offline (specs 006, 007) · P1
_(Hecho. vite-plugin-pwa 2.0.0 con autoUpdate, `skipWaiting`/`clientsClaim` explícitos y denylist `/^\/__\//`; manifest desde `BRAND`; botón «Instalar app» con prompt nativo o pasos de iOS; íconos PNG versionados. 977 tests en verde, 18 mutaciones atrapadas. Verificado con `vite preview` + emuladores: SW activo, recarga sin servidor, actualización sin espera. Lighthouse ya no tiene categoría PWA: instalabilidad verificada a mano. Ver BITACORA.md.)_
**Archivos:** `vite.config.ts` (vite-plugin-pwa, justificar dep), `src/lib/pwaInstall.ts`, `src/ui/InstallButton.tsx`, `public/icons/*`
**DoD:** OFF-A8 · APA-A7–A11 · `registerType: 'autoUpdate'` (APA-A11) · `navigateFallbackDenylist` incluye `/__/auth/` · diálogo de iOS con los pasos literales · Lighthouse PWA verde.

### `[ ] FE-9` · Reautenticación con Google por redirect en la PWA instalada (spec 002)
**Objetivo:** borrar la cuenta con Google desde la app instalada. Hoy la reautenticación es solo por popup y en standalone falla con el error genérico (deuda de FE-6 y FE-8).
**Cómo:** `reauthenticateWithRedirect` en standalone, como el login; al volver, retomar la baja donde quedó.
**DoD:** borrar la cuenta con Google en la PWA instalada (Android e iOS) · test del retorno del redirect.

---

# Fase 5 — Calidad y lanzamiento · P1

### `[x] TEST-1` · E2E del camino crítico
_(Hecho. Playwright 1.65.1 contra el build de producción + emuladores (`pnpm test:e2e`, fuera del gate), proyectos Pixel 7 e iPhone sobre Chromium: 6 tests. Precarga de 11, 85 % en 2 toques, FUN-A1 a 320/360 px, registro sin red → aviso → sincroniza → recarga sin red. 5 mutaciones atrapadas. Plan en `specs/000-fundaciones/test-1.md`. Ver BITACORA.md.)_
**Archivos:** `playwright.config.ts`, `e2e/*.spec.ts`
**Cómo:** Playwright contra `vite preview` + emuladores, viewport Pixel 7 e iPhone. Login con email (Google se prueba manual).
**DoD:** registro → Home con 11 ejercicios → detalle → tocar 85 % en **≤ 3 toques** desde la Home (criterio de éxito de spec 000) · modo avión: crear registro offline y ver que sincroniza al volver.

### `[x] TEST-2` · Trazabilidad
_(Hecho. `docs/TRAZABILIDAD.md` generado con `pnpm trace`: 107 criterios: 104 con test y 3 solo manuales (FUN-A9, IDN-A16, APA-A3); 6 con parte manual declarada en `src/build/traceability.manual.ts`. El gate falla ante un criterio huérfano o un id inexistente. Había 17 huecos (uno, `FUN-A1`, tapado por el autotest del parser); se cerraron con etiquetas y un test nuevo de OFF-A6 en registro. Gate 1002 tests. Ver BITACORA.md.)_
**Archivos:** `docs/TRAZABILIDAD.md` (o tabla en cada `plan.md`)
**DoD:** cada criterio `XXX-An` apunta a su test o está declarado manual (`000 tech` §11).

### `[~] SEC-1` · Auditoría de seguridad
_(En curso. Hecho: `/security-review` de toda la rama sin hallazgos altos ni medios; Aikido SAST con un solo hallazgo real, el disparador `workflow_run` del deploy, corregido (deploy como job de `ci.yml` y `workflows.repo.test.ts`, 3 mutaciones detectadas); dependencias: ninguna de las señaladas llega al bundle. Reglas revisadas a mano contra R1–R5 (121 tests). Contra producción: las reglas publicadas son las del repo (MCP `firebase`) y sin credenciales todo devuelve `PERMISSION_DENIED`, collection group incluido. Los scripts de emuladores fijan `--project demo-rm-calculator`. Condición de WIF verificada (`repository`, `repository_id` y `refs/heads/main`). Falta solo App Check en enforcement, tras una semana de métricas. Alertas de presupuesto: no aplican en Spark. Ver BITACORA.md.)_
**Cómo:** `/security-review` sobre toda la rama · `aikido:scan` del código generado · revisión de reglas con el MCP `firebase` · App Check en enforcement · alertas de presupuesto confirmadas _(no aplican en Spark; ver INF-3)_.
**DoD:** sin hallazgos altos abiertos · resultado en la bitácora.

### `[~] REL-1` · Primer deploy a producción
_(En curso. Deploy desde CI hecho; `/__/auth/*`, cabeceras y caché verificados en producción. Lighthouse móvil tras el fix: accesibilidad 100, buenas prácticas 77, SEO 100. Lighthouse encontró la CSP bloqueando el iframe de Auth: `authDomain` corregido a `web.app` y desplegado. También meta description, `robots.txt` y presupuesto del bundle (360 kB gzip). Falta 👤: login y app instalada en Android e iOS, `audit-website` (CLI `squirrel`), Lighthouse con sesión. Ver `specs/000-fundaciones/rel-1.md` y BITACORA.md.)_
**DoD:** `firebase deploy` desde CI · login real con Google en Android e iOS (instalada y en navegador) · `audit-website` y Lighthouse contra la URL pública · resultados en la bitácora.

---

# Fase 6 — v2: catálogo del profe y mejoras de uso · P1

> Pedido del autor del 2026-12-13. Decisiones tomadas con él en `DEC-4` (ver bitácora). Ninguna tarea `DOM`/`DATA`/`FE` de esta fase arranca antes de `DEC-5`: las specs nuevas y enmendadas van primero (proceso SDD).

## Mapa de dependencias

```
DEC-4 ─► DEC-5 ─┬─► DOM-9 ─► UI-5                          (redondeo)
                ├─► UI-6 · UI-7 · FE-10                    (chicas, sueltas)
                ├─► DOM-10 ─► FE-11                        (buscar y ordenar)
                ├─► DOM-11 ─► FE-14 ;  FE-15               (detalle)
                ├─► FE-16 ;  FE-17                         (avisos PWA)
                └─► DATA-8 ─► DATA-9 ─► DATA-10 ─► DATA-11 ─► FE-12 ─► FE-13 ─► SEC-2
todo ─► TEST-3
```

Los bloques son independientes entre sí salvo el del catálogo, que es una cadena. `FE-12` toca `Home` y `ExerciseDetail` igual que `FE-11`, `FE-14` y `FE-15`: no correrlos en paralelo sobre los mismos archivos.

## Bloque A — Decisiones y specs

### `[x] DEC-4` · Decisiones de la v2
_(Hecho. Registradas en la bitácora el 2026-12-13.)_ Resumen:
- **Admin:** una sola cuenta marcada por el documento `admins/{uid}`, que crea el autor a mano en la consola (las reglas niegan escribirlo desde el cliente). Sin custom claims: pedirían Admin SDK y una credencial de servicio.
- **Catálogo:** lo que crea el admin va **siempre** al catálogo compartido; el admin no tiene ejercicios privados. Los 11 precargados pasan a ser del catálogo, **sin RM inicial**.
- **Borrado del admin:** lógico (`deleted: true`), nunca físico, para que quien tenga datos se entere y elija **Conservar** (pasa a ser ejercicio propio, con sus registros) o **Eliminar**.
- **Datos de producción:** se borraron una vez, antes de publicar el catálogo, y se empezó limpio. Sin código de migración. **Desde entonces hay usuarios reales: no se vuelven a borrar, y todo cambio tiene que aceptar lo que ya está guardado.**
- **Redondeo «Aproximado»:** al 0,5 kg más cercano (19,2 → 19 · 21,5 → 21,5 · 15,8 → 16; el empate sube: 19,25 → 19,5). Reemplaza 1,25 / 2,5 / 5.
- **Estimación de RM:** muestra el valor y ofrece «Guardar como RM».
- **Gráfico:** eje X en tiempo real; al tocar un punto, valor, fecha y comentario si tiene.
- **Aviso de versión:** se reutiliza el de bv-bahia-archers-league tal cual: **barra inferior** con progreso, no modal (no roba el foco entre series). Enmienda APA-A11: la versión nueva ya no se aplica sola.

### `[x] DEC-5` · Specs y enmiendas de la v2
_(Hecho. Specs 008 (sale del backlog), 009 y 010 con `spec`/`tech`, y `plan`/`tasks` para 008 y 009; enmiendas en 000 tech, 003, 005, 006 tech, 007 y la constitución v3. 37 criterios nuevos quedan como pendientes con su tarea, y la trazabilidad (`PENDING_CRITERIA`) hace fallar el gate si la tarea se cierra sin tests. Gate 1013 tests, 2 mutaciones detectadas. Ver BITACORA.md.)_
**Objetivo:** dejar escrito el *qué* y el *cómo* antes de codear, con textos literales de UI.
**Archivos:**
- `specs/009-catalogo/{spec,tech,plan,tasks}.md` (nueva): admin, catálogo, vínculo usuario ↔ ejercicio del catálogo, huérfanos (Conservar/Eliminar), reglas R6–R7, criterios `CAT-An`.
- `specs/010-estimacion-rm/{spec,tech}.md` (nueva): fórmula `A / (1,0278 − 0,0278 · B)`, límites de A y B, visibilidad, «Guardar como RM», criterios `EST-An`.
- `specs/008-grafico-progresion/` ← mover desde `specs/backlog/`, resolver los dos `[NEEDS CLARIFICATION]` con `DEC-4`, sumar `tech.md`, `plan.md`, `tasks.md`.
- Enmiendas: **003** (precarga sale del usuario, §5 imágenes retiradas y EJE-A21 retirado, búsqueda y orden en la Home), **005** (redondeo Exacto/Aproximado, ubicación del selector, chips sin marca de nivel), **007** (APA-A11 → aviso con «Actualizar»; aviso de instalación al entrar), **constitución v3** (Art. IV.2: el catálogo lo escribe solo el admin y lo lee toda cuenta autenticada; los datos de cada usuario siguen siendo solo suyos).
- El design system (`PercentGrid`, `LoadDial`) **no** se toca acá: lo cambian `UI-6` y `UI-7` junto con su CSS, para que el canónico nunca diga una cosa y el CSS otra.
**Puntos a cerrar en la spec (propuesta entre paréntesis):** límites de la estimación (A 1–1000 kg, B 1–20 reps; la fórmula diverge en 37) · en un ejercicio del catálogo, ¿se puede borrar el único registro? (sí: el ejercicio sigue existiendo por el catálogo y vuelve a «Sin RM») · «Ahora no» del aviso de instalación (no vuelve a aparecer por 7 días) · orden «por carga» con gimnásticos (después de los de kg, por reps) y sin marca (al final).
**DoD:** ningún `[NEEDS CLARIFICATION]` abierto · cada criterio nuevo con su nivel de test en `tech.md` · entrada en la bitácora.

## Bloque B — Calculadora y detalle (cambios chicos)

### `[x] DOM-9` · Redondeo Exacto / Aproximado
_(Hecho. `ROUND_OPTIONS` = Exacto / Aproximado (paso 0,5), Aproximado por defecto; `bv-round` de la v1 pasa a Aproximado. La calculadora ya muestra las dos opciones (la ubicación es de UI-5). Casos del autor y empate 19,25 → 19,5 con test. Gate 1019 tests; 4 mutaciones detectadas y una equivalente que llevó a borrar una guarda muerta. Ver BITACORA.md.)_
**Archivos:** `src/domain/calculator.ts` + test
**Cómo:** `ROUND_OPTIONS = ['exact', 'approx']`, `approx` = paso 0,5. `parseRoundOption` mapea las preferencias viejas de `bv-round` (`'1.25'`, `'2.5'`, `'5'`) a `approx`; por defecto `approx`. `showExact` sigue igual (muestra el exacto cuando difiere).
**DoD:** casos literales 19,2 → 19 · 21,5 → 21,5 · 15,8 → 16 · 19,25 → 19,5 · `56,25000000000001` → `56,25` en exacto · preferencias viejas migradas · CAL-A9 reescrito en la spec 005.

### `[x] UI-5` · Selector de redondeo junto al % personalizado
_(Hecho. Fila con `flex-wrap`: medido en el navegador, a 320, 360 y 390 px el selector baja y ocupa el ancho; a 412 px (Pixel 7) entra junto al campo, alineado abajo. El campo no baja de 7,5rem. Sin scroll horizontal; claro y oscuro. Gate 1019 tests. Ver BITACORA.md.)_
**Archivos:** `src/ui/Calculator.tsx`, `src/styles/app.css`
**Cómo:** `Segmented` de dos opciones («Exacto» · «Aproximado») en la misma fila que el campo de % personalizado, que se angosta. Si a 320 px no entra con 44 px de alto táctil, la fila hace `wrap` y el selector baja: decide la verificación, no el gusto.
**DoD:** verificado a 320 y 360 px, claro y oscuro, sin desborde horizontal · tests de componente actualizados.

### `[x] UI-6` · Botones de porcentaje: sin marca de nivel y seleccionado como el historial
_(Hecho. Sin `.bv-pct__tick` en el design system, la copia y el componente; activo = borde `accent` + fondo `accent-soft`, texto `ink` y kg `ink-muted`. Test de contraste ≥ 4,5:1 en 5 acentos × 2 temas (10 casos) contra los tokens canónicos. Verificado a 320 y 360 px en claro y oscuro. Gate 1030 tests. Ver BITACORA.md.)_
**Archivos:** `design-system/components/bundle.css`, `design-system/components/PercentGrid/README.md`, `src/ui/PercentGrid.tsx` (+ `pnpm sync:ds`)
**Cómo:** se quita `.bv-pct__tick` (la línea de color de abajo se mezclaba con el acento; el nivel sigue en el dial y en `LoadScale`). Seleccionado igual que `.bv-hrow[aria-pressed="true"]`: `border-color: var(--accent)` y `background: var(--accent-soft)`, texto en `ink` y kg en `ink-muted` (nunca acento como texto).
**DoD:** contraste ≥ 4,5:1 del texto sobre `accent-soft` en los 5 acentos × 2 temas (test con `DOM-8`) · entrada en la bitácora (cambio del design system).

### `[x] UI-7` · Dial de 200 px
_(Hecho. `--size-dial` 240 → 200 px en `design-system/tokens.css` y su copia; README, api y 005 tech §4 actualizados. El skeleton del detalle no tiene dial: sin cambio. Peor caso «200 % de 999,75 kg» / «1999,5» entra en el disco a 320 px, claro y oscuro. Gate 1031 tests. Ver BITACORA.md.)_
**Archivos:** `design-system/components/bundle.css`, `design-system/components/LoadDial/README.md`, skeleton del detalle
**DoD:** 240 → 200 px en el design system y la copia sincronizada · cifra central legible a 320 px · entrada en la bitácora.

### `[x] FE-10` · Quitar las imágenes de técnica
_(Hecho. Sin botón, modal, mapa `techniqueImageFor` ni `techniqueImages.ts`; las diez WebP de `src/assets/exercises/` borradas y `webp` fuera del precache. Precache 26 → 16 entradas, 1315,18 → 1252,76 KiB (−62,4 KiB). EJE-A21 retirado de la spec, del tech y de `docs/TRAZABILIDAD.md` (143 criterios). Gate 1005 tests. Ver BITACORA.md.)_
**Archivos:** `src/ui/techniqueImages.ts` (+ test), `src/pages/ExerciseDetail.tsx`, assets de imágenes, `src/build/pwaOptions.ts` (`webp` del precache si ya no queda ninguno)
**DoD:** sin modal ni botón de técnica · assets borrados y bundle/precache más chicos (anotar cuánto) · EJE-A21 retirado de la spec y de `docs/TRAZABILIDAD.md` · gate en verde.

## Bloque C — Home: buscar y ordenar

### `[x] DOM-10` · Filtro y orden de la lista
_(Hecho. `filterByQuery`, `sortExercises`, `SORT_OPTIONS`/`DEFAULT_SORT`/`parseSortOption` en `src/domain/exercises.ts`. Carga y actualización usan la marca que muestra la fila (reps si es gimnástico, kg si no). 18 tests nuevos; 5 mutaciones detectadas. EJE-A23/A24 siguen pendientes de FE-11. Gate 1023 tests. Ver BITACORA.md.)_
**Archivos:** `src/domain/exercises.ts` + test
**Cómo:** `filterByQuery(items, q)` sin mayúsculas ni acentos, por subcadena del nombre. `sortExercises(items, 'name' | 'load' | 'updated')`: nombre con la colación `es` actual · carga = RM en kg descendente, después gimnásticos por reps, al final sin marca · actualización = fecha del registro vigente descendente, sin marca al final. Desempate siempre por nombre. Preferencia en `localStorage` (`bv-sort`), parseada con fallback a `name`.
**DoD:** tablas de casos para cada orden y desempate · «sq» encuentra «Back SQ» y «Front SQ» · «tracción» encuentra «Traccion».

### `[x] FE-11` · Buscador y botón de orden en la Home
_(Hecho. Buscador `type="search"` con «Borrar búsqueda» de 44 px, estado sin coincidencias con «Limpiar búsqueda», botón «Ordenar: {criterio}» que abre el `Modal` «Ordenar por» (hoja inferior) con las tres opciones; `useSort` sobre `bv-sort`. EJE-A23..A25 con test y fuera de pendientes. Verificado a 320/360 px, claro y oscuro, Escape y foco devuelto en el navegador. Gate 1034 tests. Ver BITACORA.md.)_
**Archivos:** `src/pages/Home.tsx`, `src/hooks/useSort.ts` (o generalizar `useRounding`)
**Cómo:** `input type="search"` con label visible o `aria-label` «Buscar ejercicio», filtra al tipear; botón «Ordenar: Nombre» que abre un menú con las 3 opciones (skill `modern-web-guidance` para el patrón: popover o `Modal`). Estado vacío de búsqueda con texto de la spec 003. El orden se recuerda; la búsqueda no.
**DoD:** criterios nuevos de la spec 003 con test · 44 px táctiles · verificado a 320/360 px en claro y oscuro.

## Bloque D — Catálogo del profe (cadena)

### `[x] DATA-8` · Modelo y Security Rules del catálogo ⭐
_(Hecho. R6 `admins`, R7 `catalog`, R4' propio/vínculo con `exists()` solo al crear el vínculo, R3' `schemaVersion: 2`. Tests nuevos `admins`, `catalog` y vínculo en `exercises` (CAT-A17, A18). El adaptador ya escribe `source: 'own'` y `schemaVersion: 2` para que el gate siga verde. 6 mutaciones de reglas detectadas. Gate 1074 tests. Ver BITACORA.md.)_
**Archivos:** `firestore.rules`, `tests/rules/*.test.ts`, `src/domain/limits.ts`, `src/domain/models.ts`
**Modelo (detalle en 009 tech):**
- `admins/{uid}`: solo `get` del propio uid; escritura negada siempre.
- `catalog/{exerciseId}`: `{ name, gimnastico, observacion, deleted, createdAt, updatedAt }`. Lectura: cualquier cuenta autenticada. Alta y modificación: solo admin (`exists(admins/$(uid))`). `delete` negado (borrado lógico).
- `users/{uid}/exercises/{id}` suma `source: 'own' | 'catalog'`. Los de `catalog` usan **el mismo id** que el catálogo y guardan solo `{ source, current, createdAt, updatedAt }`; los registros siguen en `entries`. Se permite pasar de `catalog` a `own` (Conservar).
- `users/{uid}.schemaVersion` = 2.
**DoD:** matriz admin / usuario / anónimo × get / list / create / update / delete en `admins` y `catalog` · un usuario no puede escribir el catálogo ni crearse admin · formas exactas de `own` y `catalog` (campo extra o mezclado → falla) · transición `catalog → own` permitida y la inversa negada · mutaciones de las reglas detectadas · constitución v3 ya enmendada (`DEC-5`).

### `[x] DATA-9` · CatalogRepository y rol de admin
_(Hecho. Puerto `CatalogRepository` (`watch`, `create`, `update`, `remove` lógico, `ensureSeeded`) y `AccountRepository.isAdmin`, con contrato compartido en verde contra fake y emulador (7 casos + 3 del adaptador: atleta no admin, escritura de atleta rechazada con `SYNC_FAILED`, alta del admin offline sin esperar al servidor). Doble precarga concurrente → 11. `CATALOG_READ_ONLY` en el catálogo de errores, `slugify` y esquemas del catálogo en dominio. 1102 tests; 7 mutaciones, 6 detectadas y 1 equivalente. Ver BITACORA.md.)_
**Archivos:** `src/data/ports.ts`, `src/test/fakes.ts`, `src/data/firebase/catalogRepository.ts` + tests (contrato compartido contra fake y emulador)
**Cómo:** `watchCatalog()` (excluye borrados, salvo que se pida para resolver huérfanos), `create`/`update`/`softDelete` solo para admin, `ensureCatalogSeeded()` en transacción e idempotente con los 11 de `DEFAULT_EXERCISES` sin RM (corre cuando entra el admin; es online por ser justo tras el login, como la precarga de hoy). `isAdmin` en la sesión desde `get(admins/{uid})`, con caché y `false` si falla.
**DoD:** contrato compartido en verde contra fake y emulador · doble precarga concurrente → 11, no 22 · escrituras sin lectura (offline) salvo la precarga.

### `[x] DATA-10` · ExercisesRepository sobre catálogo + propios
_(Hecho. `watchList` y `watchDetail` fusionan catálogo + vínculos + propios con `mergeExercises` (dominio puro); `source` y `orphaned` en lista y detalle; `keepOrphan`; `CATALOG_READ_ONLY` en `rename`/`updateMeta`; en uno del catálogo se puede borrar el último registro y se va el vínculo. Contrato extendido con 13 casos en verde contra fake y emulador, más 3 de integración (offline CAT-A9, Conservar sin red, cambio del profe en la lista abierta CAT-A12). 1136 tests; 14 mutaciones detectadas (una sobrevivió primero y sumó el caso del huérfano que pierde su última marca). Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/exercisesRepository.ts`, `converters.ts`, `ports.ts`, fakes + contrato
**Cómo:** `watchList` fusiona catálogo (no borrado) + vínculos del usuario + propios; `ExerciseListItem` suma `source` y `orphaned` (vínculo a un ejercicio del catálogo borrado). `watchDetail` arma nombre/modo/observación desde el catálogo y registros desde el usuario. El primer registro sobre un ejercicio del catálogo crea el vínculo en el mismo lote, sin lectura. `keepOrphan(id)` copia nombre, modo y observación al documento del usuario y lo pasa a `own`. `rename`/`updateMeta` sobre `catalog` → `AppError` nuevo del catálogo de `000 tech §5`.
**DoD:** contrato extendido en verde contra fake y emulador · offline: registrar sobre un ejercicio del catálogo sin red funciona y sincroniza · editar el nombre en el catálogo se ve en otra sesión de usuario.

### `[x] DATA-11` · Precarga del usuario sin ejercicios
_(Hecho. `ensureSeeded` crea solo el perfil v2; `defaultSeed` y el RM inicial de 20 kg desaparecen. La sesión suma `isAdmin` (una consulta por login, `false` mientras no llega o sin señal, se corrige al llegar) y, si es el profe, precarga el catálogo (CAT-A2). `deleteAllData` ya borraba los vínculos: ahora hay un test que lo prueba. 1146 tests; 6 mutaciones de la sesión detectadas (una sobrevivió primero y sumó el caso del profe que entra sin señal). Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/accountRepository.ts`, `src/domain/exercises.ts` + tests
**Cómo:** `ensureSeeded` crea solo el perfil (`schemaVersion: 2`); `defaultSeed` pasa a alimentar `ensureCatalogSeeded`. `deleteAllData` borra también los vínculos (ya están bajo `users/{uid}`).
**DoD:** EJE-A1/A2 reescritos en la spec 003 y en sus tests · usuario nuevo ve el catálogo y ningún ejercicio propio.

### `[x] FE-12` · Ejercicios del catálogo para el usuario
_(Hecho. Home con catálogo y propios, «Eliminado por el profe» en la fila, detalle sin marcas, badge «Del profe», aviso del huérfano con Conservar/Eliminar, marcas del catálogo editables desde el historial del detalle y `/edit` → detalle. 21 tests nuevos, 1167 en total; 11 mutaciones detectadas. Verificado con profe y atleta contra emuladores a 320/360 px, claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/pages/{Home,ExerciseDetail,EditExercise}.tsx`, `src/ui/ExerciseRow.tsx`
**Cómo:** la Home muestra catálogo + propios juntos, con búsqueda y orden. En un ejercicio del catálogo no hay «Editar ejercicio» ni «Eliminar ejercicio»: solo registrar, editar y borrar registros propios. Huérfano: aviso en la fila y en el detalle con **Conservar** y **Eliminar** (este con `ConfirmDialog`), textos literales de la spec 009.
**DoD:** criterios `CAT-An` de usuario con test · verificado con dos sesiones contra emuladores (admin edita → el usuario ve el cambio; admin borra → el que no tenía datos deja de verlo, el que tenía ve el aviso) · 320/360 px, claro y oscuro.

### `[x] FE-13` · Pantallas del admin
_(Hecho. «Nuevo ejercicio» del profe crea en el catálogo; editar sin «Genera dolor» y borrar para todos desde el detalle o desde editar; el profe registra sus marcas como cualquiera. La sesión suma `roleKnown` para que `/edit` no rebote al profe que entra por URL. 16 tests nuevos, 1183 en total; 14 mutaciones detectadas y 1 equivalente. Verificado con profe y atleta contra emuladores a 320/360 px, claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/pages/{NewExercise,EditExercise}.tsx`, guardas/sesión (`isAdmin`)
**Cómo:** con `isAdmin`, «Nuevo ejercicio» crea en el catálogo (nombre, modo, observación; sin RM obligatorio). Editar y borrar ejercicios del catálogo; el borrado explica en la confirmación que quien tenga datos podrá conservarlos. El admin registra sus propias marcas como cualquier usuario.
**DoD:** criterios `CAT-An` de admin con test · un usuario común que entra a la URL de edición de un ejercicio del catálogo ve el detalle, no el formulario · verificado contra emuladores.

### `[x] SEC-2` · Revisión de seguridad del catálogo
_(Hecho. `/security-review` de `8f26d82^..HEAD` con un revisor nuevo: sin hallazgos altos ni medios; `isAdmin` solo decide qué se muestra. Aikido: 0 hallazgos SAST y de secretos en 18 archivos; IaC no corrió (falta Checkov local). Sin cambios de código. Ver BITACORA.md.)_
**Cómo:** `/security-review` de la rama · `aikido:scan` · revisar con un revisor nuevo que ningún camino de la UI dependa de `isAdmin` para autorizar (solo para mostrar).
**DoD:** sin hallazgos altos ni medios abiertos · resultado en la bitácora.

## Bloque E — Detalle: estimación y gráfico

### `[x] DOM-11` · Estimación de RM
_(Hecho. `estimateRm`, `estimateState` y `estimateComment` en `src/domain/estimate.ts`, `LIMITS.estimateReps` y `estimateInputSchema` con los textos de EST-A3; 13 tests de dominio, 1196 en el gate, 18 mutaciones detectadas. Ver BITACORA.md.)_
**Archivos:** `src/domain/estimate.ts`, `src/domain/limits.ts` + tests
**Cómo:** `estimateRm(kg, reps) = kg / (1.0278 − 0.0278 · reps)`, límites de `DEC-5`, redondeo de presentación a 2 decimales y formato es-AR. Esquema Zod para los dos campos.
**DoD:** 1 rep → el mismo peso · 100 kg × 5 → 112,51 (100 / 0,8888) · fuera de límites → error con el texto de la spec · nunca divide por ≤ 0.

### `[x] FE-14` · Sección «Estimación de RM» en el detalle
_(Hecho. `RmEstimate` en el detalle de los comunes, abierta sin RM y cerrada con RM; «Guardar como RM» rearma el formulario de registro precargado. 20 tests nuevos (12 de componente, 8 de detalle) más una guarda de CSS, 1217 en el gate, 18 mutaciones detectadas. 320/360 px, claro y oscuro. Ver BITACORA.md.)_
**Archivos:** `src/ui/RmEstimate.tsx` + test, `src/pages/ExerciseDetail.tsx`
**Cómo:** campos «Peso levantado (kg)» y «Repeticiones», resultado en vivo. **Abierta** si el ejercicio no tiene RM; **cerrada** (botón con `aria-expanded`) si ya tiene, y se abre o cierra al tocarla. «Guardar como RM» abre el formulario de registro con el valor estimado y la fecha de hoy. No aparece en gimnásticos.
**DoD:** criterios `EST-An` con test · al guardar el primer RM la sección pasa a cerrada · 320/360 px, claro y oscuro.

### `[x] FE-15` · Gráfico de progreso del RM (spec 008)
_(Hecho. `src/domain/chart.ts` (puntos, días, layout, punto más cercano, resumen) y `ProgressChart` en el historial del detalle. 31 tests nuevos (13 de dominio, 15 de componente, 3 de detalle), 1248 en el gate, 26 mutaciones detectadas, E2E en verde. GRA-A1–A8 con test. 320/360 px, claro y oscuro. Ver BITACORA.md.)_
_(Reemplaza a `BK-1`.)_
**Archivos:** `src/ui/ProgressChart.tsx` + test, `src/domain/chart.ts` (escalas puras) + test, `src/pages/ExerciseDetail.tsx`
**Cómo:** SVG propio, sin librerías (GRA-A6). Eje X proporcional a los días; Y en kg (reps en gimnásticos) con rango mínimo para no colapsar. Tocar un punto muestra valor, fecha y comentario. Solo con ≥ 2 registros. Skill `dataviz` antes de escribirlo.
**DoD:** GRA-A1–A6 con test · escalas probadas en el dominio (misma fecha, valores iguales, rango largo) · operable con el pulgar · claro y oscuro.

## Bloque F — Avisos de la PWA

### `[x] FE-16` · Aviso para instalar la app al entrar
_(Hecho. `installState` e `isInstallSnoozed` en `src/lib/pwaInstall.ts`, `InstallPrompt` en el layout con sesión y los pasos de iOS compartidos con el botón del header. 30 tests nuevos (14 de lib, 16 de componente), 1278 en el gate, 19 mutaciones detectadas. APA-A12 con test; trazabilidad sin pendientes. 320/360 px, claro y oscuro, con un `beforeinstallprompt` sintético. Falta la prueba en Android e iOS reales 👤 (`REL-3`). Ver BITACORA.md.)_
**Archivos:** `src/lib/pwaInstall.ts`, `src/ui/InstallPrompt.tsx` + test, `src/app/AppLayout.tsx`
**Cómo:** reutiliza la lógica de bv-bahia-archers-league (`estadoDeInstalacion`: instalada > prompt nativo > pasos de iOS > nada) sobre el `pwaInstall.ts` que ya existe. Al entrar con sesión se abre un `Modal` si no está instalada y hay algo que ofrecer; «Ahora no» lo silencia por el plazo de `DEC-5`. Nunca en standalone ni en navegadores sin instalación. El botón «Instalar app» de hoy se mantiene.
**DoD:** tabla de estados con test · no aparece dos veces en la misma sesión · verificado en Android (prompt) e iOS (pasos) 👤.

### `[x] FE-17` · Aviso de versión nueva con progreso
_(Hecho. `registerType: 'prompt'` con `injectRegister: false`; `updateProgress.ts` (progreso simulado, huella, marca), `UpdateNotice` (barra por fases) y `UpdateRegistration` (máquina de estados sobre `useRegisterSW`, con el doble en `vitest.config.ts`), montado en `App` fuera del router. `workbox-window` 7.4.1 declarada (plan 007). 29 tests nuevos, 1307 en el gate, 27 de 28 mutaciones detectadas (la otra es equivalente), E2E 10/10 más el nuevo de iPhone. Verificado con `vite preview`: tres builds seguidos, oferta, progreso, recarga y «App actualizada.». Ver BITACORA.md.)_
**Archivos:** `src/build/pwaOptions.ts`, `src/ui/UpdateNotice.tsx`, `src/app/updateRegistration.tsx`, `src/lib/updateProgress.ts` + tests, doble de `virtual:pwa-register/react` en `vitest.config.ts`
**Cómo:** `registerType: 'prompt'`, sin `skipWaiting`/`clientsClaim` automáticos. Port de `AvisoDeVersion` + `registroDeVersion` + `progresoDeActualizacion` de bv-bahia-archers-league: fases oferta → instalando (2,5 s ease-out) → listo → recarga → «App actualizada» (5 s), con «fallo» a los 8 s y «Reintentar»; huella por el `src` del script de entrada. «Ahora no» primero y con el mismo peso. Barra inferior `role="status"` que no tapa el CTA de la Home (offset o z-index decidido en la spec).
**DoD:** APA-A11 enmendado con test · máquina de estados y `progresoSimulado` con test · verificado con `vite preview`: dos builds seguidos muestran el aviso, actualizan y confirman.

## Bloque G — RM-DQ, versión y estadísticas (spec 011)

Pedido del autor del 2026-12-16. `specs/011-estadisticas/{spec,tech,plan,tasks}.md` y enmiendas APA-A10 (007), CTA-A11 y CTA-A12 (002).

```
DEC-2 (nombre) ;  FE-18 (versión) ;  DOM-12 ─► FE-19 (estadísticas)
```

### `[x] FE-18` · Versión de la app en «Tu cuenta»
_(Hecho. `package.json` en 0.1.0, `define: { __APP_VERSION__ }` y `src/app/version.ts`; «Versión 0.1.0» al pie de la cuenta. 3 tests nuevos vistos fallar primero; el build lleva `0.1.0`. Ver BITACORA.md.)_
**Archivos:** `package.json`, `vite.config.ts`, `src/app/version.ts` + test, `src/pages/Account.tsx` + test
**Cómo:** `version` de `package.json` (arranca en `0.1.0`) inyectada con `define: { __APP_VERSION__ }`; «Versión 0.1.0» al pie de la cuenta.
**DoD:** CTA-A11 con test · `APP_VERSION` = `package.json` con test de repo.

### `[x] DOM-12` · Dominio de estadísticas
_(Hecho. `periodStart`, `evolution`, `summarize` y `formatPercent` en `src/domain/stats.ts`, más `hasShownMark` en `exercises.ts`. 29 tests de tablas en tres ciclos rojo → verde. Ver BITACORA.md.)_
**Archivos:** `src/domain/stats.ts` + test
**Cómo:** `periodStart`, `evolution`, `summarize`, `formatPercent` de 011 tech §1, sobre `progressPoints` de 008.
**DoD:** STA-A3..A7 y A10 con test de tablas (meses sin el día, año bisiesto, base vigente al inicio, gimnástico en reps, −0 → «0 %»).

### `[~] FE-19` · Pantalla «Estadísticas» desde «Tu cuenta»
_(Hecho salvo una verificación visual. `useStats` (5 tests), `StatsPage` en `/estadisticas` (11 tests), ruta (2) y link en la cuenta (1). Gate 1362 tests, trazabilidad 155 criterios y 0 pendientes. Verificado en navegador a 360 y 320 px en oscuro con datos; en claro solo con la pantalla vacía, porque otra sesión vació el emulador compartido. Falta: claro con datos. Ver BITACORA.md.)_
**Archivos:** `src/hooks/useStats.ts`, `src/pages/Stats.tsx`, `src/app/router.tsx`, `src/pages/Account.tsx` + tests, `src/styles/app.css`, `design-system/01-paginas.md`
**Cómo:** `useStats` compone `watchList` con un `watchDetail` por ejercicio con marca (sin método nuevo en el puerto). Selector de período, promedio, filas con % y «base → vigente», y «RM por ejercicio» con `ExerciseRow`.
**DoD:** STA-A1, A2, A8, A9 y CTA-A12 con test · 320/360 px, claro y oscuro · sin errores de consola.

## Bloque H — Profe visible, ícono, barras y arranque instantáneo (spec 012)

Pedido del autor del 2026-12-17. `specs/012-profe-y-arranque/{spec,plan}.md`; enmiendas CAT-A3, CAT-A11 (009) y APA-A10 (007).

```
FE-20 (tag y «Recomendado») ; FE-21 (ícono y barras) ; FE-22 (público/privado)
DATA-12 (Auth sin iframe) ─► DATA-13 (copia local) ─► FE-23 (arranque)
DATA-14 (reglas + AthletesRepository) ─► DOM-13 ─► FE-24 (estadísticas de atletas) ─► SEC-3
```

### `[x] FE-20` · Tag «ADMINISTRADOR» y badge «Recomendado»
_(Hecho, `79b9181`. Tono `selected` de Badge (look del chip de carga elegido) en la línea del saludo; «Recomendado» en el detalle y en el E2E del huérfano. Verificado a 360 px en oscuro.)_
**Archivos:** `src/ui/Badge.tsx`, `src/styles/bundle.css` (+ `design-system/components/bundle.css`), `src/pages/Home.tsx`, `src/pages/ExerciseDetail.tsx` + tests, `specs/009-catalogo/spec.md`, `e2e/orphan.spec.ts`
**DoD:** MEJ-A1, MEJ-A2 con test · 320/360 px claro y oscuro.

### `[~] FE-21` · Ícono blanco y negro y barras del sistema con el tema
_(Hecho salvo celulares, `bb31d08`. `scripts/generate-icons.mjs` genera SVG y PNG sin dependencias; un test decodifica los PNG. `color-scheme` y barra del iPhone `default`/`black` desde `theme-init.js` y al alternar. Falta: verlo instalada en Android e iPhone (REL-3).)_
**Archivos:** `public/icons/*.png`, `public/theme-init.js`, `index.html`, `src/app/theme.tsx` + tests, `src/styles/app.css`
**DoD:** MEJ-A3, MEJ-A4 con test · verificación manual en Android e iPhone (👤).

### `[x] FE-26` · Logo «dedos cruzados» y pantalla de inicio
_(Hecho. `LOGO` en `brand.ts` es la única geometría: la usan `Logo`, `Splash`, la pantalla de inicio estática de `index.html` y `generate-icons.mjs` (íconos PNG/SVG, favicon y versiones clara/oscura en Brand). Logo al 20 % del alto verificado a 360 px en claro y oscuro, header a 320 px. Gate con emuladores: 1432 tests en verde. Ver BITACORA.md.)_
Pedido del autor del 2026-12-17: el logo nuevo (`crossed-fingers.svg`, EmojiOne Monotone, CC BY 4.0) reemplaza a la mancuerna en toda la app, en versión clara y oscura, y la app abre con una pantalla de inicio con el logo al 20 % de alto, «RM-DQ» y «ES UNA PROMESA».
**Archivos:** `src/domain/brand.ts`, `src/ui/Logo.tsx`, `src/ui/Splash.tsx`, `src/app/guards.tsx`, `src/build/brandHtml.ts`, `index.html`, `scripts/generate-icons.mjs`, `public/icons/*`, `design-system/components/Logo/README.md`, `design-system/assets/Brand/*`, `src/styles/bundle.css` (+ `design-system/components/bundle.css`) + tests
**DoD:** MEJ-A3, MEJ-A13, MEJ-A14 con test · 320/360 px claro y oscuro · atribución de EmojiOne.

### `[x] FE-27` · Barra de navegación de Android con el tema del teléfono
_(Hecho. El manifest emitido ya no trae `theme_color` (se pisa el default `#42b883` de vite-plugin-pwa); test en `pwaOptions.test.ts` y verificado en `dist/manifest.webmanifest`. Falta verlo en el celular tras la actualización de la WebAPK (`REL-3`). Ver BITACORA.md.)_
Pedido del autor del 2026-12-17: en Android, instalada y en oscuro, la barra de navegación seguía blanca.
**Archivos:** `src/build/pwaOptions.ts` + test, `specs/012-profe-y-arranque/spec.md`
**DoD:** MEJ-A4 (enmienda) con test · verificación en Android (👤, `REL-3`).

### `[x] FE-29` · Marca centrada en las pantallas de auth
_(Hecho, `7dc7dab`. Logo a `clamp(80px, 14dvh, 120px)` y «RM-DQ» debajo, centrados, en login, registro y recuperación; logo decorativo. 2 tests nuevos (componente y regla CSS), 2 ajustados; gate 1439. Verificado en el navegador integrado: login a 360 px claro y 320 px oscuro (logo 90 px, centrado exacto, sin desborde), registro a 320 px claro, sin errores de consola. Ver BITACORA.md.)_
Pedido del autor del 2026-12-17: en el login el logo es chico y está a la izquierda sobre «Iniciá sesión»; tiene que ir centrado, más grande y con «RM-DQ» debajo, como la pantalla de inicio. Lo comparten registro y recuperación (`AuthLayout`).
**Archivos:** `src/ui/AuthLayout.tsx`, `src/ui/Shells.test.tsx`, `design-system/components/bundle.css` (+ `src/styles/bundle.css`), `src/styles/styles.test.ts`, `design-system/components/{AuthLayout,Logo}/*`, `specs/012-profe-y-arranque/spec.md`
**DoD:** MEJ-A15 con test · 320/360 px claro y oscuro.

### `[x] FE-22` · Ejercicio público o privado al crearlo el admin
_(Hecho, `5d571c2`. Una sola pantalla de alta; la casilla no borra lo tipeado. Verificado a 320 px en claro.)_
**Archivos:** `src/pages/NewExercise.tsx` + test, `specs/009-catalogo/spec.md`
**DoD:** MEJ-A5 con test (marcada por defecto → catálogo; desmarcada → propio con primera marca).

### `[x] DATA-12` · Auth sin iframe ni redirect al arrancar
_(Hecho, `4479d84`. `initializeAuth` sin resolver; marca en `sessionStorage` para `getRedirectResult`. Gate con emuladores en verde.)_
**Archivos:** `src/data/firebase/app.ts`, `src/data/firebase/authService.ts` + tests
**DoD:** MEJ-A6 con test · login con Google por popup y redirect sigue andando (emulador).

### `[x] DATA-13` · Copia local de sesión y datos (stale-while-revalidate)
_(Hecho, `3419017`. `src/data/localSnapshot.ts`, decorador de `ExercisesRepository` y `clear()` dentro de `clearLocalData`.)_
**Archivos:** `src/data/localSnapshot.ts` + test, `src/data/firebase/repositories.ts`
**DoD:** MEJ-A7 (emite la copia y después lo nuevo), MEJ-A8 (se borra en logout, baja y otro uid) con test.

### `[x] FE-23` · Sesión optimista al arrancar
_(Hecho, `da78031`. Verificado en navegador: al recargar, la Home tiene las 13 filas a los 300 ms, sin esqueletos ni spinner.)_
**Archivos:** `src/app/session.tsx` + test
**DoD:** MEJ-A7, MEJ-A8 con test · verificación en navegador con red lenta.

### `[x] DATA-14` · Reglas y `AthletesRepository` para el admin
_(Hecho, `1ad3abc`. `list` del admin sobre `users` y collection group de `exercises`/`entries`; tests del permitido y del denegado, e integración con emuladores.)_
**Archivos:** `firestore.rules`, `tests/rules/*`, `src/data/ports.ts`, `src/data/firebase/athletesRepository.ts` + test de emulador
**DoD:** MEJ-A11 con test del permitido y del denegado.

### `[x] DOM-13` · Unión de atletas activos
_(Hecho, `1ad3abc`. `buildAthletes` con 7 tests de tablas.)_
**Archivos:** `src/domain/athletes.ts` + test
**DoD:** MEJ-A10 (activos, sin el admin, nombres del catálogo, orden) con test de tablas.

### `[x] FE-24` · «Mías» / «Atletas» en Estadísticas
_(Hecho, `d007b22`. Verificado con `scripts/seed-emulator.mjs` a 360 px en oscuro y 320 px en claro, sin desborde.)_
**Archivos:** `src/hooks/useAthletes.ts`, `src/pages/Stats.tsx` + tests, `src/styles/app.css`
**DoD:** MEJ-A9, MEJ-A10, MEJ-A12 con test · 320/360 px claro y oscuro.

### `[x] SEC-3` · Revisión de seguridad de la lectura del admin
**Cómo:** `/security-review` y `aikido:scan` sobre reglas, `AthletesRepository` y copia local.
_(Hecho 2026-12-17. Sin hallazgos explotables. Aikido marca `TEST_PASSWORD` de `scripts/seed-emulator.mjs`: falso positivo, solo existe en el emulador. Se corrigió el comentario de `users` en `firestore.rules`, que seguía diciendo que `list` estaba negado.)_

### `[x] DOM-14` · Atletas activos sin leer registros
_(Hecho, `50e2ccd`. `listActiveAthletes` y `buildAthleteExercises` reemplazan a `buildAthletes`; 8 tests de tablas. Ver BITACORA.md.)_
**Cómo:** `src/domain/athletes.ts` se parte en `listActiveAthletes` (perfiles + ejercicios con `current` + catálogo) y `buildAthleteExercises` (un atleta, con sus registros). Plan 012, decisión 9.
**Archivos:** `src/domain/athletes.ts` + test
**DoD:** MEJ-A10, MEJ-A13 con test de tablas.

### `[x] DATA-15` · `AthletesRepository.list` + `load(uid)`
_(Hecho, `dda7f12`. Sin `collectionGroup('entries')`; integración con emuladores: lista y marcas de uno, y atleta que no puede ni listar ni cargar. Reglas sin cambios. Ver BITACORA.md.)_
**Cómo:** el adaptador deja de leer `collectionGroup('entries')`; `load(uid)` lee solo los registros de los ejercicios con marca de ese atleta. Fake en memoria igual.
**Archivos:** `src/data/ports.ts`, `src/data/firebase/athletesRepository.ts`, `src/test/memoryRepositories.ts`, `tests/integration/athletesRepository.test.ts`
**DoD:** MEJ-A13 con test de integración (lista sin registros; registros de uno solo).

### `[x] FE-28` · «Atletas» carga al elegir
_(Hecho, `6b9e1f8` (commit con el ID provisorio `FE-27`, que en `main` quedó para la barra de Android). 3 tests nuevos; sacar la caché por atleta hace fallar MEJ-A13. Verificado con la semilla a 360 px en oscuro y 320 px en claro, sin errores de consola. Gate 1425. Ver BITACORA.md.)_
**Cómo:** `useAthletes` trae la lista; `useAthleteExercises(uid)` carga y recuerda por uid. Esqueletos al cambiar de atleta.
**Archivos:** `src/hooks/useAthletes.ts`, `src/pages/Stats.tsx` + tests
**DoD:** MEJ-A12, MEJ-A13 con test · 320/360 px claro y oscuro.

### `[ ] REL-3` 👤 · Deploy de reglas y verificación en celulares
**Cómo:** `firebase deploy --only firestore:rules,hosting` (pedido explícito del autor), ícono reinstalando la app, barras en Android e iPhone, entrada con señal mala.
**Venían de `REL-2`:** actualizar la app instalada a una versión nueva · instalarla desde el aviso, en Android y en iPhone · desplazar la página con el dedo sobre el gráfico de progreso.
**Volver a la app (`FE-63`):** con la app en segundo plano, publicar una versión, tocar el ícono y ver el aviso sin recargar, en Android y en iPhone. Se nota desde el deploy siguiente al que lleve `FE-63`: el aviso lo muestra la versión instalada.
**Compartir la app (`FE-43`, `FE-44`):** pegar el link en un chat de WhatsApp y ver la vista previa · escanear el QR desde Android y iPhone, con la pantalla del profe en claro y en oscuro, y seguir hasta crear la cuenta con Google · «Enviar por WhatsApp» desde la app instalada, en «Compartir la app» y en «Código de acceso» (`FE-46`).

## Bloque I — Aviso para instalar la app (spec 013)

Pedido del autor del 2026-12-17. `specs/013-aviso-instalar/{spec,plan,tasks}.md`; enmienda APA-A12 (007).

### `[x] FE-25` · «Cancelar», «No volver a preguntar» y abrirla con Chrome
_(Hecho. Estado `open-in-chrome` por detección de `BeforeInstallPromptEvent`, una vez por ingreso sin silencio de 7 días, casilla en `bv-install-never` que sobrevive al cierre de sesión, vistas oferta → pasos con foco en «Listo». 35 tests nuevos o reescritos (26 de componente, 8 de lib, 1 de copia local), gate 1426, E2E 18 + 2 salteados. Verificado en el navegador integrado a 360 px claro y 320 px oscuro en los tres caminos. Ver BITACORA.md.)_
**Archivos:** `src/lib/pwaInstall.ts`, `src/app/storage.ts`, `src/ui/InstallPrompt.tsx`, `src/ui/ChromeInstallSteps.tsx` + tests, `e2e/fixtures.ts`, `e2e/install.spec.ts`
**Cómo:** reescribe el aviso de FE-16. Estado nuevo `open-in-chrome` (navegador sin `BeforeInstallPromptEvent`), una vez por ingreso sin silencio de 7 días, casilla guardada en `bv-install-never` (fuera de `rmdq:v1:`, sobrevive al cierre de sesión), vistas «oferta» y «pasos» con foco en «Listo».
**DoD:** INS-A1..A8 con test · E2E de iPhone actualizado · 320/360 px, claro y oscuro, emulando celular.

## Bloque J — Buscar y abrir atletas (spec 014)

Pedido del autor del 2026-12-19: con más de 200 atletas, el selector «Atleta» es lento y poco práctico. `specs/014-atletas-buscador/{spec,plan,tasks}.md`; enmienda MEJ-A10 (012). La lectura acotada (MEJ-A13) ya está y no cambia.

```
DOM-15 (última marca, búsqueda, orden) ─► DATA-16 (sin señal → NETWORK) ─► FE-30 (lista y vista del atleta) ─► SEC-4
```

### `[x] DOM-15` · Última marca, búsqueda y orden de atletas
_(Hecho. `lastMarkDate` y `exerciseCount` en la lista; `filterAthletes` reusa `matchesQuery` del Inicio; `sortAthletes` sin mutar, «Recientes» con los sin marca al final. Gate 1450. Ver BITACORA.md.)_
**Archivos:** `src/domain/athletes.ts`, `src/domain/exercises.ts` + tests
**Cómo:** `AthleteSummary` suma `lastMarkDate` y `exerciseCount`. Se agregan `matchesQuery`, `filterAthletes` y `sortAthletes` (`recent` | `name`).
**DoD:** ATL-A1..A3 con test de tablas.

### `[x] DATA-16` · Sin señal, «Atletas» avisa
_(Hecho. `getDocsFromServer` en lista, atleta y catálogo; test de integración con `disableNetwork` → `NETWORK`. Gate 1451. Ver BITACORA.md.)_
**Archivos:** `src/data/firebase/athletesRepository.ts`, `tests/integration/athletesRepository.test.ts`
**Cómo:** `getDocsFromServer` en `list`, `load` y el catálogo. Sin red rechazan con `NETWORK`, en lugar de devolver la caché parcial.
**DoD:** ATL-A6 (red) con test de integración.

### `[x] FE-30` · Lista buscable y vista del atleta
_(Hecho. Lista con buscador y orden recordado, vista del atleta por URL, foco al abrir y al volver, reintento con esqueletos. Unit 1228 + emuladores 241. Verificado con 204 atletas en el emulador a 360 px claro y 320 px oscuro: sin desborde, toques ≥ 44 px, sin errores de consola. Ver BITACORA.md.)_
**Archivos:** `src/pages/Stats.tsx`, `src/pages/StatsAthletes.tsx`, `src/ui/AthleteRow.tsx`, `src/hooks/useAthleteSort.ts`, `src/app/storage.ts` + tests
**Cómo:** `?vista=atletas` y `&atleta={uid}` con `useSearchParams`. `AthletesStats` queda montado con la búsqueda y el orden (`bv-athletes-sort`). Al volver, el foco va a la fila del atleta abierto.
**DoD:** ATL-A1..A6, MEJ-A9, MEJ-A10 con test · 320/360 px, claro y oscuro, emulando celular · sin errores de consola.

### `[x] SEC-4` · Revisión de la vista por atleta
_(Hecho. `/security-review` sin hallazgos de confianza ≥ 8; `aikido:scan` sobre 9 archivos, 0 issues. Deploy en `REL-3`. Ver BITACORA.md.)_
**Cómo:** `/security-review` y `aikido:scan` sobre `athletesRepository.ts`, `StatsAthletes.tsx` y `AthleteRow.tsx`. El deploy (solo hosting) se suma a `REL-3`.

## Cierre

### `[x] TEST-3` · E2E y trazabilidad de la v2
_(Hecho. El profe precarga el catálogo (proyecto `setup`, `4f7e709`). Nuevos: buscar y ordenar (`home.spec.ts`), estimación → «Guardar como RM» (`estimate.spec.ts`), aviso de instalación en iPhone (`install.spec.ts`, `a2f3db2`) y huérfano → Conservar (`orphan.spec.ts`, proyecto `catalog-changes`, después de los dos dispositivos). E2E: 17 pasan y 1 se saltea, en verde dos veces seguidas en Pixel 7 e iPhone; trazabilidad con 143 criterios y 0 pendientes; gate 1307. Ver BITACORA.md.)_
**Cómo:** el camino crítico pasa a: el admin precarga el catálogo → usuario nuevo ve 11 sin RM → registra → 85 % en ≤ 3 toques. Sumar buscar/ordenar, estimación → «Guardar como RM», y huérfano → Conservar. `pnpm trace` con los criterios nuevos (`CAT`, `EST`, `GRA`).
**DoD:** `pnpm test:e2e` en verde en Pixel 7 e iPhone · `docs/TRAZABILIDAD.md` sin huérfanos.

---

# Fase 7 — v3: uso diario, código de acceso y menos lecturas · P1

Pedido del autor del 2026-12-22, después de un análisis de UX y de cuota sobre `main` (`847c5a4`). El mismo día se sumaron diez mejoras de comodidad y aspecto (`UI-8`, `FE-31` y `FE-39` a `FE-43`) y compartir la app (`FE-44`). Con la fase desarrollada se pidieron `FE-45` a `FE-48`, y la versión pasó a 1.0.0. Tres bloques, en este orden. Cada uno se puede publicar solo.

**La app sigue siendo simple:** su único propósito es registrar la evolución de los RM. Quedan fuera las notificaciones push, los rankings entre atletas, la calculadora de discos y las rutinas.

**Cuota de referencia** (plan Spark: 50.000 lecturas por día; estimaciones para 176 ingresos diarios, no medidas en producción):

| Consumo | Hoy | Con la fase completa |
|---|---|---|
| Todos los atletas, por día | ~16.000 | ~3.500 |
| Cada apertura de «Atletas» del profe | ~2.800 | ~2.800, una vez por día (`DATA-21`, hecha) |

## Mapa de dependencias

```
DEC-6 (specs 015, 016 y 017)
 ├─► Bloque K:  UI-8 ─► FE-31 ⭐ ;  DATA-17 ─► DOM-16 ─► FE-32, FE-33
 │              FE-34 ─► FE-40, FE-42 ;  FE-33 ─► FE-41 ─► FE-39, FE-45 ;  FE-34, FE-43 ─► FE-44
 ├─► Bloque L:  DOM-17 ─► DATA-18 ⭐ ─► DATA-19 ─► FE-35, FE-36, FE-37 ─► SEC-5 ─► FE-46 ─► REL-4 👤
 └─► Bloque M:  DATA-21 (hecha) ;  DATA-20 ;  DOM-18 ─► FE-38 ─► FE-47 ;  DATA-22 ─► DATA-23 ;  todo ─► SEC-6, TEST-4
REL-3 👤 (sigue abierta) ─► REL-4 👤
```

### `[x] DEC-6` · Decisiones, specs y enmiendas de la v3
_(Hecho el 2026-12-22. Decisiones tomadas con el autor. Specs 015, 016 y 017 cerradas con sus enmiendas. Ver BITACORA.md.)_
**Decisiones:**
- **Quien deja el box pierde el acceso por código, no por baja manual.** El profe publica un código con un comentario; cada atleta lo carga una vez. Un código nuevo vence el anterior para todos. Quien vuelve carga el actual y recupera sus marcas.
- **El código no vence solo.** La app muestra hace cuánto se publicó y el profe decide cuándo renovarlo: con un vencimiento automático, nadie podría entrar hasta que publique otro.
- **El profe no necesita código.** Mientras no haya ninguno publicado, la app funciona como hoy.
- **Tag «Nuevo»** en los ejercicios del catálogo sin marca del atleta, creados **después** que su cuenta, hasta que cargue la primera. Sin aviso, sin compartir y sin vencimiento.
- **La búsqueda del inicio se conserva al volver de un ejercicio.** Cambia EJE-A23, que decía «no se recuerda al salir de la Home»: hoy cada consulta obliga a buscar de nuevo. Se sigue olvidando al cerrar la app o la sesión.
- **«Nuevo ejercicio» deja de ser el botón principal del inicio.** Con el catálogo del profe se usa poco, y fijo abajo tapa la lista.
- **El profe invita desde la app,** con un QR en su pantalla o un mensaje de WhatsApp. Se comparte el link, que es público: la opción se muestra solo al admin para no sumar ruido a los atletas, no por seguridad. Con un código de acceso publicado, el mensaje lleva **link y código**, así quien se suma entra sin pedir nada más; se acepta que un mensaje reenviado también lleva el código, y publicar uno nuevo lo vence.
- **«Atletas» se lee una vez por día, sin botón para actualizar.** Primero, economizar: el cupo de lecturas es uno solo para toda la app. El profe ve cuándo se actualizó; lo que se carga después lo ve al día siguiente.
- **Guardar en el dispositivo y pedir solo lo que cambió.** No se deja de consultar al entrar: hacen falta los cambios del profe, las marcas de otro celular y el código vigente.

**Quedaron en la spec 016 con la opción propuesta:** el comentario lo ven los atletas en la pantalla del código · el código se pide al abrir la app, sin interrumpir a quien la está usando.
**Archivos:** `specs/015-uso-diario/`, `specs/016-codigo-acceso/`, `specs/017-lecturas-y-ejercicios/` (`spec.md`, `tech.md`, `plan.md`, `tasks.md`), `specs/constitution.md`, `CLAUDE.md`
**Enmiendas:** constitución Art. IV.2 (el catálogo lo lee una cuenta autenticada **y habilitada**) · `CLAUDE.md` regla 3 (validar el código es la segunda transacción permitida: necesita red) · FUN-A2, APA-A1 y APA-A4 (color y tema pasan a «Tu cuenta»; encabezado según la pantalla) · FUN-A4 y FUN-A5 (destino tras cerrar sesión) · CAL-A3 y CAL-A6 (orden y tamaño; en cada chip manda el peso) · REG-A10 (botón fijo y confirmación) · EJE-A4, A5 y A24 (primero con marca y tag «Nuevo») · EJE-A8 y A25 («+» en lugar del botón fijo) · EJE-A23 (la búsqueda se conserva al volver) · EJE-A19, CTA-A1, CTA-A12 y STA-A1 (volver desde el encabezado; «Estadísticas» vuelve al inicio) · CTA-A1 y A8 («Eliminar cuenta» como enlace) · CTA, criterio nuevo («Compartir la app», solo admin) · CAT-A8 (formulario abierto sin marcas) · CTA «Fuera de alcance» (alias editable) · STA «Fuera de alcance» y MEJ-A9 (vista por ejercicio) · ATL-A6, ATL-A7 y MEJ-A13 (una lectura por día; hecho en `DATA-21`).
**DoD:** tres specs sin `[NEEDS CLARIFICATION]` · enmiendas con fecha · entrada en la bitácora.

## Bloque K — Calculadora, registro e inicio (spec 015)

Lo que usan todos, todos los días. No cambia las reglas de seguridad.

### `[x] UI-8` · Controles: respuesta al tocar, tamaño y tipografía
_(Hecho el 2026-12-22. Medido con Playwright en las cinco pantallas a 320 y 360 px. Falta 👤 probar en un iPhone real que Safari ya no haga zoom al enfocar un campo. Ver BITACORA.md.)_
**Por qué:** ningún control cambia al presionarlo (no hay `:active` y el destello del navegador está apagado): con señal mala no se sabe si tomó el toque. Los campos miden 15 px de letra, y Safari en iPhone suele hacer zoom solo al enfocar menos de 16. Los íconos miden 36×36, contra el mínimo de 44 del proyecto.
**Archivos:** `design-system/components/bundle.css` y los README de `IconButton` y `Segmented`, `design-system/tokens.json` (+ `pnpm sync:ds`), `src/styles/app.css`, `e2e/`
**Cómo:**
- Estado presionado en todo lo que se toca, con tokens existentes, y `touch-action: manipulation`.
- Letra de 16 px en los campos. **No** se desactiva el zoom del navegador: es accesibilidad.
- `IconButton` con área de 44 px y el mismo ícono de 20. Hoy los centros están a 38–40 px: agrandar solo el área las superpone, hay que separarlos (encabezado, y editar/borrar del historial).
- Opciones del `Segmented` en `font-sans`: `mono` queda solo para datos numéricos, como dice el design system.

**DoD:** E2E que mide ≥ 44 px sin superposición y ≥ 16 px en los campos, a 320 y 360 px · presionado visible en claro y oscuro, sin movimiento con `prefers-reduced-motion` · README de `IconButton` y `Segmented` corregidos · zoom probado en un iPhone real 👤 · cambio del design system en la bitácora.

### `[x] DATA-17` · Fechas de alta de la cuenta y del catálogo
_(Hecho el 2026-12-22. Sin lecturas nuevas; la copia local pasa a `rmdq:v2:` y la anterior se borra al abrir. Ver BITACORA.md.)_
**Archivos:** `src/data/ports.ts`, `src/data/firebase/accountRepository.ts`, `src/data/firebase/exercisesRepository.ts`, `src/data/localSnapshot.ts`, `src/domain/models.ts`, `src/app/session.tsx` + tests
**Cómo:** `Profile` y `SessionUser` suman `createdAt` (ya está en `users/{uid}`). `CatalogItem` y `ExerciseListItem` suman la fecha de alta del catálogo (ya está en `catalog/{id}` y hoy se descarta al leer). La copia local cambia de forma: subir la versión de su clave.
**DoD:** sin lecturas ni campos nuevos en Firestore · una copia local de la versión anterior se ignora sin error, con test.

### `[x] DOM-16` · «Nuevo», mejor marca, diferencia y grupos del inicio
_(Hecho el 2026-12-22. `isNew`, `bestEntry`, `changeFromPrevious` y `splitByMark`. Ver BITACORA.md.)_
**Archivos:** `src/domain/exercises.ts`, `src/domain/entries.ts` + tests
**Cómo:** funciones puras: `isNew` (del catálogo, no borrado, sin marca y creado después de la cuenta), mejor marca histórica, diferencia contra la marca anterior y separación con marca / sin marca respetando el orden elegido. La vigente sigue siendo la más reciente (REG-A6).
**DoD:** tests de tablas: gimnástico en reps, dos marcas el mismo día, marca menor que la mejor, ejercicio propio (nunca es «Nuevo»), cuenta más nueva que el catálogo (ninguno es «Nuevo»).

### `[x] FE-31` · Porcentajes a la vista ⭐
_(Hecho el 2026-12-22. A 360×640 los seis porcentajes terminan a los 420 px. Ver BITACORA.md.)_
**Por qué:** a 360×640 los porcentajes empiezan a los 633 px y quedan fuera de la pantalla. Rompe el requisito duro: abrís, tocás y ves el peso. Además, en cada chip el peso va a 11 px en gris y el porcentaje a 16: el dato que se busca es el más chico.
**Archivos:** `src/ui/Calculator.tsx`, `src/ui/PercentGrid.tsx`, `src/ui/LoadDial.tsx`, `src/pages/ExerciseDetail.tsx`, `design-system/components/` (+ `pnpm sync:ds`) + tests
**Cómo:** los seis porcentajes arriba del dial, dial más chico y «Observación» debajo de la calculadora. En el chip se invierte la jerarquía: peso en `num-lg` y color `ink`, porcentaje en `num` e `ink-muted` (es lo que ya describen los tokens).
**DoD:** a 360×640 se ven los seis porcentajes sin desplazarse, también con observación (E2E) · a 320 px entra un peso de cinco cifras («111,5 kg») sin cortarse · 320/360 px, claro y oscuro · cambio del design system en la bitácora.

### `[x] FE-32` · Registrar siempre a mano y con confirmación
_(Hecho el 2026-12-22. Botón fijo, aviso «Guardado» con la diferencia y «Mejor marca» en la card. Ver BITACORA.md.)_
**Por qué:** el botón está a 983 px y guardar no confirma nada. Con 117,5 kg cargados, registrar 105 baja la base de la calculadora sin avisar.
**Archivos:** `src/pages/ExerciseDetail.tsx`, `src/ui/HistoryRow.tsx` + tests
**Cómo:** «Registrar nuevo RM» fijo abajo (`bv-cta-bar--fixed`, la barra que hoy usa el inicio). Al guardar, «Guardado» con la diferencia contra la marca anterior, anunciado como estado. Si la vigente es menor que la mejor, la card de base muestra la mejor marca y su fecha. El historial muestra la diferencia de cada marca.
**DoD:** confirma también sin señal (no espera al servidor) · el botón fijo no tapa contenido ni el teclado · 320/360 px, claro y oscuro.

### `[x] FE-33` · Inicio: primero lo tuyo y tag «Nuevo»
_(Hecho el 2026-12-22. Sin marcas, el ejercicio abre con el formulario listo. Ver BITACORA.md.)_
**Archivos:** `src/pages/Home.tsx`, `src/ui/ExerciseRow.tsx`, `src/pages/ExerciseDetail.tsx` + tests
**Cómo:** primero los ejercicios con marca y después «Sin marca», cada grupo con el orden elegido. Tag «Nuevo» (`Badge`) según `isNew`. Un ejercicio sin marcas abre con el formulario de registro listo.
**DoD:** el tag desaparece al cargar la primera marca, también sin señal · un atleta recién registrado no ve ningún «Nuevo» · buscar y ordenar siguen andando · 320/360 px, claro y oscuro.

### `[x] FE-34` · «Estadísticas» en el encabezado y destino tras cerrar sesión
_(Hecho el 2026-12-22. Color y tema quedan en la card «Apariencia». Ver BITACORA.md.)_
**Archivos:** `src/ui/AppHeader.tsx`, `src/pages/Account.tsx`, `src/app/guards.tsx` + tests
**Cómo:** link a «Estadísticas» en el encabezado; color y tema pasan a una card «Apariencia» en «Tu cuenta». Cerrar sesión a propósito no guarda el destino: hoy el siguiente ingreso cae en «Tu cuenta», aunque sea otra persona.
**DoD:** un link directo sin sesión sigue volviendo a su destino (FUN-A4) · tras cerrar sesión se entra al inicio · sin parpadeo de tema al cargar · toques ≥ 44 px a 320 px.

### `[x] FE-39` · Volver a la lista como la dejaste
_(Hecho el 2026-12-22. La lista sale de la copia local en el primer render y la posición se restaura. Ver BITACORA.md.)_
**Por qué:** al buscar, abrir un ejercicio y tocar «Ejercicios», se borra la búsqueda y la lista arranca de arriba.
**Archivos:** `src/pages/Home.tsx`, `src/hooks/`, `src/app/AppLayout.tsx` + tests
**Cómo:** la búsqueda se guarda en memoria mientras la app está abierta y `ScrollRestoration` de React Router recuerda la posición del inicio por ruta, no por entrada del historial: volver con el link es una navegación nueva. Las demás pantallas abren arriba. Va después de `FE-41`: las dos tocan la Home.
**DoD:** E2E con el link y con el botón atrás del celular · también sin señal · cerrar sesión borra la búsqueda.

### `[x] FE-40` · Encabezado según la pantalla
_(Hecho el 2026-12-22. `PageHeader` y `Screen`; `BackLink` se retira. Ver BITACORA.md.)_
**Por qué:** dentro de un ejercicio, el logo y el link para volver ocupan dos filas. La fila del link sola suma 64 px antes del contenido.
**Archivos:** `src/ui/AppHeader.tsx`, `src/ui/BackLink.tsx`, `src/app/AppLayout.tsx`, detalle, alta y edición de ejercicios, «Tu cuenta» y «Estadísticas», `design-system/01-paginas.md`, `design-system/components/AppHeader/` + tests
**Cómo:** el inicio conserva el logo y sus accesos. El resto muestra «‹» y el título (el `h1`), con las acciones de la pantalla a la derecha. «‹» lleva a la pantalla de arriba, no al historial: un link directo también tiene a dónde volver. En el detalle, los badges pasan a la card de base.
**DoD:** un solo `h1` por pantalla · «‹» anuncia su destino («Volver a Ejercicios») · un nombre de 60 caracteres se trunca sin tapar acciones a 320 px · barra del iPhone instalado respetada (`safe-area`) · el botón de instalar sigue en el inicio · claro y oscuro.

### `[x] FE-41` · «Nuevo ejercicio» como «+» junto al título
_(Hecho el 2026-12-22. La barra fija queda solo en el detalle. Ver BITACORA.md.)_
**Por qué:** es lo más llamativo del inicio aunque se usa poco. A 360×640, la lista ocupa 333 de los 640 px.
**Archivos:** `src/pages/Home.tsx`, `src/styles/app.css`, `design-system/01-paginas.md` + tests
**Cómo:** `IconButton` «+» en la fila de «Tus ejercicios», con nombre accesible «Nuevo ejercicio». Sale la barra fija y el espacio que reservaba. El estado vacío (EJE-A7) conserva su botón con texto.
**DoD:** la lista llega al borde inferior y respeta `safe-area` · el aviso de versión nueva sigue bien ubicado · sigue visible con una búsqueda sin resultados · el profe crea en el catálogo igual que hoy.

### `[x] FE-42` · «Eliminar cuenta» sin botón rojo
_(Hecho el 2026-12-22. Enlace en `danger` al final. Ver BITACORA.md.)_
**Por qué:** es lo que más resalta en «Tu cuenta» y casi nadie lo busca.
**Archivos:** `src/pages/Account.tsx`, `design-system/01-paginas.md` + tests
**Cómo:** al final de la pantalla, un enlace con texto en `danger` en lugar de la card con botón. La confirmación, la reautenticación y el bloqueo con cambios sin sincronizar no cambian (CTA-A5 a A9).
**DoD:** toque ≥ 44 px · con cambios pendientes sigue deshabilitado y dice por qué · los E2E de borrado pasan.

### `[x] FE-43` · Vista previa al compartir el link
_(Hecho el 2026-12-22, salvo la prueba en WhatsApp después del deploy 👤. Imagen de 1200×630 con el logo solo. Ver BITACORA.md.)_
**Por qué:** `index.html` no tiene etiquetas `og:`, y el link se comparte por WhatsApp.
**Archivos:** `index.html`, `src/domain/brand.ts` (dirección pública de la app), `src/build/brandHtml.ts`, `scripts/generate-icons.mjs`, `public/`, `src/build/pwaOptions.ts` + tests
**Cómo:** `og:title`, `og:description`, `og:url`, `og:image` (dirección absoluta) y `twitter:card`, con los textos de `brand.ts`. La imagen lleva solo el logo: así el nombre sigue viviendo en un único lugar. Hay que excluirla de la precarga de la PWA, que hoy toma todos los `.png`.
**DoD:** test de las etiquetas en el HTML generado · todos los links muestran la misma vista, sin datos de nadie · tras el deploy, probado en WhatsApp 👤.

### `[x] FE-44` · «Compartir la app» para el profe
_(Hecho el 2026-12-22, salvo el escaneo con celulares 👤. El QR mide 246 px a 320 px de ancho. Ver BITACORA.md.)_
**Por qué:** hoy, para sumar a alguien, el profe tiene que dictarle o pasarle la dirección por su cuenta.
**Archivos:** `src/pages/Account.tsx`, `src/ui/ShareApp.tsx`, `src/ui/appQr.ts` (generado), `scripts/generate-qr.mjs`, `src/domain/brand.ts`, `src/styles/app.css` + tests
**Cómo:** en «Tu cuenta», solo para el admin, «Compartir la app» abre un `Modal` con dos opciones:
- **QR:** en pantalla, para escanear con la cámara. La dirección es fija, así que el dibujo se genera una vez con un script y queda en el repo como SVG: anda sin señal, no suma peso de librería a la app y no pasa por servicios de terceros. La librería que lo genera es solo de desarrollo y se justifica en el `plan.md` (Art. III).
- **«Enviar por WhatsApp»:** link a `https://wa.me/?text=…` con el mensaje ya escrito; el profe elige el contacto o el grupo y lo envía. Texto literal en la spec 015.

El QR siempre va oscuro sobre blanco con su margen, también con tema oscuro (contenedor con `data-theme="light"`): invertido, muchos lectores no lo toman.
**DoD:** un atleta no ve la opción · el QR y el mensaje llevan la dirección de producción aunque se abra desde otro host, y un test falla si la dirección cambia y el QR no se regeneró · QR de 240 px o más a 320 px de ancho · se abre sin señal · sin lecturas de Firestore · escaneado en Android y iPhone 👤, siguiendo hasta crear la cuenta con Google: los navegadores internos de algunas apps bloquean ese ingreso.

### `[x] FE-45` · «+» con el color de la app
_(Hecho el 2026-12-22. Con el radio de los demás botones. Ver BITACORA.md.)_
**Por qué:** pedido del autor. En gris y sin fondo, el «+» se confunde con los íconos del encabezado.
**Archivos:** `design-system/components/bundle.css` y el README de `IconButton` (+ `pnpm sync:ds`), `src/pages/Home.tsx`, `src/styles/app.css` + tests
**Cómo:** `data-tone="accent"` en `IconButton`: relleno `accent`, ícono `on-accent`. La tinta del ícono sale del acento elegido, así que se lee con los cinco.
**DoD:** los cinco acentos, en claro y oscuro, a 320 y 360 px · 44×44 px · alineado al borde de la lista · presionado visible.

### `[x] FE-48` · Actualizar la app es obligatorio
_(Hecho el 2026-12-22. Sigue siendo una barra, no un modal. Ver BITACORA.md.)_
**Por qué:** pedido del autor. Con «Ahora no», cada uno podía seguir con una versión vieja todo el tiempo que quisiera.
**Archivos:** `src/ui/UpdateNotice.tsx`, `src/app/updateRegistration.tsx`, `src/styles/app.css` + tests
**Cómo:** el aviso de versión nueva queda con un solo botón, «Actualizar», y no se puede cerrar. Sigue siendo una barra abajo: la app se puede usar mientras tanto, y si la instalación falla nadie queda afuera.
**DoD:** APA-A11 enmendado con test · sigue tras cambiar de pantalla y tras recargar · no tapa «Registrar» · 320 y 360 px, claro y oscuro · verificado con dos builds seguidos.

## Bloque L — Código de acceso y alias editable (spec 016)

Van juntos porque los dos abren la escritura del perfil en las reglas: una sola revisión de seguridad y un solo deploy. El alias importa más con el código, porque es lo único que ve el profe para reconocer a alguien.

**Prueba previa (2026-12-22):** el diseño se probó en el emulador con una copia descartable de las reglas. Funciona sin Cloud Functions: el código se compara dentro de las reglas y el atleta nunca puede leerlo.

### `[x] DOM-17` · Código: formato y estado de acceso
_(Hecho el 2026-12-22. Ver BITACORA.md.)_
**Archivos:** `src/domain/access.ts`, `src/domain/limits.ts`, `src/domain/schemas.ts` + tests
**Cómo:** generar un código de 6 letras y números sin caracteres confundibles (0/O, 1/I/L), con `crypto.getRandomValues`. Normalizar lo tipeado (mayúsculas, sin espacios). Mínimo 6 caracteres si lo escribe el profe. Estado de acceso puro: abierto (sin código publicado), habilitado, falta código, o desconocido por falta de señal.
**DoD:** límites solo en `limits.ts` · sin señal, quien ya estaba habilitado sigue entrando, con test de tablas.

### `[x] DATA-18` · Modelo y Security Rules del código ⭐
_(Hecho el 2026-12-22. La versión es la hora de publicación y no un contador. Ver BITACORA.md.)_
**Archivos:** `firestore.rules`, `tests/rules/access.test.ts`, `tests/rules/users.test.ts`, `tests/rules/catalog.test.ts`
**Modelo:**
- `access/current` `{ version, message, publishedAt }`: lo lee toda cuenta con sesión.
- `accessSecret/current` `{ code, version }`: lo lee y escribe solo el admin; las reglas lo consultan con `get()`.
- `users/{uid}` suma `accessCode`, `accessVersion` y `accessAt`, opcionales: los perfiles actuales siguen siendo válidos.

**Reglas:** el atleta actualiza solo esos tres campos, solo en su perfil y solo si código y versión coinciden con los vigentes. Puede actualizar `alias` por separado, con los límites de hoy. El catálogo lo lee quien está habilitado o es admin; sin código publicado, toda cuenta con sesión. **Las marcas propias no exigen código:** si lo exigieran, una marca cargada sin señal se perdería cuando el código cambia antes de sincronizar.
**DoD:** permitido y denegado de cada regla · código viejo, código ajeno y versión sin código rechazados · código nuevo deja afuera a todos sin tocar sus perfiles · marca pendiente se guarda después del cambio de código · el atleta no lee `accessSecret`.

### `[x] DATA-19` · `AccessRepository` y `updateAlias`
_(Hecho el 2026-12-22. Publicar es una transacción y no un lote: sin red tiene que fallar. Ver BITACORA.md.)_
**Archivos:** `src/data/ports.ts`, `src/data/firebase/accessRepository.ts`, `src/data/firebase/accountRepository.ts`, `src/domain/errors.ts`, `src/test/memoryRepositories.ts` + tests de integración
**Cómo:** leer el código vigente (sin el secreto), validar, publicar (los dos documentos en un lote) y contar habilitados con `getCountFromServer`. Validar usa `runTransaction`: sin red rechaza y no queda en cola (en la prueba tardó ~7 s; la pantalla muestra espera). Error nuevo en el catálogo para código incorrecto, distinto de `NETWORK`.
**DoD:** integración contra emuladores · sin red → `NETWORK` y nada pendiente · un `permission-denied` del catálogo lleva a revisar el acceso, no a «Ocurrió un error inesperado.».

### `[x] FE-35` · Pantalla del código para el atleta
_(Hecho el 2026-12-22. El acceso vive en la guarda de rutas y no en la sesión: `016 tech` §6. Ver BITACORA.md.)_
**Archivos:** `src/pages/AccessCode.tsx`, `src/app/guards.tsx`, `src/app/session.tsx`, `src/data/localSnapshot.ts` + tests
**Cómo:** guarda entre la sesión y las pantallas. Muestra el comentario del profe, el campo, «Entrar», «Cerrar sesión» y «Eliminar cuenta». El acceso se guarda en la copia local para entrar al instante y sin señal.
**DoD:** se carga una vez y vale en otro dispositivo · conserva el destino del link · el admin nunca la ve · habilitado y sin señal entra igual · 320/360 px, claro y oscuro.

### `[x] FE-36` · «Código de acceso» para el profe
_(Hecho el 2026-12-22. En `/cuenta/codigo`. Las listas se llaman «Con el código» y «Sin el código», como en la spec. Ver BITACORA.md.)_
**Archivos:** `src/pages/AccessAdmin.tsx`, `src/pages/Account.tsx`, `src/app/router.tsx`, `src/pages/StatsAthletes.tsx` + tests
**Cómo:** desde «Tu cuenta»: código vigente con «Copiar», comentario, hace cuánto se publicó y «Generar código nuevo», con confirmación que avisa que todos van a tener que cargarlo. Listas «Habilitados» y «Sin código», también con quienes no tienen marcas. «Compartir la app» (`FE-44`) muestra el código vigente debajo del QR y lo suma al texto del mensaje; nunca va dentro de la dirección de la app ni del QR. Si no se pudo leer el código (sin señal), lo avisa en lugar de mandar el mensaje sin él. Las estadísticas de atletas muestran solo a los habilitados.
**DoD:** el mensaje lleva el código recién publicado, nunca el anterior; sin código publicado, solo el link · publicar necesita red y lo dice · doble toque publica uno solo · una cuenta común no llega a la pantalla · 320/360 px, claro y oscuro.

### `[x] FE-46` · Enviar el código por WhatsApp
_(Hecho el 2026-12-22. También suma el comentario a «Compartir la app». Ver BITACORA.md.)_
**Por qué:** pedido del autor. Al renovar el código hay que avisarles a todos, y «Copiar» solo lleva el código.
**Archivos:** `src/domain/share.ts`, `src/ui/WhatsAppLink.tsx`, `src/pages/AccessAdmin.tsx`, `src/ui/ShareApp.tsx`, `e2e/access.spec.ts` + tests
**Cómo:** en `/cuenta/codigo`, «Enviar por WhatsApp» abre `https://wa.me/?text=…` con el código, el comentario y la dirección de la app. El código nunca va en la dirección.
**DoD:** ACC-A14 y ACC-A16 con test · sin código publicado no aparece · toque ≥ 44 px · 320 y 360 px, claro y oscuro · probado desde un celular 👤 (`REL-3`).

### `[x] FE-37` · Alias editable
_(Hecho el 2026-12-22. Ver BITACORA.md.)_
**Archivos:** `src/pages/Account.tsx`, `src/hooks/` + tests
**Cómo:** editar el alias en la card de «Tu cuenta», con el mismo esquema del registro.
**DoD:** se ve al instante en el saludo y en la copia local · fuera de límites se rechaza en la app y en las reglas.

### `[x] SEC-5` · Revisión de seguridad del código
_(Hecho el 2026-12-22, sin hallazgos. Las reglas las revisó la misma sesión que las escribió: queda a criterio del autor sumar otro revisor antes de `REL-4`. Ver BITACORA.md.)_
**Cómo:** `/security-review` y `aikido:scan` de la rama; revisor nuevo para las reglas. Revisar en particular la prueba de códigos al azar: las reglas no limitan intentos; lo mitigan el largo del código y App Check en enforcement (`SEC-1`).
**DoD:** sin hallazgos altos ni medios abiertos · resultado en la bitácora.

### `[ ] REL-4` 👤 · Publicar el código en producción
**Orden (importa):** 1) mergear `development` a `main`: el CI publica reglas y app juntas · 2) `REL-3` cerrada · 3) esperar unos días a que los celulares tomen la versión nueva · 4) recién ahí el profe publica el primer código.
**Por qué el paso 3:** con el código publicado, una versión vieja de la app pierde el catálogo y muestra un error en lugar de la pantalla del código.
**DoD:** reglas publicadas = repo (MCP `firebase`) · probado con una cuenta común: sin código, con código y con código viejo · consumo real de un día en la consola de Firebase comparado con la tabla de esta fase (viene de `TEST-4`) · bitácora.

## Bloque M — Estadísticas por ejercicio y menos lecturas (spec 017)

### `[x] DATA-20` · Error propio para cuota agotada
_(Hecho el 2026-12-22. Código `QUOTA`. Con el cupo agotado el SDK sigue como sin señal y las lecturas del servidor llegan como `unavailable`; solo las transacciones devuelven `resource-exhausted`. Ver BITACORA.md.)_
**Archivos:** `src/domain/errors.ts`, `src/data/firebase/firestoreErrors.ts`, `specs/000-fundaciones/tech.md` §5 + tests
**Cómo:** `resource-exhausted` pasa de `ERROR` a un código propio, con un texto que diga que las marcas quedan guardadas en el celular y se sincronizan después.
**A revisar:** guardar una marca lee antes el historial; con la cuota agotada esa lectura puede fallar y la marca no se guardaría. Y «Atletas» debería mostrar la última lectura guardada (hoy lo hace solo sin señal).
**DoD:** test del mapeo · comprobar qué error entrega el SDK en una lectura del servidor con la cuota agotada: puede llegar como `unavailable`; si es así, anotarlo en la bitácora.

### `[x] DOM-18` · Resumen por ejercicio
_(Hecho el 2026-12-22. `summarizeByExercise` e `isStaleMark`. Dejar afuera a los no habilitados queda en `FE-36`: el código todavía no existe. Ver BITACORA.md.)_
**Archivos:** `src/domain/athletes.ts` + tests
**Cómo:** con los mismos datos que ya trae la lista de atletas (el `current` de cada ejercicio), agrupar por ejercicio del catálogo: cuántos atletas tienen marca, la lista ordenada por valor y quiénes tienen una marca de hace más de 90 días. Los ejercicios propios de cada atleta no se agrupan.
**DoD:** tests de tablas: gimnástico en reps, ejercicio borrado, empates, sin marcas, atletas no habilitados y el admin afuera.

### `[x] DATA-21` · «Atletas» se lee una vez por día
_(Hecho el 2026-12-22, adelantado a la fase porque el riesgo ya estaba en producción. Spec 014, ATL-A7. 22 tests nuevos; gate con 1.491. Probado en el emulador: una marca nueva no aparece el mismo día y sí al cambiar la fecha. Sin publicar. Ver BITACORA.md.)_
**Por qué:** cada apertura de «Atletas» lee ~2.800 documentos, también al ir a «Mías» y volver. Con ~12 aperturas en un día se agota la cuota de todos.
**Archivos:** `src/data/localSnapshot.ts`, `src/data/ports.ts`, `src/data/firebase/athletesRepository.ts`, `src/domain/format.ts`, `src/hooks/useAthletes.ts`, `src/pages/StatsAthletes.tsx` + tests
**Cómo:** la primera apertura de cada fecha local lee del servidor; el resto del día sale de la copia local, también al recargar. Lo mismo por cada atleta. Un texto dice que los datos se actualizan una vez por día, con la fecha y la hora de la última lectura. Sin botón para forzarla. Se borra al cerrar sesión (MEJ-A8).
**DoD:** segunda apertura en el día sin lecturas, con test · otra cuenta nunca ve la copia · sin señal muestra lo guardado **con su fecha**, nunca como si fuera actual (enmienda ATL-A6).

### `[x] FE-38` · «Por atleta» y «Por ejercicio»
_(Hecho el 2026-12-22. `StatsExercises.tsx`. «Reintentar» también en «Por atleta». Ver BITACORA.md.)_
**Archivos:** `src/pages/Stats.tsx`, `src/pages/StatsAthletes.tsx`, `src/pages/StatsExercises.tsx` + tests
**Cómo:** dentro de «Atletas», un selector entre las dos vistas. Cada ejercicio muestra cuántos atletas tienen marca y se abre en su lista, con dirección propia. Usa la misma lectura del día y el mismo aviso de ATL-A7, sin «Actualizar». «Reintentar» solo si la lectura falló y no hay nada guardado.
**Fuera de alcance:** % de evolución por ejercicio, porque obliga a leer el historial de todos.
**DoD:** cambiar de vista no lee nada, con test · un atleta (no admin) no llega a la vista · 320/360 px, claro y oscuro, con 200 atletas.

### `[x] FE-47` · Cuántos atletas activos e inactivos
_(Hecho el 2026-12-22. Sin lecturas nuevas. Ver BITACORA.md.)_
**Por qué:** pedido del autor. La lista muestra solo a quienes tienen marcas: no se sabía cuánta gente hay en la app ni cuántos no cargaron el código.
**Archivos:** `src/domain/athletes.ts`, `src/data/localSnapshot.ts`, `src/hooks/useAthletes.ts`, `src/pages/StatsAthletes.tsx`, `src/styles/app.css`, `e2e/access.spec.ts` + tests
**Cómo:** se cuentan los perfiles, que «Atletas» ya lee una vez por día. Activo es quien cargó el código vigente; sin código publicado, todos.
**DoD:** ATL-A8 con test · sin lecturas nuevas · la copia guardada por una versión anterior se vuelve a leer sin error · 320 y 360 px, claro y oscuro.

### `[x] DATA-22` · Catálogo: solo lo que cambió
_(Hecho el 2026-12-22. `catalogSource.ts`, compartido por la lista, el detalle, el catálogo del profe y «Atletas». Lectura completa cada 30 días. Ver BITACORA.md.)_
**Por qué:** cada ingreso relee el catálogo entero (~30 lecturas). La caché actual da velocidad pero no ahorra: pasados 30 minutos, Firestore cobra la consulta completa.
**Archivos:** `src/data/firebase/catalogRepository.ts`, `src/data/firebase/exercisesRepository.ts`, `src/data/localSnapshot.ts` + tests
**Cómo:** catálogo guardado en el dispositivo más una consulta de lo modificado después del último `updatedAt` visto. Alcanza porque el borrado es lógico (`deleted: true`) y también actualiza `updatedAt`. La marca de tiempo es siempre la del servidor, nunca el reloj del celular. El detalle toma el ejercicio del catálogo de esa copia.
**DoD:** sin cambios, una lectura por ingreso · alta, edición y borrado del profe llegan en el siguiente ingreso · dispositivo nuevo o tras cerrar sesión, lectura completa · las escrituras del profe sin señal se ven al instante.

### `[x] DATA-23` · Historial desde lo guardado
_(Hecho el 2026-12-22. El contrato de datos corre también con las copias del dispositivo. Una marca propia hace releer ese historial una vez. Ver BITACORA.md.)_
**Por qué:** cada ejercicio que se abre lee ~10 documentos aunque no haya marcas nuevas.
**Archivos:** `src/data/firebase/exercisesRepository.ts`, `src/data/localSnapshot.ts` + tests
**Cómo:** la lista de ejercicios del atleta (~12 lecturas) **sigue consultándose al entrar**: es la que avisa qué cambió, también desde otro celular. Alta, edición y borrado de una marca ya actualizan el `updatedAt` del ejercicio en el mismo lote. Si coincide con el de la copia, el historial sale de la copia; si no, se lee. La lectura previa a guardar una marca también usa la copia cuando está al día. «Mías» se beneficia sin cambios.
**DoD:** reabrir un ejercicio sin cambios no lee registros, con test de integración · una marca cargada en otro dispositivo aparece · con una escritura pendiente, el historial es correcto · la lista servida desde la caché no alcanza para dar por buena la copia.

### `[x] SEC-6` · Revisión de las copias locales
_(Hecho el 2026-12-22, sin hallazgos altos ni medios. `e2e/privacy.spec.ts` busca los datos en todo el almacenamiento del navegador después de salir. Ver BITACORA.md.)_
**Cómo:** `/security-review` y `aikido:scan`. Foco en que no quede nada de atletas ni de otra cuenta en el dispositivo tras cerrar sesión, borrar la cuenta o cambiar de usuario.
**DoD:** sin hallazgos altos ni medios abiertos · resultado en la bitácora.

### `[x] TEST-4` · E2E, trazabilidad y consumo de la v3
_(Hecho el 2026-12-22. 233 criterios, 0 pendientes. El consumo real solo se puede medir después del deploy: pasó a `REL-4`. Ver BITACORA.md.)_
**Cómo:** E2E de porcentajes a 360×640, registrar con confirmación, volver a la lista con búsqueda y posición, tamaños de toque, «Nuevo» que desaparece, compartir solo para el admin, código (sin, con y vencido) y vista por ejercicio. `pnpm trace` con los criterios de 015, 016 y 017. Tras el deploy, comparar el consumo real en la consola de Firebase con la tabla de esta fase.
**DoD:** `pnpm test:e2e` en verde en Pixel 7 e iPhone · trazabilidad sin pendientes · consumo real anotado en la bitácora.

---

# Fase 8 — Series por RM (spec 018) · P1

Pedido de la profe, definido con el autor el 2026-12-22. El atleta anota series («5 × 80 kg») que quedan guardadas dentro de su RM vigente. Un RM nuevo empieza con la lista vacía, y las anteriores se ven en el historial.

**Costo estimado** con 176 ingresos por día: de ~8.300 a ~11.100 lecturas (22 % del cupo) y ~1.060 escrituras más (5 %). Detalle en [`018 tech`](../specs/018-series/tech.md) §7.

**Antes de mergear esta fase a `development`: publicar la v3 (`REL-3`).** `main` sigue en la versión anterior, que gasta unas 90 lecturas por ingreso en lugar de 30 y relee «Atletas» en cada apertura. Con las dos cosas juntas no se sabría qué movió el consumo.

## Mapa de dependencias

```
DEC-7 (spec 018)
 ├─► PR A:  DOM-19 ─► DATA-24 ⭐ ─► DATA-25
 └─► PR B:  DATA-25 ─► FE-49 ⭐ ─► FE-50, FE-51 ─► SEC-7, TEST-5 ─► REL-5 👤
REL-3 👤 (publicar la v3) ─► merge de PR A
```

### `[x] DEC-7` · Decisiones y spec de las series
_(Hecho el 2026-12-22. Spec 018 con `tech`, `plan` y `tasks`, y enmiendas en 000, 004, 005, 010 y 015. Ver BITACORA.md.)_
**Decisiones del autor:**
- **Sin RM no hay series** y la sección no se muestra. Quien no sabe su RM lo estima primero.
- **Hasta 20 series por RM.**
- **Se llaman «Series»,** porque «marca» ya es el RM.
- **La calculadora usa solo el RM vigente.** Tocar un RM del historial despliega sus series en lugar de elegirlo como base. El que tiene series lo indica.
- **La app avisa cuando el RM estimado sube.**
- **Sección plegable debajo de la calculadora,** como la estimación. Las series se borran, no se editan. Un RM nuevo limpia la lista; borrar un RM borra sus series.
- **Van dentro del RM, no en documentos nuevos,** para no gastar cupo.
- **No hace falta que anden sin señal.**

**Quedaron en la spec con la opción propuesta:** el aviso pide 0,5 kg de diferencia o más y mira series de hasta 10 repeticiones · en el historial las series se ven sin tacho.
**DoD:** spec sin `[NEEDS CLARIFICATION]` · enmiendas con fecha · entrada en la bitácora.

## PR A — Dominio, reglas y datos (sin cambios visibles)

### `[x] DOM-19` · Series y RM estimado que sube
_(Hecho el 2026-12-22 en `feat/series-datos`. Límites, validación, textos y `risenEstimate` con los valores de SER-A12. Ver BITACORA.md.)_
**Archivos:** `src/domain/series.ts` (nuevo), `src/domain/limits.ts`, `src/domain/schemas.ts`, `src/domain/commands.ts` + tests
**Cómo:** tipos y funciones de `018 tech` §4. `risenEstimate` reusa `estimateRm`.
**DoD:** los valores de referencia de SER-A12 con test · límites solo en `limits.ts` · `RmEntry` no cambia: gráfico, estadísticas y «Atletas» quedan sin tocar.

### `[x] DATA-24` ⭐ · Reglas: series de a una
_(Hecho el 2026-12-22 en `feat/series-datos`, sin deploy. 32 tests de reglas nuevos, 255 en total. Ver BITACORA.md.)_
**Archivos:** `firestore.rules`, `firestore.indexes.json`, `tests/rules/entries.test.ts`
**Cómo:** `018 tech` §2. Modificar un registro cambia sus campos o agrega o saca una serie, nunca las dos cosas. `series` fuera de los índices automáticos.
**DoD:** permitido y denegado: primera serie, 20 y 21, forma, límites, dos a la vez, reemplazo, serie con `rmKg`, otro usuario, anónimo · un registro sin `series` sigue siendo válido · **editar un RM desde una versión anterior de la app conserva sus series** · sin `get()` ni `exists()` nuevos.

### `[x] DATA-25` · Guardar y leer series
_(Hecho el 2026-12-22 en `feat/series-datos`. El contrato suma 7 casos y pasa en memoria y en el emulador, con y sin copias. Ver BITACORA.md.)_
**Archivos:** `src/data/ports.ts`, `src/data/trackWrites.ts`, `src/data/localSnapshot.ts`, `src/data/firebase/converters.ts`, `src/data/firebase/exercisesRepository.ts`, `src/test/memoryRepositories.ts`, `src/test/contracts/dataContract.ts` + tests
**Cómo:** `addSerie` y `removeSerie` con `arrayUnion` y `arrayRemove`, y el `updatedAt` del ejercicio en el mismo lote. Sin lectura previa. La copia local guardada sin `series` se descarta y se lee de nuevo; el prefijo de la copia no cambia.
**DoD:** el contrato pasa en memoria y en el emulador, con y sin copias · dos dispositivos que agregan a la vez no se pisan · reabrir sin cambios no lee (LEC-A9) · la copia de una versión anterior no esconde series · un RM nuevo nace sin series y no toca las del anterior.

## PR B — Pantallas

### `[x] FE-49` ⭐ · Sección «Series»
_(Hecho el 2026-12-22 en `feat/series-datos`. Sección plegable debajo de la calculadora; los seis porcentajes terminan a 387 px en 360×640. «Series», «Estimación de RM» y «Ver quién lo cargó» comparten `bv-collapse`. Ver BITACORA.md.)_
**Archivos:** `src/ui/SeriesSection.tsx` y `src/ui/SeriesList.tsx` (nuevos), `src/ui/RmEstimate.tsx`, `src/pages/ExerciseDetail.tsx`, `design-system/` (+ `pnpm sync:ds`) + tests
**Cómo:** SER-A1 a A7. Plegable como «Estimación de RM», debajo de la calculadora. Sin RM no se muestra.
**DoD:** los seis porcentajes siguen a la vista a 360×640 (USO-A4) · doble toque agrega una sola · foco y anuncio después de agregar y de borrar · toques ≥ 44 px y campos de 16 px · 320 y 360 px, claro y oscuro · cambio del design system en la bitácora.

### `[x] FE-50` · Historial: ver las series y dejar de elegir la base
_(Hecho el 2026-12-22 en `feat/series-datos`. La base es siempre el RM vigente. La fila con series las despliega; sin series no es un botón. Ver BITACORA.md.)_
**Archivos:** `src/ui/HistoryRow.tsx`, `src/pages/ExerciseDetail.tsx`, `src/hooks/useEntryEditor.ts`, `src/pages/EditExercise.tsx`, `design-system/components/HistoryRow/`, `design-system/01-paginas.md` (+ `pnpm sync:ds`) + tests
**Cómo:** SER-A8 a A10. Se retiran `baseId`, «Histórico» y la ayuda «Tocá uno para usarlo de base». La fila con series es un botón con `aria-expanded`; sin series, no es un botón.
**DoD:** registrar un RM con fecha vieja no cambia la calculadora, con test · los tests de CAL-A8, REG-A9 y REG-A10 dicen lo nuevo · editar y borrar siguen andando en los ejercicios del catálogo · la confirmación nombra las series en el detalle y en «Editar ejercicio» · 320 y 360 px, claro y oscuro.

### `[x] FE-51` · Aviso «Tu RM estimado subió»
_(Hecho el 2026-12-22 en `feat/series-datos`. El aviso va entre el encabezado y el panel: se ve con la sección cerrada. Ver BITACORA.md.)_
**Archivos:** `src/ui/SeriesSection.tsx`, `src/pages/ExerciseDetail.tsx` + tests
**Cómo:** SER-A11 y A12. Se calcula al mostrar, sin guardar nada. «Guardar como RM» abre el formulario de EST-A5.
**DoD:** se ve con la sección cerrada · no aparece con 95,3 sobre 100 ni con 20 repeticiones · se va al guardar el RM y al borrar la serie · no empuja los porcentajes · 320 y 360 px, claro y oscuro.

### `[x] SEC-7` · Revisión de seguridad de las series
_(Hecho el 2026-12-22 en `feat/series-datos`. Sin hallazgos altos ni medios. Aikido: 22 archivos en 0; la parte de infraestructura no corrió porque falta Checkov. Ver BITACORA.md.)_
**Cómo:** `/security-review` y `aikido:scan` de la rama. Foco en las reglas de `DATA-24` y en que las copias locales con series se borren al cerrar sesión.
**DoD:** sin hallazgos altos ni medios abiertos · resultado en la bitácora.

### `[x] TEST-5` · E2E y trazabilidad de las series
_(Hecho el 2026-12-22 en `feat/series-datos`. E2E en Pixel 7 e iPhone con el ejemplo del autor; `PENDING_CRITERIA` queda vacío. Ver BITACORA.md.)_
**Cómo:** E2E con el ejemplo del autor: RM de 100, series 5 × 80, 3 × 90 y 2 × 100, aviso de RM estimado, RM nuevo de 110, lista vacía y las tres series en el historial del de 100. `pnpm trace`.
**DoD:** `pnpm test:e2e` en verde en Pixel 7 e iPhone · `PENDING_CRITERIA` sin criterios `SER`.

### `[ ] REL-5` 👤 · Publicar las series y medir
**Cómo:** 1) anotar el consumo diario de la v3 ya publicada (`REL-4`) · 2) mergear a `main`: el CI publica reglas, índices y app · 3) una semana después, comparar lecturas y escrituras con la tabla de `018 tech` §7 · 4) mostrárselo a la profe.
**DoD:** reglas publicadas = repo (MCP `firebase`) · consumo real en la bitácora · la respuesta de la profe anotada.

---

# Fase 9 — Nombre nuevo y orden del detalle · P1

Pedido del autor del 2026-12-23. Son enmiendas de specs existentes, sin reglas ni datos nuevos.

### `[x] DEC-8` · Nombre «RM DN'T-QT.» y orden del detalle
_(Hecho el 2026-12-23. Enmiendas en 003, 004, 005, 007, 010, 011, 015 y 018, y en `design-system/`. Ver BITACORA.md.)_
**Decisiones del autor:**
- **El nombre es «RM DN'T-QT.», con el punto** en todos lados, también en los mensajes.
- **Las notas del atleta y las del profe van separadas:** «🗨️ Mis notas» y «🗨️ Notas de la profe», cada una solo si hay algo escrito.
- **«Estadísticas» queda solo con «Evolución»:** «RM por ejercicio» repetía el inicio.
- **El dial va antes que los porcentajes** y el historial pasa a ser una card plegable.
- **Cuatro títulos llevan emoji,** como excepción a la regla del design system.

### `[x] FE-52` · Nombre nuevo de la app
_(Hecho el 2026-12-23 en `feat/nombre-y-orden-detalle`. `generate-icons.mjs` toma el nombre de `brand.ts`: el próximo cambio es de un solo lugar. Ver BITACORA.md.)_
**Archivos:** `src/domain/brand.ts`, `scripts/generate-icons.mjs`, SVG de marca, `design-system/`, `CLAUDE.md` + tests
**DoD:** manifest, `<title>`, vista previa del link, encabezado, login, pantalla de inicio y mensajes de WhatsApp con el nombre nuevo · entra a 320 px.

### `[x] FE-53` · Estadísticas: solo «Evolución»
_(Hecho el 2026-12-23 en `feat/nombre-y-orden-detalle`. STA-A8 retirado. Ver BITACORA.md.)_
**Archivos:** `src/pages/Stats.tsx` + tests
**DoD:** una sola sección en «Mías» · «Atletas» del profe no cambia.

### `[x] FE-54` ⭐ · Detalle: orden nuevo, notas separadas e historial plegable
_(Hecho el 2026-12-23 en `feat/nombre-y-orden-detalle`. El dial y los seis porcentajes entran a 360×640: terminan a 536 px y la barra fija empieza a 560. Ver BITACORA.md.)_
**Archivos:** `src/pages/ExerciseDetail.tsx`, `src/ui/CollapseHeading.tsx` (nuevo), `src/ui/Calculator.tsx`, `src/ui/SeriesSection.tsx`, `src/ui/RmEstimate.tsx`, `src/styles/app.css` + tests
**DoD:** orden de USO-A4 con test · notas de cada uno solo si existen · el historial arranca cerrado y conserva editar, borrar, series y gráfico · 320 y 360 px, claro y oscuro.

---

# Fase 10 — Identidad del box y «Tu cuenta» · P1

Pedido del autor del 2026-12-23. Enmiendas de las specs 002, 004 y 007, sin reglas ni datos nuevos.

### `[x] DEC-9` · Tipografía, logo y datos del box
_(Hecho el 2026-12-23. Enmiendas en 000, 002, 004, 007 y 011, y en `design-system/`. Ver BITACORA.md.)_
**Decisiones del autor:**
- **La tipografía es la de dontquitprogram.com,** en toda la app.
- **El logo del box va al pie de la app y en el perfil,** ni muy chico ni muy grande.
- **El perfil avisa que la app es de uso exclusivo** de los atletas de Don't Quit, con derecho de admisión, y quién la administra.
- **Las consultas técnicas van a un correo a la vista.**

### `[x] FE-55` · Montserrat en toda la app
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Una familia en vez de dos. Ver BITACORA.md.)_
**Archivos:** `src/styles/fonts.css`, `design-system/` (tokens, bundle y vistas previas), `src/styles/app.css` + tests
**DoD:** APA-A13 con test · cifras de ancho fijo en todos los datos · sin cortes a 320 px · dial y seis porcentajes a la vista a 360×640.

### `[x] FE-56` · Logo del box al pie
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Un PNG de 13 KB sirve para los dos temas. Ver BITACORA.md.)_
**Archivos:** `src/ui/BoxLogo.tsx` (nuevo), `src/assets/dont-quit.png` (nuevo), `Screen`, `AuthLayout`, `NotFound` + tests y E2E
**DoD:** APA-A14 con test · abajo de todo con poco contenido · la barra fija no lo tapa.

### `[x] FE-57` ⭐ · «Tu cuenta» agrupada, con el aviso y los contactos
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Ver BITACORA.md.)_
**Archivos:** `src/pages/Account.tsx`, `src/ui/ActionRow.tsx` (nuevo), `src/ui/ShareApp.tsx`, `src/ui/Icons.tsx`, `src/domain/brand.ts` + tests y E2E
**DoD:** CTA-A13, A14 y A15 con test · filas de 44 px o más · «Eliminar cuenta» sigue última · 320 y 360 px, claro y oscuro.

### `[x] FE-58` · «📈 Historial»
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. El mismo día `FE-60` cambió el emoji por un ícono. Ver BITACORA.md.)_
**Archivos:** `src/pages/ExerciseDetail.tsx` + tests
**DoD:** el emoji se ve y no se lee en voz alta.

### `[x] DEC-10` · Magenta, íconos, explicaciones y ejercicios propios
_(Hecho el 2026-12-23. Enmiendas en 003, 004, 007, 010 y 018, y en `design-system/`. Ver BITACORA.md.)_
**Decisiones del autor:**
- **Magenta es una opción más de color.**
- **Los títulos del detalle llevan íconos de la app,** no emoji.
- **Cada sección explica para qué sirve,** en un tono profesional e inspirador.
- **En el inicio se distingue lo que cargó el atleta de lo que cargó la profe.**

### `[x] FE-59` · Acento magenta
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Seis colores. Ver BITACORA.md.)_
**Archivos:** `src/domain/accent.ts`, `public/theme-init.js`, `design-system/` (tokens, bundle, `AccentPicker`) + tests
**DoD:** APA-A4 con test · contraste AA en claro y oscuro · los seis de 44 px, en una fila a 360 px y en dos a 320.

### `[x] FE-60` · Íconos en los títulos del detalle
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Sin emoji en toda la interfaz. Ver BITACORA.md.)_
**Archivos:** `src/ui/CollapseHeading.tsx`, `src/ui/Icons.tsx`, `src/pages/ExerciseDetail.tsx`, `design-system/assets/Icons/` + tests y E2E
**DoD:** un ícono por sección · ningún emoji en `src/`, con test.

### `[x] FE-61` · Una explicación en cada sección
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Ver BITACORA.md.)_
**Archivos:** `src/ui/CollapseHeading.tsx`, `src/pages/ExerciseDetail.tsx`, `src/ui/SeriesSection.tsx`, `src/ui/RmEstimate.tsx` + tests
**DoD:** se lee con la sección cerrada · el lector de pantalla la anuncia como descripción del botón.

### `[x] FE-62` · Tags «Box» y «Propio» en el inicio
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Primero solo «Propio»; el autor pidió identificar los dos. Ver BITACORA.md.)_
**Archivos:** `src/ui/ExerciseRow.tsx`, `design-system/components/ExerciseRow/` + tests y E2E
**DoD:** EJE-A5 con test · tags en un renglón propio, el último de cada fila · sin desborde a 320 px.

### `[x] FE-63` · Buscar la versión nueva al volver a la app
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Solo al volver, por decisión del autor. Falta verlo en un celular (`REL-3`). Ver BITACORA.md.)_
**Por qué:** después de un deploy, el autor abrió la app desde el ícono y el aviso no salió hasta recargar una o dos veces.
**Archivos:** `src/app/updateRegistration.tsx`, `src/test/pwaRegisterFake.ts` + tests
**DoD:** APA-A11 enmendado con test · verificado en Chromium con dos versiones seguidas, sin recargar.

### `[x] DEC-11` · Don't Quit Program y ayuda por WhatsApp
_(Hecho el 2026-12-23. Enmiendas de CTA-A14 y CTA-A15 en 002, y en `design-system/`. Ver BITACORA.md.)_
**Decisiones del autor:**
- **El perfil suma la plataforma Don't Quit Program,** al lado del Instagram.
- **La ayuda técnica es solo por WhatsApp,** en un chat directo. Se va el correo de `DEC-9`.
- **El número no se muestra en la app.**

### `[x] FE-64` · Don't Quit Program en «Tu cuenta»
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. Ver BITACORA.md.)_
**Archivos:** `src/domain/brand.ts`, `src/pages/Account.tsx`, `src/ui/Icons.tsx` + tests y E2E
**DoD:** CTA-A14 con test · se abre en otra pestaña y lo avisa.

### `[x] FE-65` · Ayuda por WhatsApp
_(Hecho el 2026-12-23 en `feat/perfil-y-marca-del-box`. El secret `VITE_SUPPORT_WHATSAPP` ya está cargado en GitHub; sin él «Ayuda» no aparece. Falta probarlo en un teléfono 👤. Ver BITACORA.md.)_
**Archivos:** `src/domain/support.ts` (nuevo), `src/app/support.ts` (nuevo), `src/pages/Account.tsx`, `src/ui/ActionRow.tsx`, `.env.example`, `.github/workflows/ci.yml`, `src/build/workflows.repo.test.ts`, `playwright.config.ts` + tests y E2E
**DoD:** CTA-A15 con test · el número no está en la página ni en el repositorio · probado en un teléfono con WhatsApp 👤.

### `[x] FE-66` · % de evolución en el ejercicio
_(Hecho el 2026-12-29 en `feat/evolucion-en-ejercicio`. Ver BITACORA.md.)_
**Archivos:** `src/pages/ExerciseDetail.tsx`, `src/styles/app.css` + tests
**DoD:** CAL-A11 con test · a 320 y 360 px los badges no pierden ancho por el %.

---

# Fase 11 — Compartir y tutorial (spec 019) · P1

Pedido del autor del 2026-12-31. `specs/019-compartir-y-tutorial/{spec,plan,tasks}.md`; enmiendas en 002, 003, 015 y 016. El tutorial va último: también explica el botón de compartir.

### `[x] DEC-12` · Qué comparte cada uno y cómo se ve
_(Hecho el 2026-12-31. Ver BITACORA.md.)_
**Decisiones del autor:**
- **El atleta comparte la app sin el código de acceso:** quien recibe el link se lo pide a la profe.
- **La imagen del RM va en fondo negro con letra blanca,** con el diseño de la app y sin «Es una promesa».

### `[x] FE-67` · Ordenar por «Sin marca»
_(Hecho el 2026-12-31. Ver BITACORA.md.)_
**Archivos:** `src/domain/exercises.ts`, `src/pages/Home.tsx` + tests
**DoD:** COM-A18 con test.

### `[x] FE-68` · Compartir la app, para atletas
_(Hecho el 2026-12-31. Ver BITACORA.md.)_
**Archivos:** `src/domain/share.ts`, `src/ui/ShareApp.tsx`, `src/pages/Account.tsx` + tests y E2E
**DoD:** COM-A1 a A3 con test · el atleta no pide el código al servidor.

### `[x] FE-69` · Compartir una marca en redes
_(Hecho el 2026-12-31. Ver BITACORA.md.)_
**Archivos:** `src/domain/entries.ts`, `src/domain/share.ts`, `src/lib/share.ts` (nuevo), `src/lib/markImage.ts` (nuevo), `src/ui/ShareMarkDialog.tsx` (nuevo), `src/ui/SavedNotice.tsx`, `src/pages/ExerciseDetail.tsx`, `src/pages/NewExercise.tsx` + tests y E2E
**DoD:** COM-A4 a A12 con test · a 360 × 640 el dial y los porcentajes siguen entrando.

### `[x] FE-70` · Tutorial en la página del ejercicio
_(Hecho el 2026-12-31. Ver BITACORA.md.)_
**Archivos:** `src/ui/Tour.tsx` (nuevo), `src/ui/tourPlacement.ts` (nuevo), `src/ui/exerciseTour.ts` (nuevo), `src/pages/ExerciseDetail.tsx`, `design-system/assets/Icons/info.svg` (nuevo) + tests y E2E
**DoD:** COM-A13 a A17 con test · 320 × 568 y 360 × 640, claro y oscuro.

### `[x] FE-71` · Compartir en una card propia
_(Hecho el 2026-12-31. Ver BITACORA.md.)_ Pedido del autor después de probarlo en su celular.
**Archivos:** `src/ui/ShareMarkCard.tsx` (nuevo), `src/pages/ExerciseDetail.tsx`, `src/ui/ShareMarkDialog.tsx`, `src/ui/exerciseTour.ts`, `src/styles/app.css` + tests y E2E
**DoD:** COM-A4, A6 y A16 enmendados y con test · el tutorial la señala en su lugar nuevo · 320 y 360 px, claro y oscuro.

### `[ ] REL-6` · Probar compartir en celulares 👤
_(El 2026-12-31 el autor lo probó bien en un Android con Chrome, contra la versión local y antes de `FE-71`. Faltan el iPhone y la app instalada.)_
**Cómo:** con la app publicada, en un Android y un iPhone, desde el navegador y con la app instalada: «Compartir» en un RM → Instagram → historia, y Facebook. Ver que llegue la imagen, que el texto esté copiado para pegar y que al escribir @dontquit.bahiablanca se pueda elegir la cuenta.

---

# Backlog · P2

_(`BK-1` pasó a `FE-15`.)_
