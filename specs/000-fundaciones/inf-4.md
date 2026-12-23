# INF-4 — CI/CD en GitHub Actions (plan y tareas)

**Referencia:** [`tech.md`](tech.md) §7 y §10 · DoD de `INF-4` en [`docs/ACTION_PLAN.md`](../../docs/ACTION_PLAN.md).

## Decisiones

1. **`ci.yml` en cada PR y en cada push a `main`**, con dos jobs en paralelo:
   - `gate`: `pnpm lint`, `pnpm typecheck` y `pnpm test` con emuladores (Java 21), más el build y el tamaño del bundle en el resumen del run;
   - `e2e`: `pnpm test:e2e` con Chromium. Si falla, sube el reporte de Playwright como artefacto.
2. **Actions fijadas por SHA de commit**, con el tag en un comentario. Se eligieron releases con al menos dos semanas publicadas, la misma regla que las dependencias.
3. **Permisos mínimos.** `contents: read` en CI. El deploy suma `id-token: write` para Workload Identity Federation. Los PR no ven secretos. `concurrency` cancela los runs viejos del mismo PR. _(enmienda 2026-12-23, DEC-11)_ Un solo secret, `VITE_SUPPORT_WHATSAPP`, y solo en el job `deploy`: no es una credencial, va así para no salir en los logs públicos.
4. **Deploy con Workload Identity Federation, sin clave JSON.** Job `deploy` de `ci.yml` (`needs: [gate, e2e]`), solo en push a `main` y solo si la variable de repo `FIREBASE_PROJECT_ID` existe. _(SEC-1: antes era `deploy.yml` disparado por `workflow_run`; se reemplazó para no depender de ese disparador.)_ Como un PR puede editar `ci.yml`, la barrera real es la **condición de atributos del proveedor de WIF**: `assertion.repository` igual a este repo y `assertion.ref == 'refs/heads/main'` (los claims del token OIDC los firma GitHub; un PR trae `refs/pull/…`), más el environment `production` limitado a `main`. Hasta `INF-3` 👤 el job queda salteado. El proveedor de WIF, la cuenta de servicio y la config pública del cliente (`VITE_FIREBASE_*`) son **variables** de repo, no secretos: no dan acceso por sí solas.
5. **Dependabot** semanal para npm y para GitHub Actions, con `cooldown` de 14 días. Así no propone versiones que `minimumReleaseAge` rechazaría.
6. **Tamaño del bundle** con `scripts/bundle-size.mjs`: tabla de JS y CSS en crudo y en gzip, escrita en `$GITHUB_STEP_SUMMARY`. Solo informa, sin umbral: el presupuesto se fija en `REL-1` con la primera medición.
7. **Caché** del store de pnpm (`setup-node`), de los jars de los emuladores (`~/.cache/firebase/emulators`) y de Chromium (`~/.cache/ms-playwright`).

## Archivos

`.github/workflows/ci.yml`, `.github/dependabot.yml`, `scripts/bundle-size.mjs`. Invariantes en `src/build/workflows.repo.test.ts` (SEC-1).

## Tareas

- [x] T1 · `ci.yml` y `bundle-size.mjs`; probar el script en local.
- [x] T2 · Deploy apagado sin `FIREBASE_PROJECT_ID`; `dependabot.yml`.
- [x] T3 · Push al PR #1: los dos jobs en verde.
- [x] T4 · 👤 Al cerrar `INF-3`: crear el pool y proveedor de WIF **con la condición de atributos de la decisión 4**, la cuenta de servicio con roles de deploy y el environment `production` limitado a `main`, y cargar las variables. El primer deploy de `main` cierra el DoD.
