# Tareas 013 — Aviso para instalar la app

> Pares test → implementación del [`plan.md`](plan.md). Cada paso: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate: `pnpm lint && pnpm typecheck && pnpm test`. Los criterios INS salen de `PENDING_CRITERIA` cuando su primer test los nombra.

## Restricciones globales

- Sin dependencias nuevas. Solo clases `bv-*` existentes; nada de CSS nuevo.
- Textos literales de la spec, con voseo.
- Mínimo táctil 44 px; probado a 320 y 360 px, claro y oscuro.

## Foco de revisión

1. **Chrome con la app ya instalada, abierto en una pestaña** → no hay prompt: no debe pedir «abrila en Chrome» (T1: `installState` con `installable: true` y sin prompt → `none`).
2. **Casilla marcada y «Instalar»** → se guarda igual (T2).
3. **Foco al pasar a los pasos** → «Listo», no `body` (T2).
4. **Cerrar sesión** → la preferencia sobrevive (T2: `clearSnapshot` no la borra).

---

### Task 0: Specs, trazabilidad y plan de acción

**Archivos:** `specs/013-aviso-instalar/*`, `specs/007-apariencia-instalable/{spec,tech}.md` (enmienda APA-A12), `specs/README.md` (índice y prefijo `INS`), `src/build/traceability.ts` (`'INS'`), `src/build/traceability.manual.ts` (`PENDING_CRITERIA`: INS-A1..A8 → `FE-25`), `src/build/traceability.repo.test.ts` (14 specs), `docs/ACTION_PLAN.md` (bloque I: `FE-25`).

- [ ] `pnpm test:unit src/build` verde.
- [ ] Commit `docs(spec): spec 013 aviso para instalar la app`.

### Task 1: Estado `open-in-chrome` (lib)

**Archivos:** `src/lib/pwaInstall.ts` + test, `src/app/storage.ts`.

- [ ] Tests: `supportsInstallPrompt` con y sin `BeforeInstallPromptEvent`; tabla de `installState` con `installable` (instalada > prompt > iOS > `open-in-chrome` > `none`). Ver fallar.
- [ ] Implementar; quitar `isInstallSnoozed` y sus tests; `PrefKey` cambia `bv-install-dismissed` por `bv-install-never`.

### Task 2: Diálogo (FE-25)

**Archivos:** `src/ui/InstallPrompt.tsx` + test, `src/ui/ChromeInstallSteps.tsx`, `src/data/localSnapshot.test.ts`.

- [ ] Tests de contenido, tres caminos de «Instalar», salidas, casilla con cada salida, foco en «Listo», una vez por ingreso, preferencia guardada, `appinstalled`. Ver fallar.
- [ ] Reescribir `InstallPrompt` con vistas `offer`/`steps` y `close()` único.

### Task 3: E2E y verificación

**Archivos:** `e2e/fixtures.ts`, `e2e/install.spec.ts`.

- [ ] Silenciar con `bv-install-never`; iPhone: «Instalar» → pasos → «Listo», vuelve al recargar; con la casilla, no vuelve.
- [ ] Navegador integrado a 360 y 320 px, claro y oscuro, emulando celular, en los tres caminos.
- [ ] `/cerrar-tarea FE-25`.
