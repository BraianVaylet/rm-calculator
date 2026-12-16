# Trazabilidad

Cada criterio de aceptación apunta a los tests que lo citan, o a su verificación manual (`000 tech §11`).

155 criterios, 6 con una parte manual, 0 pendientes de implementar.

**Archivo generado** con `pnpm trace`: no se edita a mano. El gate lo hace cumplir con `src/build/traceability.repo.test.ts`. Las verificaciones manuales y los criterios pendientes (con su tarea abierta) se declaran en `src/build/traceability.manual.ts`.

## Spec 000 — Fundaciones: shell, navegación y producto

| Criterio | Tests | Manual |
| --- | --- | --- |
| FUN-A1 | `e2e/critical-path.spec.ts` |  |
| FUN-A2 | `src/app/router.test.tsx`<br>`src/ui/Shells.test.tsx` |  |
| FUN-A3 | `src/app/router.test.tsx`<br>`src/ui/Shells.test.tsx` |  |
| FUN-A4 | `src/app/router.test.tsx` |  |
| FUN-A5 | `src/app/router.test.tsx` |  |
| FUN-A6 | `src/app/router.test.tsx` |  |
| FUN-A7 | `src/domain/format.test.ts` |  |
| FUN-A8 | `src/app/themeInit.test.ts` | Que cada pantalla se vea bien en claro y oscuro. El anti-parpadeo tiene test. _(Cada pantalla nueva (web-design-guidelines) y REL-1)_ |
| FUN-A9 | — | Foco visible y recorrido con teclado. Los nombres accesibles y los roles de alerta y estado los prueban los tests de componentes. _(REL-1 (audit-website + Lighthouse de accesibilidad))_ |
| FUN-A10 | `src/domain/errors.test.ts` |  |

## Spec 001 — Identidad: registro, inicio de sesión y recuperación

| Criterio | Tests | Manual |
| --- | --- | --- |
| IDN-A1 | `src/pages/Login.test.tsx`<br>`src/ui/GoogleButton.test.tsx` |  |
| IDN-A2 | `src/pages/Login.test.tsx` |  |
| IDN-A3 | `src/pages/Register.test.tsx` |  |
| IDN-A4 | `src/pages/Recover.test.tsx` |  |
| IDN-A5 | `src/pages/Register.test.tsx` |  |
| IDN-A6 | `src/pages/Register.test.tsx` |  |
| IDN-A7 | `src/data/firebase/authService.test.ts`<br>`tests/integration/authService.test.ts` |  |
| IDN-A8 | `src/pages/Register.test.tsx` |  |
| IDN-A9 | `src/app/session.test.tsx` |  |
| IDN-A10 | `src/app/session.test.tsx`<br>`src/domain/alias.test.ts` |  |
| IDN-A11 | `src/pages/Login.test.tsx` |  |
| IDN-A12 | `src/data/firebase/authErrors.test.ts`<br>`src/pages/Login.test.tsx` |  |
| IDN-A13 | `src/pages/Login.test.tsx` |  |
| IDN-A14 | `src/app/session.test.tsx` |  |
| IDN-A15 | `src/pages/Recover.test.tsx` |  |
| IDN-A16 | — | El link del email abre la página de Firebase, se define la contraseña y se entra con ella. La página la sirve Firebase y el envío tiene test. _(REL-1, con el proyecto real)_ |
| IDN-A17 | `src/pages/Recover.test.tsx` |  |
| IDN-A18 | `src/pages/Login.test.tsx` |  |
| IDN-A19 | `src/app/router.test.tsx` |  |

## Spec 002 — Tu cuenta: cerrar sesión y eliminar cuenta

| Criterio | Tests | Manual |
| --- | --- | --- |
| CTA-A1 | `src/pages/Account.test.tsx` |  |
| CTA-A2 | `src/pages/Account.test.tsx` |  |
| CTA-A3 | `src/pages/Account.test.tsx` |  |
| CTA-A4 | `src/pages/Account.test.tsx` |  |
| CTA-A5 | `src/pages/Account.test.tsx` |  |
| CTA-A6 | `src/pages/Account.test.tsx` |  |
| CTA-A7 | `src/pages/Account.test.tsx` |  |
| CTA-A8 | `src/pages/Account.test.tsx` |  |
| CTA-A9 | `src/pages/Account.test.tsx` |  |
| CTA-A10 | `src/pages/Account.test.tsx` |  |
| CTA-A11 | `src/app/version.test.ts`<br>`src/pages/Account.test.tsx` |  |
| CTA-A12 | `src/pages/Account.test.tsx` |  |

## Spec 003 — Ejercicios: lista, alta, edición, borrado y precarga

| Criterio | Tests | Manual |
| --- | --- | --- |
| EJE-A1 | `src/app/router.test.tsx`<br>`tests/integration/accountRepository.test.ts` |  |
| EJE-A2 | `tests/integration/accountRepository.test.ts` |  |
| EJE-A3 | `src/pages/Home.test.tsx` |  |
| EJE-A4 | `src/domain/exercises.test.ts`<br>`src/pages/Home.test.tsx` |  |
| EJE-A5 | `src/pages/Home.test.tsx` |  |
| EJE-A6 | `src/pages/Home.test.tsx` |  |
| EJE-A7 | `src/pages/Home.test.tsx` |  |
| EJE-A8 | `src/pages/Home.test.tsx` |  |
| EJE-A9 | `src/pages/NewExercise.test.tsx` |  |
| EJE-A10 | `src/domain/commands.test.ts`<br>`src/pages/NewExercise.test.tsx` |  |
| EJE-A11 | `src/pages/NewExercise.test.tsx` |  |
| EJE-A12 | `src/pages/EditExercise.test.tsx` |  |
| EJE-A13 | `src/pages/EditExercise.test.tsx` |  |
| EJE-A14 | `src/pages/EditExercise.test.tsx` |  |
| EJE-A15 | `src/pages/EditExercise.test.tsx` |  |
| EJE-A16 | `src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/ExerciseRow.test.tsx`<br>`src/ui/HistoryRow.test.tsx` |  |
| EJE-A17 | `src/pages/EditExercise.test.tsx` |  |
| EJE-A18 | `src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| EJE-A19 | `src/pages/ExerciseDetail.test.tsx` |  |
| EJE-A20 | `src/hooks/useExercise.test.tsx`<br>`src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| EJE-A23 | `e2e/home.spec.ts`<br>`src/pages/Home.test.tsx` |  |
| EJE-A24 | `e2e/home.spec.ts`<br>`src/pages/Home.test.tsx` |  |
| EJE-A25 | `e2e/home.spec.ts`<br>`src/pages/Home.test.tsx` |  |
| EJE-A22 | `tests/rules/exercises.test.ts` |  |

## Spec 004 — Registros: historial de marcas y marca vigente

| Criterio | Tests | Manual |
| --- | --- | --- |
| REG-A1 | `src/domain/entries.test.ts`<br>`src/ui/EntryFields.test.tsx` |  |
| REG-A2 | `src/ui/EntryFields.test.tsx` |  |
| REG-A3 | `src/ui/EntryFields.test.tsx` |  |
| REG-A4 | `src/domain/entries.test.ts` |  |
| REG-A5 | `src/domain/entries.test.ts` |  |
| REG-A6 | `src/domain/entries.test.ts` |  |
| REG-A7 | `src/domain/entries.test.ts` |  |
| REG-A8 | `src/pages/Home.test.tsx`<br>`tests/integration/exercisesOffline.test.ts` |  |
| REG-A9 | `src/pages/ExerciseDetail.test.tsx`<br>`src/ui/HistoryRow.test.tsx` |  |
| REG-A10 | `src/pages/ExerciseDetail.test.tsx` |  |
| REG-A11 | `src/pages/EditExercise.test.tsx` |  |
| REG-A12 | `src/domain/entries.test.ts`<br>`src/pages/EditExercise.test.tsx` |  |
| REG-A13 | `src/pages/EditExercise.test.tsx` |  |
| REG-A14 | `src/domain/entries.test.ts`<br>`src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| REG-A15 | `src/pages/EditExercise.test.tsx` |  |
| REG-A16 | `tests/rules/entries.test.ts` |  |

## Spec 005 — Calculadora de cargas por porcentaje

| Criterio | Tests | Manual |
| --- | --- | --- |
| CAL-A1 | `src/pages/ExerciseDetail.test.tsx` |  |
| CAL-A2 | `src/pages/ExerciseDetail.test.tsx` |  |
| CAL-A3 | `src/domain/calculator.test.ts`<br>`src/ui/Calculator.test.tsx`<br>`src/ui/PercentGrid.test.tsx` |  |
| CAL-A4 | `src/domain/calculator.test.ts`<br>`src/ui/Calculator.test.tsx` |  |
| CAL-A5 | `src/domain/calculator.test.ts`<br>`src/hooks/useRounding.test.tsx`<br>`src/ui/Calculator.test.tsx` |  |
| CAL-A6 | `src/pages/ExerciseDetail.test.tsx`<br>`src/ui/Calculator.test.tsx` |  |
| CAL-A7 | `src/styles/styles.test.ts`<br>`src/ui/Calculator.test.tsx` |  |
| CAL-A8 | `src/pages/ExerciseDetail.test.tsx`<br>`src/ui/Calculator.test.tsx` |  |
| CAL-A9 | `src/domain/calculator.test.ts`<br>`src/ui/Calculator.test.tsx`<br>`src/ui/Load.test.tsx` |  |
| CAL-A10 | `src/ui/Calculator.test.tsx` |  |

## Spec 006 — Uso sin conexión y sincronización

| Criterio | Tests | Manual |
| --- | --- | --- |
| OFF-A1 | `e2e/offline.spec.ts` |  |
| OFF-A2 | `e2e/offline.spec.ts`<br>`tests/integration/pendingWrites.test.ts` |  |
| OFF-A3 | `e2e/offline.spec.ts`<br>`tests/integration/pendingWrites.test.ts` |  |
| OFF-A4 | `e2e/offline.spec.ts`<br>`src/hooks/usePendingWrites.test.tsx`<br>`src/ui/Shells.test.tsx`<br>`src/ui/SyncStatus.test.tsx` |  |
| OFF-A5 | `src/data/pendingTracker.test.ts`<br>`src/hooks/usePendingWrites.test.tsx`<br>`src/ui/Shells.test.tsx`<br>`src/ui/SyncErrorBanner.test.tsx` |  |
| OFF-A6 | `src/pages/Account.test.tsx`<br>`src/pages/Login.test.tsx`<br>`src/pages/Recover.test.tsx`<br>`src/pages/Register.test.tsx` |  |
| OFF-A7 | `src/pages/Account.test.tsx` |  |
| OFF-A8 | `e2e/offline.spec.ts`<br>`src/build/pwaOptions.test.ts` |  |
| OFF-A9 | `e2e/offline.spec.ts` | Datos coherentes con dos pestañas abiertas a la vez. La persistencia entre recargas tiene E2E. _(REL-1)_ |

## Spec 007 — Apariencia (tema y color) y app instalable

| Criterio | Tests | Manual |
| --- | --- | --- |
| APA-A1 | `src/app/theme.test.tsx`<br>`src/app/themeInit.test.ts`<br>`src/ui/HeaderControls.test.tsx` |  |
| APA-A2 | `src/app/theme.test.tsx`<br>`src/app/themeInit.test.ts` |  |
| APA-A3 | — | Que cada pantalla y componente se vea bien en ambos temas. La paridad de tokens tiene test. _(Cada pantalla nueva y REL-1)_ |
| APA-A4 | `src/domain/accent.test.ts`<br>`src/ui/HeaderControls.test.tsx` |  |
| APA-A5 | `src/ui/HeaderControls.test.tsx` |  |
| APA-A6 | `src/app/theme.test.tsx`<br>`src/ui/HeaderControls.test.tsx` |  |
| APA-A7 | `src/ui/InstallButton.test.tsx`<br>`src/ui/Shells.test.tsx` |  |
| APA-A8 | `e2e/install.spec.ts`<br>`src/ui/InstallButton.test.tsx`<br>`src/ui/InstallPrompt.test.tsx` |  |
| APA-A9 | `src/ui/InstallButton.test.tsx` |  |
| APA-A10 | `src/build/pwaOptions.test.ts` | Instalada en Android e iPhone: nombre, ícono maskable, vertical y sin barra. El manifest tiene test. _(REL-1)_ |
| APA-A11 | `src/app/App.test.tsx`<br>`src/app/updateRegistration.test.tsx`<br>`src/build/pwaOptions.test.ts`<br>`src/lib/updateProgress.test.ts`<br>`src/ui/UpdateNotice.test.tsx` |  |
| APA-A12 | `e2e/install.spec.ts`<br>`src/lib/pwaInstall.test.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |

## Spec 008 — Gráfico de progresión de marcas

| Criterio | Tests | Manual |
| --- | --- | --- |
| GRA-A1 | `src/domain/chart.test.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/ProgressChart.test.tsx` |  |
| GRA-A2 | `src/pages/ExerciseDetail.test.tsx`<br>`src/ui/ProgressChart.test.tsx` |  |
| GRA-A3 | `src/domain/chart.test.ts`<br>`src/ui/ProgressChart.test.tsx` |  |
| GRA-A4 | `src/ui/ProgressChart.test.tsx` |  |
| GRA-A5 | `src/ui/ProgressChart.test.tsx` |  |
| GRA-A6 | `src/ui/ProgressChart.test.tsx` |  |
| GRA-A7 | `src/domain/chart.test.ts`<br>`src/ui/ProgressChart.test.tsx` |  |
| GRA-A8 | `src/domain/chart.test.ts`<br>`src/ui/ProgressChart.test.tsx` |  |

## Spec 009 — Catálogo del profe

| Criterio | Tests | Manual |
| --- | --- | --- |
| CAT-A1 | `src/pages/NewExercise.test.tsx` |  |
| CAT-A2 | `src/app/session.test.tsx` |  |
| CAT-A3 | `src/pages/NewExercise.test.tsx` |  |
| CAT-A4 | `src/pages/EditExercise.test.tsx` |  |
| CAT-A5 | `src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| CAT-A6 | `src/pages/ExerciseDetail.test.tsx` |  |
| CAT-A7 | `src/pages/Home.test.tsx` |  |
| CAT-A8 | `e2e/critical-path.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/ExerciseRow.test.tsx` |  |
| CAT-A9 | `src/pages/ExerciseDetail.test.tsx`<br>`tests/integration/exercisesOffline.test.ts` |  |
| CAT-A10 | `src/pages/ExerciseDetail.test.tsx` |  |
| CAT-A11 | `src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| CAT-A12 | `e2e/orphan.spec.ts`<br>`tests/integration/catalogRepository.test.ts` |  |
| CAT-A13 | `src/pages/Home.test.tsx` |  |
| CAT-A14 | `e2e/orphan.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/pages/Home.test.tsx`<br>`src/ui/ExerciseRow.test.tsx` |  |
| CAT-A15 | `e2e/orphan.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| CAT-A16 | `src/pages/ExerciseDetail.test.tsx` |  |
| CAT-A17 | `tests/integration/catalogRepository.test.ts`<br>`tests/rules/admins.test.ts`<br>`tests/rules/catalog.test.ts` |  |
| CAT-A18 | `tests/rules/catalog.test.ts` |  |

## Spec 010 — Estimación de RM

| Criterio | Tests | Manual |
| --- | --- | --- |
| EST-A1 | `e2e/estimate.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| EST-A2 | `src/domain/estimate.test.ts`<br>`src/ui/RmEstimate.test.tsx` |  |
| EST-A3 | `e2e/estimate.spec.ts`<br>`src/domain/estimate.test.ts`<br>`src/ui/RmEstimate.test.tsx` |  |
| EST-A4 | `e2e/estimate.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/styles/styles.test.ts`<br>`src/ui/RmEstimate.test.tsx` |  |
| EST-A5 | `e2e/estimate.spec.ts`<br>`src/domain/estimate.test.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/RmEstimate.test.tsx` |  |
| EST-A6 | `e2e/estimate.spec.ts`<br>`src/domain/estimate.test.ts` |  |
| EST-A7 | `src/pages/ExerciseDetail.test.tsx` |  |

## Spec 011 — Estadísticas

| Criterio | Tests | Manual |
| --- | --- | --- |
| STA-A1 | `src/app/router.test.tsx`<br>`src/pages/Stats.test.tsx` |  |
| STA-A2 | `src/domain/stats.test.ts`<br>`src/pages/Stats.test.tsx` |  |
| STA-A3 | `src/domain/stats.test.ts`<br>`src/pages/Stats.test.tsx` |  |
| STA-A4 | `src/domain/stats.test.ts`<br>`src/pages/Stats.test.tsx` |  |
| STA-A5 | `src/domain/stats.test.ts`<br>`src/pages/Stats.test.tsx` |  |
| STA-A6 | `src/domain/stats.test.ts`<br>`src/pages/Stats.test.tsx` |  |
| STA-A7 | `src/domain/stats.test.ts`<br>`src/pages/Stats.test.tsx` |  |
| STA-A8 | `src/pages/Stats.test.tsx` |  |
| STA-A9 | `src/hooks/useStats.test.tsx`<br>`src/pages/Stats.test.tsx` |  |
| STA-A10 | `src/domain/stats.test.ts` |  |
