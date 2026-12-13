# Tareas 007 — App instalable (FE-8)

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate al final: `pnpm lint && pnpm typecheck && pnpm test`, más `pnpm build`.

## Restricciones globales

- Textos literales de APA-A7 y APA-A8.
- Ningún import de `firebase/*` fuera de `src/data/firebase/`; la UI no importa de `data/firebase`.
- `vite-plugin-pwa` en versión exacta 2.0.0.
- Probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **`beforeinstallprompt` antes de montar React** → el botón aparece igual (T1: la captura es del módulo).
2. **El usuario descarta el diálogo nativo** → el botón se oculta (APA-A7) y no queda un prompt usado (T2).
3. **iPad con iPadOS 13+** (UA de Mac) → ve la ayuda de iOS (T1).
4. **Callback de Auth `/__/auth/handler`** → el SW no lo responde con `index.html` (build).
5. **Versión nueva con un formulario a medio tipear** → no se recarga sola (decisión 3, verificación).

---

### T1 · `pwaInstall`

**Archivos:** `src/lib/pwaInstall.ts` (+ `.test.ts`), `src/data/firebase/repositories.ts` (+ `.test.ts`)
**Produce:** `createInstallPromptStore(target: Window)`, `installPrompt`, `isStandaloneDisplay()`, `isIos(ua?, maxTouchPoints?)`, tipo `BeforeInstallPromptEvent`.

- [x] Tests de la tabla del plan (store y detección); los de `isStandaloneDisplay` se mueven.
- [x] Verlos fallar; implementar; verlos pasar.

### T2 · `InstallButton`

**Archivos:** `src/ui/InstallButton.tsx` (+ `.test.tsx`), `src/app/AppLayout.tsx`, `src/main.tsx`, `src/styles/app.css`

- [x] Tests: APA-A7, A8, A9 (ver tabla del plan).
- [x] Verlos fallar; implementar; verlos pasar.

### T3 · Manifest, service worker e íconos

**Archivos:** `vite.config.ts`, `package.json`, `index.html`, `public/icons/*`, `specs/007-apariencia-instalable/spec.md` (APA-A10), `tech.md` §4–5, `specs/006-offline/tech.md` §4

- [x] `pnpm add -D vite-plugin-pwa@2.0.0`; config de la decisión 3; íconos.
- [x] `pnpm build`: manifest y `sw.js` como en la tabla del plan.
- [x] Navegador con `pnpm preview`: instalable, SW activo, recarga sin red; 320 y 360 px, claro y oscuro.
