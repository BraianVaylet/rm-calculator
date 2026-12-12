# Bitácora — RM Calculator (nombre provisorio)

Registro de avance. **Se actualiza al terminar cada tarea de [`ACTION_PLAN.md`](ACTION_PLAN.md)** (skill de proyecto `/cerrar-tarea`).

Qué anotar en cada entrada:
- Qué se hizo, en una o dos líneas.
- **Decisiones tomadas** que no estaban en la documentación, y por qué.
- **Desvíos** respecto de lo planificado o de las specs, y su justificación.
- **Deuda técnica** que se deja abierta, con el ID de la tarea que la resolvería.

Qué **no** anotar: el detalle de la implementación (para eso está el código), ni el listado de archivos tocados (para eso está el commit).

Formato: entradas nuevas **arriba**.

---

## 2026-12-12 · `INF-1` — Repositorio, dependencias y gate

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`.

Proyecto Vite + React + TypeScript en un solo paquete, con Biome, Vitest y Testing Library. El gate corre en verde con un primer test de la app, que se vio fallar antes de existir el código. `pnpm dev` levanta en :5173 desde el `launch.json`.

**Decisiones:**
- **Ninguna dependencia con menos de dos semanas publicada**, la regla de bv-bahia-archers-league, ahora **impuesta por pnpm** con `minimumReleaseAge: 20160` y `minimumReleaseAgeStrict`. pnpm 11 había agregado sola una excepción para Biome 2.6.11, que salió hoy: se borró la excepción y se bajaron cinco paquetes a la última versión de antes del 2026-11-28 (React Router 8.5.3, Vite 8.4.0, plugin-react 6.3.0, jsdom 31.0.1, user-event 14.6.13; Biome 2.6.9). El lockfile se regeneró de cero porque también había transitivas nuevas (`whatwg-url`).
- **TypeScript 7 (el compilador nativo).** Es la `latest` estable desde julio, el lenguaje es el mismo y el typecheck es mucho más rápido. Ninguna herramienta del proyecto usa la API de TS en JS (Vite y Vitest transpilan con su propio motor), así que no hay riesgo de compatibilidad. Si apareciera uno, la vuelta atrás es la 5.9.
- **La regla de capas la hace cumplir Biome**, no solo la revisión: `noRestrictedImports` prohíbe `firebase`, `firebase/*` y `@firebase/*` fuera de `src/data/firebase/` y de `tests/`. Se probó con un archivo de muestra en `src/ui/`.
- **Biome no formatea markdown.** En la 2.6 alinea las tablas y reescribía `CLAUDE.md` y la documentación; se excluyó `**/*.md`.
- **`.gitattributes` con `eol=lf`**, para cortar los avisos de CRLF y que el repo sea igual en Windows y en CI.
- **`src/domain/brand.ts`** junta nombre y frase de la marca: `DEC-2` se resuelve cambiando un solo archivo (más el `<title>` de `index.html`).

**Desvíos:** el plan decía Node 22 y se usa 24, la versión instalada, que ya es LTS.

**Tests:** 1 (el título de la app). Bundle inicial: 68,6 KB gz, casi todo React.

**Deuda:**
- `pnpm test` todavía no corre contra emuladores: `INF-2` lo envuelve con `firebase emulators:exec` y suma el proyecto `emulator`. Bloqueado por Java 21 (la máquina tiene Java 1.8).
- El `<title>` de `index.html` repite el nombre de la marca. Lo unifica `FE-8` al generar el manifest.

---

## 2026-12-12 · `DEC-3` — Enmienda v2: Firebase y el design system nuevo pasan a la constitución

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`. Solo documentación.

Las decisiones de `DEC-1` quedan escritas donde mandan: la constitución y las specs afectadas.

**Decisiones:**
- **Se enmienda en el lugar, marcando `(enmienda v2)`**, en vez de reescribir criterios en silencio. Los IDs (`CAL-A7`, `APA-A4`) no cambian, así la trazabilidad criterio → test sigue igual.
- **`specs/design-system.md` no se borra:** queda como histórico, con la lista de secciones que siguen vigentes porque `design-system/` no las cubre (ritmo de espaciado, mecánica anti-parpadeo, patrones de interacción, localización).
- **CAL-A7 cambia de tres etiquetas a cinco niveles** («Carga liviana / media / pesada» con cortes 70/90 pasa a Liviana / Moderada / Media / Pesada / Máxima con cortes 60/75/85/94), con chip de número + palabra obligatorio.
- **`accent-ink` se suma a las variables que aplica el script anti-parpadeo** (eran 4, ahora 5).

**Deuda:**
- La clave `bv-accent` guarda ahora ids `cyan|green|magenta|red|lime`. No hay usuarios previos, así que no hace falta migrar valores viejos (`orange`, …); si aparece uno, se cae al default. Lo cubre el test de `UI-1`.

---

## 2026-12-12 · `DEC-1` — Arranque: plan de acción, decisiones de fundaciones y configuración de Claude Code

**Autor:** Claude Opus 5.5 · **Estado:** completado. Sin código de producción todavía.

El repo arranca con `specs/` (funcionales y técnicas, agnósticas de stack) y `design-system/` traídos de bv-cross. Se escribió el plan de acción por fases, el `CLAUDE.md`, la configuración de Claude Code y esta bitácora.

**Decisiones** (consultadas con el autor):
- **Firebase como plataforma única** (Auth + Firestore + Hosting), cliente directo bajo Security Rules, **sin Cloud Functions**. Cubre todo lo que pide la spec 006 §1 (caché persistente multi-pestaña, escrituras encoladas, `hasPendingWrites`) sin construir una capa offline propia, y deja a la constitución Art. V con un solo proveedor. `deleteAllData` se hace desde el cliente en lotes: una Function o la extensión "Delete User Data" serían un segundo servicio.
- **Identidad: Google + email/contraseña**, la spec 001 completa. Se evaluó quedarse solo con Google (menos pantallas y superficie) y el autor eligió mantener email.
- **Estilos: CSS propio** con `tokens.css` + `bundle.css` del design system, sin Tailwind. `bundle.css` ya está escrito solo con tokens y con clases `bv-*`, así que los componentes React solo emiten clases. Una dependencia menos (Art. III).
- **Desde cero.** bv-cross local tiene buena parte de la migración a Firebase hecha (dominio, auth, puertos, páginas con tests), pero el autor prefiere reescribir siguiendo las specs. Se usa solo como consulta; nada se copia.
- **`design-system/` es canónico en lo visual** y manda sobre `specs/design-system.md`. Es la versión más nueva y contradice a la spec en varios puntos (ver Desvíos). La enmienda formal queda en `DEC-3`.
- **Fuentes self-hosted** (Archivo, IBM Plex Mono). El design system dice "desde Google Fonts", pero la CSP de `000 tech §8` pide `font-src 'self'` y la app tiene que abrir offline. Servirlas desde el mismo origen cumple las dos cosas.
- **Proyecto sin monorepo:** no hay servidor propio, así que un solo paquete Vite alcanza.
- **Región propuesta `southamerica-east1`** (São Paulo), la más cercana a Argentina. **Es irreversible**: se confirma al crear el proyecto (`INF-3`).
- **Nombre y marca: abiertos** (`DEC-2`). "BV Cross" queda de placeholder, centralizado en un solo módulo para cambiarlo de una vez.

**Desvíos** entre `design-system/` y las specs (se resuelven a favor de `design-system/`, formalizado en `DEC-3`):
- Paleta blanco/negro (`base` `#ffffff` / casi negro) en lugar de crema/verdosa.
- **5 acentos neón con cian por defecto**, no 6 con naranja. APA-A4 pasa de "6 opciones" a 5. `accent-ink` se deriva iterando hasta 4,5:1 y no con un `mix` fijo.
- Tipografía Archivo + IBM Plex Mono tabular; se retira la serif display.
- Escala de carga `load-1..5` con cortes 60/75/85/94 % (`design-system/03-carga.md`) en lugar de la escala HSL de spec 005 §3.
- Foco monocromo (`focus`) en lugar del anillo de acento al 50 %.

**Configuración de Claude Code:**
- `CLAUDE.md` con reglas, fuentes de verdad, skills por momento y errores típicos del dominio.
- `.claude/settings.json`: permisos de comandos de pnpm, emuladores y git de lectura; `firebase deploy` y `git push` piden confirmación; leer `.env*` y credenciales de servicio está denegado.
- `.mcp.json`: MCP oficial de Firebase (`firebase-tools mcp`), verificado que arranca. Con `cmd /c` porque es Windows nativo.
- `.claude/launch.json`: `app` (:5173), `emulators` (UI :4000), `preview` (:4173).
- Skill de proyecto `/cerrar-tarea`: gate + marcar el plan + entrada en esta bitácora.

**Deuda / pendientes del autor:**
- 👤 **Instalar Java 21**: el emulador de Firestore lo necesita y hoy no está en la máquina. Bloquea `INF-2`.
- 👤 Crear el proyecto Firebase real (`INF-3`).
- 👤 Autorizar el MCP `context7` (`/mcp`) y reconectar el MCP de GitHub, que falló con un error de autorización.
- Confirmar el nombre del producto (`DEC-2`) antes de `FE-8` (manifest).
