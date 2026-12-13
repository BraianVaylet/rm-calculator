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

### `[ ] DEC-2` · Nombre y marca del producto · P1
**Objetivo:** definir nombre, wordmark, ícono y acento por defecto.
**Referencia:** `design-system/assets/Brand/`, `specs/007-apariencia-instalable/spec.md` (APA-A10).
**Mientras tanto:** se usa "BV Cross" como placeholder en logo y manifest; los textos de producto viven en un único módulo (`src/domain/brand.ts`) para cambiarlos en un lugar.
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

# Backlog · P2

### `[ ] BK-1` · Gráfico de progresión (spec 008)
**Bloqueada:** tiene 2 clarificaciones pendientes en `specs/backlog/008-grafico-progresion/spec.md`. No planificar hasta resolverlas.
