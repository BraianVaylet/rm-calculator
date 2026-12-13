# INF-4 — CI/CD en GitHub Actions (plan y tareas)

**Referencia:** [`tech.md`](tech.md) §7 y §10 · DoD de `INF-4` en [`docs/ACTION_PLAN.md`](../../docs/ACTION_PLAN.md).

## Decisiones

1. **`ci.yml` en cada PR y en cada push a `main`**, con dos jobs en paralelo:
   - `gate`: `pnpm lint`, `pnpm typecheck` y `pnpm test` con emuladores (Java 21), más el build y el tamaño del bundle en el resumen del run;
   - `e2e`: `pnpm test:e2e` con Chromium. Si falla, sube el reporte de Playwright como artefacto.
2. **Actions fijadas por SHA de commit**, con el tag en un comentario. Se eligieron releases con al menos dos semanas publicadas, la misma regla que las dependencias.
3. **Permisos mínimos.** `contents: read` en CI. El deploy suma `id-token: write` para Workload Identity Federation. Los PR no ven secretos. `concurrency` cancela los runs viejos del mismo PR.
4. **Deploy con Workload Identity Federation, sin clave JSON.** `deploy.yml` corre en `main` y solo si la variable de repo `FIREBASE_PROJECT_ID` existe. Hasta `INF-3` 👤 el job queda salteado. El proveedor de WIF, la cuenta de servicio y la config pública del cliente (`VITE_FIREBASE_*`) son **variables** de repo, no secretos: no dan acceso por sí solas.
5. **Dependabot** semanal para npm y para GitHub Actions, con `cooldown` de 14 días. Así no propone versiones que `minimumReleaseAge` rechazaría.
6. **Tamaño del bundle** con `scripts/bundle-size.mjs`: tabla de JS y CSS en crudo y en gzip, escrita en `$GITHUB_STEP_SUMMARY`. Solo informa, sin umbral: el presupuesto se fija en `REL-1` con la primera medición.
7. **Caché** del store de pnpm (`setup-node`), de los jars de los emuladores (`~/.cache/firebase/emulators`) y de Chromium (`~/.cache/ms-playwright`).

## Archivos

`.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `.github/dependabot.yml`, `scripts/bundle-size.mjs`.

## Tareas

- [ ] T1 · `ci.yml` y `bundle-size.mjs`; probar el script en local.
- [ ] T2 · `deploy.yml` apagado sin `FIREBASE_PROJECT_ID`; `dependabot.yml`.
- [ ] T3 · Push al PR #1: los dos jobs en verde.
- [ ] T4 · 👤 Al cerrar `INF-3`: crear el pool y proveedor de WIF y la cuenta de servicio con roles de deploy, y cargar las variables. El primer deploy de `main` cierra el DoD.
