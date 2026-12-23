# CLAUDE.md — contexto permanente del proyecto

Instrucciones para modelos de IA que trabajen en este repositorio. **Leer esto antes de tocar cualquier archivo.**

---

## Qué es esto

Webapp **mobile-first** para que atletas de CrossFit registren sus RMs y calculen en segundos el peso a cargar para un porcentaje. Derivada de bv-cross pero escrita **desde cero** sobre **Firebase** (Auth con Google + email/contraseña, Firestore accedido desde el cliente, Hosting). Se llama **RM DN'T-QT.**, con el punto (`DEC-8`, 2026-12-23; antes «RM-DQ»); el nombre vive solo en `src/domain/brand.ts`.

**El requisito duro: se usa de pie, con una mano, entre series, en un box con señal mala.** Abrís el ejercicio, tocás el porcentaje y ves el peso. Si una decisión técnica choca con eso, gana el requisito.

---

## Antes de empezar cualquier tarea

1. Leer [`docs/ACTION_PLAN.md`](docs/ACTION_PLAN.md) y buscar la tarea por ID.
2. Leer lo que la tarea referencia: `specs/NNN/spec.md` + `tech.md`, y el componente en `design-system/`.
3. Feature nueva sin `plan.md`/`tasks.md` → escribirlos primero (proceso SDD de [`specs/README.md`](specs/README.md)). No codear una feature con `[NEEDS CLARIFICATION]` abiertos.
4. **TDD con la skill `tdd`**: test primero, **verlo fallar** por la razón correcta, después el código.
5. Gate: `pnpm lint && pnpm typecheck && pnpm test`. Con el gate roto no se pasa a la tarea siguiente.
6. Al terminar: **`/cerrar-tarea <ID>`** — marca `[x]` en el plan y escribe la entrada en [`docs/BITACORA.md`](docs/BITACORA.md).

---

## Fuentes de verdad (en orden)

1. [`specs/constitution.md`](specs/constitution.md) — principios no negociables.
2. [`design-system/`](design-system/README.md) — **canónico en lo visual**. Donde difiera de `specs/design-system.md`, gana `design-system/` (decisión 2026-12-12, ver bitácora).
3. `specs/NNN-*/spec.md` (qué) y `tech.md` (contratos, algoritmos, tests).
4. [`docs/BITACORA.md`](docs/BITACORA.md) — decisiones y desvíos ya aprobados. Antes de "mejorar" algo, buscá si ya se discutió.

---

## Las reglas

1. **Capas estrictas.** `src/domain/` (puro, sin I/O) ← `src/data/ports.ts` (contratos) ← `src/data/firebase/` (adaptadores). La UI (`src/pages`, `src/ui`, `src/hooks`) solo conoce puertos y dominio. **Ningún import de `firebase/*` fuera de `src/data/firebase/`.**
2. **Límites en un solo lugar:** `src/domain/limits.ts`. Los esquemas Zod del cliente y las tablas de tests de `firestore.rules` salen de ahí.
3. **Offline-first.** Ninguna escritura espera al servidor para actualizar la UI o navegar (`WriteResult.value` vs `synced`). **Sin transacciones con lectura** en operaciones que deben andar offline; excepciones: las precargas de cuenta y del catálogo (spec 009), y cargar o publicar el código de acceso (spec 016), que sin red tienen que fallar en lugar de quedar en cola.
4. **Security Rules deny-by-default**, ownership por `request.auth.uid`, campos permitidos, límites y `request.time`. Ninguna regla sin test del caso permitido **y** del denegado.
5. **Dev y tests solo contra emuladores** (`demo-rm-calculator`). Nunca contra el proyecto real.
6. **CSS propio sobre tokens.** Solo `var(--token)` de `tokens.css` y clases `bv-*` de `bundle.css`. Nunca hex, `#fff` ni `#000` literales. Sin Tailwind ni librerías de UI, íconos o gráficos.
7. **El acento se gasta poco:** relleno del primario, selección y logo. Como texto, siempre `accent-ink`. La escala `load-1..5` es dato, nunca decoración, y siempre va con su nivel o palabra.
8. **Dark mode y anti-parpadeo** en todo lo visual desde el primer commit.
9. **Mínimo táctil 44 px.** Columna de 448 px. Probado a 320 y 360 px.
10. **Errores siempre como `AppError`** del catálogo de `000 tech §5`. Ningún error de Firebase llega crudo a la UI.
11. **Todo PR sube la versión de la app.** Antes de crearlo, `version` de `package.json` tiene que ser mayor que la de la rama destino, y el cambio va en un commit del mismo PR. Parche (`1.0.1`) para arreglos y cambios internos; menor (`1.1.0`) si el usuario ve algo nuevo o distinto; mayor (`2.0.0`) solo si lo pide el autor. Es la que muestra «Tu cuenta» (CTA-A11).

---

## Convenciones

- TypeScript `strict`. Sin `any` salvo comentario que lo justifique.
- Funciones puras en dominio; sin mutar argumentos.
- Nombres: componentes `PascalCase`, hooks `useX`, módulos `camelCase`. Ids opacos `string`.
- **UI en español rioplatense con voseo**; textos literales de las specs (no parafrasear). Números `78,25`, fechas `dd/mm/aaaa`, "hoy" = fecha local.
- Código y nombres técnicos en inglés como en las specs (`ExercisesRepository`, `rmKg`); comentarios, tests (`describe`/`it`) y commits en español.
- Biome para lint y formato.
- Dependencia nueva = justificación en el `plan.md` que la introduce (Art. III). Versión exacta (sin `^`) y con **al menos dos semanas publicada**: lo impone `minimumReleaseAge` en `pnpm-workspace.yaml`. Si pnpm rechaza una versión, se elige una anterior; nunca se agrega una excepción.

---

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Vite en :5173 contra emuladores |
| `pnpm emulators` | Auth :9099, Firestore :8080, Hosting :5000, UI :4000 |
| `pnpm seed` | Cuentas y marcas de prueba en los emuladores ya levantados; `--limpiar` borra todo antes |
| `pnpm test` | Toda la suite con emuladores (**gate**) |
| `pnpm test:unit` | Dominio y componentes, sin emuladores |
| `pnpm test:e2e` | Playwright contra build + preview y emuladores (fuera del gate; antes de mergear) |
| `pnpm typecheck` / `pnpm lint` | Gate |

_(`pnpm test` envuelve Vitest en `firebase emulators:exec` y corre los proyectos `unit` y `emulator`; `pnpm test:emulator` corre solo el segundo, con los emuladores ya levantados. Los emuladores necesitan **Java 21** en el PATH.)_

---

## Skills y conectores

| Herramienta | Cuándo |
|---|---|
| `tdd` | **Obligatoria** en `DOM-*`, `DATA-*` y en componentes con comportamiento |
| `/cerrar-tarea` (proyecto) | Al terminar cada tarea del plan |
| `superpowers:writing-plans` | Al escribir el `plan.md`/`tasks.md` de una spec |
| `frontend-design` | Al arrancar una pantalla o componente nuevo |
| `vercel-react-best-practices` | Al escribir o revisar componentes y hooks |
| `modern-web-guidance` | Modal/dialog, formularios, PWA, accesibilidad, CSS moderno |
| `web-design-guidelines` | Al terminar cada pantalla |
| `/security-review` | Antes de mergear cambios en auth, reglas, datos o entrada del usuario |
| `aikido:scan` | Después de generar código nuevo |
| `audit-website` | Contra el deploy (`REL-1`) |
| MCP `firebase` (`.mcp.json`) | Consultar proyecto, reglas, Auth y docs de Firebase. **Nunca** escribir en producción sin pedido explícito |
| MCP `playwright` / `chrome-devtools` / navegador integrado | Verificación visual a 360 px, claro/oscuro, Lighthouse, FOUC |
| MCP `context7` | Docs actualizadas de Firebase JS SDK, React Router, Vite PWA |

---

## Errores fáciles de cometer en este dominio

- **Calcular "hoy" en UTC.** Es la fecha local del dispositivo.
- **Mostrar `56.25000000000001`.** Redondear y formatear con `es-AR` siempre.
- **Esperar `await setDoc()` antes de navegar.** Offline queda colgado para siempre.
- **Usar `runTransaction` para mantener `current`.** Falla sin red.
- **Dos mensajes distintos para "email inexistente" y "contraseña mala".** Es enumeración de cuentas.
- **Borrar el único registro de un ejercicio.** Se rechaza con `LAST_ENTRY`.
- **Cambiar el modo gimnástico y reescribir registros viejos.** El modo solo cambia la vista.
- **Dejar datos del usuario en IndexedDB tras logout.** `terminate` + `clearIndexedDbPersistence`.
- **Popup de Google en la PWA instalada.** En standalone se usa redirect.

---

## Qué no tocar

- `design-system/` y `specs/` se modifican **solo** cuando cambia una decisión, y el cambio se registra en la bitácora. `src/styles/tokens.css` y `bundle.css` son copias sincronizadas desde `design-system/`, no se editan a mano.
- Secretos: `.env.local`, credenciales de servicio. Nunca al repo ni al bundle.

## Si algo no está claro

Preguntá. Improvisar sobre una decisión ya tomada genera trabajo que hay que deshacer.
