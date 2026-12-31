# Trazabilidad

Cada criterio de aceptación apunta a los tests que lo citan, o a su verificación manual (`000 tech §11`).

273 criterios, 8 con una parte manual, 0 pendientes de implementar.

**Archivo generado** con `pnpm trace`: no se edita a mano. El gate lo hace cumplir con `src/build/traceability.repo.test.ts`. Las verificaciones manuales y los criterios pendientes (con su tarea abierta) se declaran en `src/build/traceability.manual.ts`.

## Spec 000 — Fundaciones: shell, navegación y producto

| Criterio | Tests | Manual |
| --- | --- | --- |
| FUN-A1 | `e2e/critical-path.spec.ts` |  |
| FUN-A2 | `src/app/router.test.tsx`<br>`src/ui/Shells.test.tsx` |  |
| FUN-A3 | `src/app/router.test.tsx`<br>`src/ui/Shells.test.tsx` |  |
| FUN-A4 | `src/app/router.test.tsx`<br>`src/pages/Account.test.tsx` |  |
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
| CTA-A13 | `e2e/box.spec.ts`<br>`src/pages/Account.test.tsx` |  |
| CTA-A14 | `e2e/box.spec.ts`<br>`src/pages/Account.test.tsx` |  |
| CTA-A15 | `e2e/box.spec.ts`<br>`src/build/workflows.repo.test.ts`<br>`src/domain/support.test.ts`<br>`src/pages/Account.test.tsx` |  |

## Spec 003 — Ejercicios: lista, alta, edición, borrado y precarga

| Criterio | Tests | Manual |
| --- | --- | --- |
| EJE-A1 | `src/app/router.test.tsx`<br>`tests/integration/accountRepository.test.ts` |  |
| EJE-A2 | `tests/integration/accountRepository.test.ts` |  |
| EJE-A3 | `src/pages/Home.test.tsx` |  |
| EJE-A4 | `src/domain/exercises.test.ts`<br>`src/pages/Home.test.tsx` |  |
| EJE-A5 | `e2e/home.spec.ts`<br>`src/pages/Home.test.tsx`<br>`src/ui/ExerciseRow.test.tsx` |  |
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
| EJE-A16 | `src/domain/entries.test.ts`<br>`src/domain/exercises.test.ts`<br>`src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/pages/Stats.test.tsx`<br>`src/ui/ExerciseRow.test.tsx`<br>`src/ui/HistoryRow.test.tsx` |  |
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
| REG-A6 | `src/domain/entries.test.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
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
| CAL-A11 | `src/pages/ExerciseDetail.test.tsx` |  |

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
| APA-A1 | `src/app/theme.test.tsx`<br>`src/app/themeInit.test.ts`<br>`src/ui/AppearanceControls.test.tsx` |  |
| APA-A2 | `src/app/theme.test.tsx`<br>`src/app/themeInit.test.ts` |  |
| APA-A3 | — | Que cada pantalla y componente se vea bien en ambos temas. La paridad de tokens tiene test. _(Cada pantalla nueva y REL-1)_ |
| APA-A4 | `src/domain/accent.test.ts`<br>`src/ui/AppearanceControls.test.tsx` |  |
| APA-A5 | `src/ui/AppearanceControls.test.tsx` |  |
| APA-A6 | `src/app/theme.test.tsx`<br>`src/ui/AppearanceControls.test.tsx` |  |
| APA-A7 | `src/pages/Home.test.tsx`<br>`src/ui/InstallButton.test.tsx` |  |
| APA-A8 | `e2e/install.spec.ts`<br>`src/ui/InstallButton.test.tsx`<br>`src/ui/InstallPrompt.test.tsx` |  |
| APA-A9 | `src/ui/InstallButton.test.tsx` |  |
| APA-A10 | `src/build/pwaOptions.test.ts` | Instalada en Android e iPhone: nombre, ícono maskable, vertical y sin barra. El manifest tiene test. _(REL-1)_ |
| APA-A11 | `src/app/App.test.tsx`<br>`src/app/updateRegistration.test.tsx`<br>`src/build/pwaOptions.test.ts`<br>`src/lib/updateProgress.test.ts`<br>`src/ui/UpdateNotice.test.tsx` |  |
| APA-A12 | `e2e/install.spec.ts`<br>`src/lib/pwaInstall.test.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |
| APA-A13 | `src/styles/styles.test.ts` |  |
| APA-A14 | `e2e/box.spec.ts`<br>`src/pages/Account.test.tsx`<br>`src/ui/Shells.test.tsx` |  |

## Spec 008 — Gráfico de progresión de marcas

| Criterio | Tests | Manual |
| --- | --- | --- |
| GRA-A1 | `src/domain/chart.test.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/pages/StatsAthletes.test.tsx`<br>`src/ui/ProgressChart.test.tsx` |  |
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
| STA-A9 | `src/hooks/useStats.test.tsx`<br>`src/pages/Stats.test.tsx` |  |
| STA-A10 | `src/domain/stats.test.ts` |  |

## Spec 012 — Profe visible, ícono, barras del sistema y arranque instantáneo

| Criterio | Tests | Manual |
| --- | --- | --- |
| MEJ-A1 | `src/pages/Home.test.tsx`<br>`src/styles/styles.test.ts` |  |
| MEJ-A2 | `src/pages/ExerciseDetail.test.tsx` |  |
| MEJ-A3 | `src/build/icons.repo.test.ts` |  |
| MEJ-A4 | `src/app/theme.test.tsx`<br>`src/app/themeInit.test.ts`<br>`src/build/pwaOptions.test.ts` | Instalada en Android e iPhone, las barras de estado y navegación siguen el tema elegido. Las metas y color-scheme tienen test. _(REL-3)_ |
| MEJ-A13 | `src/build/icons.repo.test.ts`<br>`src/domain/athletes.test.ts`<br>`src/pages/StatsAthletes.test.tsx`<br>`src/ui/Logo.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| MEJ-A14 | `src/build/brandHtml.test.ts`<br>`src/ui/Splash.test.tsx` |  |
| MEJ-A15 | `src/app/App.test.tsx`<br>`src/styles/styles.test.ts`<br>`src/ui/Shells.test.tsx` |  |
| MEJ-A5 | `src/pages/NewExercise.test.tsx` |  |
| MEJ-A6 | `src/data/firebase/app.test.ts`<br>`src/data/firebase/authService.test.ts` |  |
| MEJ-A7 | `src/app/session.test.tsx`<br>`src/data/localSnapshot.test.ts` |  |
| MEJ-A8 | `e2e/privacy.spec.ts`<br>`src/app/session.test.tsx`<br>`src/data/firebase/repositories.test.ts`<br>`src/data/localSnapshot.test.ts` |  |
| MEJ-A9 | `src/pages/StatsAthletes.test.tsx` |  |
| MEJ-A10 | `src/domain/athletes.test.ts`<br>`src/pages/StatsAthletes.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| MEJ-A11 | `src/data/localSnapshot.test.ts`<br>`tests/integration/athletesRepository.test.ts`<br>`tests/rules/adminRead.test.ts`<br>`tests/rules/catalog.test.ts` |  |
| MEJ-A12 | `src/pages/StatsAthletes.test.tsx` |  |

## Spec 013 — Aviso para instalar la app

| Criterio | Tests | Manual |
| --- | --- | --- |
| INS-A1 | `src/lib/pwaInstall.test.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |
| INS-A2 | `e2e/install.spec.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |
| INS-A3 | `e2e/install.spec.ts`<br>`src/data/localSnapshot.test.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |
| INS-A4 | `src/ui/InstallPrompt.test.tsx` |  |
| INS-A5 | `e2e/install.spec.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |
| INS-A6 | `src/ui/InstallPrompt.test.tsx` |  |
| INS-A7 | `e2e/install.spec.ts`<br>`src/ui/InstallPrompt.test.tsx` |  |
| INS-A8 | `src/ui/InstallPrompt.test.tsx` |  |

## Spec 014 — Buscar y abrir atletas en «Estadísticas»

| Criterio | Tests | Manual |
| --- | --- | --- |
| ATL-A1 | `src/domain/athletes.test.ts`<br>`src/pages/StatsAthletes.test.tsx` |  |
| ATL-A2 | `src/domain/athletes.test.ts`<br>`src/domain/exercises.test.ts`<br>`src/pages/StatsAthletes.test.tsx` |  |
| ATL-A3 | `src/domain/athletes.test.ts`<br>`src/pages/StatsAthletes.test.tsx` |  |
| ATL-A4 | `src/pages/StatsAthletes.test.tsx` |  |
| ATL-A5 | `src/pages/StatsAthletes.test.tsx` |  |
| ATL-A6 | `src/data/localSnapshot.test.ts`<br>`src/pages/StatsAthletes.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| ATL-A7 | `src/data/localSnapshot.test.ts`<br>`src/domain/format.test.ts`<br>`src/pages/StatsAthletes.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| ATL-A8 | `e2e/access.spec.ts`<br>`src/data/localSnapshot.test.ts`<br>`src/domain/athletes.test.ts`<br>`src/pages/StatsAthletes.test.tsx` |  |

## Spec 015 — Uso diario: calculadora, registro, inicio y compartir

| Criterio | Tests | Manual |
| --- | --- | --- |
| USO-A1 | `src/styles/styles.test.ts` |  |
| USO-A2 | `e2e/touch.spec.ts`<br>`src/styles/styles.test.ts` |  |
| USO-A3 | `e2e/touch.spec.ts`<br>`src/styles/styles.test.ts` |  |
| USO-A4 | `e2e/calculator.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| USO-A5 | `e2e/calculator.spec.ts`<br>`src/ui/PercentGrid.test.tsx` |  |
| USO-A6 | `e2e/register.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| USO-A7 | `e2e/offline.spec.ts`<br>`e2e/register.spec.ts`<br>`src/domain/entries.test.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/SavedNotice.test.tsx` |  |
| USO-A8 | `src/domain/entries.test.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| USO-A9 | `e2e/register.spec.ts`<br>`src/domain/entries.test.ts`<br>`src/domain/format.test.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/HistoryRow.test.tsx` |  |
| USO-A10 | `e2e/register.spec.ts`<br>`src/domain/exercises.test.ts`<br>`src/pages/Home.test.tsx` |  |
| USO-A11 | `e2e/new-exercise.spec.ts`<br>`e2e/register.spec.ts`<br>`src/app/session.test.tsx`<br>`src/data/firebase/accountRepository.test.ts`<br>`src/domain/exercises.test.ts`<br>`src/pages/Home.test.tsx`<br>`src/ui/ExerciseRow.test.tsx` |  |
| USO-A12 | `e2e/critical-path.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| USO-A13 | `src/pages/Account.test.tsx`<br>`src/pages/Home.test.tsx`<br>`src/ui/Shells.test.tsx` |  |
| USO-A14 | `e2e/navigation.spec.ts`<br>`src/app/router.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/styles/styles.test.ts`<br>`src/ui/PageHeader.test.tsx` |  |
| USO-A15 | `src/pages/Account.test.tsx` |  |
| USO-A16 | `src/pages/Home.test.tsx`<br>`src/styles/styles.test.ts` |  |
| USO-A17 | `e2e/navigation.spec.ts`<br>`src/app/router.test.tsx`<br>`src/data/localSnapshot.test.ts`<br>`src/hooks/useExercises.test.tsx` |  |
| USO-A18 | `src/pages/Account.test.tsx`<br>`src/styles/styles.test.ts` |  |
| USO-A19 | `e2e/share.spec.ts`<br>`src/build/brandHtml.test.ts`<br>`src/build/icons.repo.test.ts`<br>`src/build/pwaOptions.test.ts` |  |
| USO-A20 | `e2e/share.spec.ts`<br>`src/pages/Account.test.tsx`<br>`src/ui/ShareApp.test.tsx` |  |
| USO-A21 | `e2e/share.spec.ts`<br>`src/ui/ShareApp.test.tsx`<br>`src/ui/appQr.test.ts` |  |
| USO-A22 | `e2e/share.spec.ts`<br>`src/domain/share.test.ts`<br>`src/ui/ShareApp.test.tsx` |  |

## Spec 016 — Código de acceso y alias editable

| Criterio | Tests | Manual |
| --- | --- | --- |
| ACC-A1 | `src/domain/access.test.ts`<br>`src/domain/athletes.test.ts`<br>`src/pages/AccessCode.test.tsx`<br>`tests/rules/access.test.ts` |  |
| ACC-A2 | `e2e/access.spec.ts`<br>`src/app/router.test.tsx`<br>`src/pages/AccessCode.test.tsx` |  |
| ACC-A3 | `e2e/access.spec.ts`<br>`src/pages/AccessCode.test.tsx` |  |
| ACC-A4 | `e2e/access.spec.ts`<br>`src/domain/schemas.test.ts`<br>`src/pages/AccessCode.test.tsx`<br>`tests/integration/accessRepository.test.ts`<br>`tests/rules/users.test.ts` |  |
| ACC-A5 | `e2e/access.spec.ts`<br>`src/domain/access.test.ts`<br>`src/pages/AccessCode.test.tsx`<br>`tests/integration/accessRepository.test.ts`<br>`tests/rules/users.test.ts` |  |
| ACC-A6 | `e2e/access.spec.ts`<br>`src/data/localSnapshot.test.ts`<br>`src/domain/access.test.ts`<br>`src/pages/AccessCode.test.tsx`<br>`tests/integration/accessRepository.test.ts` |  |
| ACC-A7 | `e2e/access.spec.ts`<br>`src/domain/access.test.ts`<br>`tests/rules/access.test.ts`<br>`tests/rules/users.test.ts` |  |
| ACC-A8 | `src/pages/AccessCode.test.tsx`<br>`tests/integration/accessRepository.test.ts`<br>`tests/integration/catalogSource.test.ts`<br>`tests/rules/access.test.ts`<br>`tests/rules/users.test.ts` |  |
| ACC-A9 | `src/pages/AccessAdmin.test.tsx`<br>`src/pages/Account.test.tsx` |  |
| ACC-A10 | `src/domain/format.test.ts`<br>`src/pages/AccessAdmin.test.tsx` |  |
| ACC-A11 | `src/domain/access.test.ts`<br>`src/domain/schemas.test.ts`<br>`src/pages/AccessAdmin.test.tsx`<br>`tests/integration/accessRepository.test.ts`<br>`tests/rules/access.test.ts` |  |
| ACC-A12 | `e2e/access.spec.ts`<br>`src/data/localSnapshot.test.ts`<br>`src/domain/athletes.test.ts`<br>`src/pages/AccessAdmin.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| ACC-A13 | `src/domain/athletes.test.ts`<br>`src/pages/StatsAthletes.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| ACC-A14 | `e2e/access.spec.ts`<br>`e2e/share.spec.ts`<br>`src/domain/share.test.ts`<br>`src/ui/ShareApp.test.tsx` |  |
| ACC-A16 | `e2e/access.spec.ts`<br>`src/domain/share.test.ts`<br>`src/pages/AccessAdmin.test.tsx` |  |
| ACC-A15 | `src/data/trackWrites.test.ts`<br>`src/pages/Account.test.tsx`<br>`tests/integration/accessRepository.test.ts`<br>`tests/rules/users.test.ts` |  |

## Spec 017 — Menos lecturas y marcas por ejercicio

| Criterio | Tests | Manual |
| --- | --- | --- |
| LEC-A1 | `src/data/firebase/firestoreErrors.test.ts`<br>`src/data/localSnapshot.test.ts` |  |
| LEC-A2 | `e2e/stats.spec.ts`<br>`src/pages/StatsExercises.test.tsx` |  |
| LEC-A3 | `src/domain/athletes.test.ts`<br>`src/pages/StatsExercises.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| LEC-A4 | `e2e/stats.spec.ts`<br>`src/domain/athletes.test.ts`<br>`src/pages/StatsExercises.test.tsx` |  |
| LEC-A5 | `src/pages/StatsExercises.test.tsx` |  |
| LEC-A6 | `src/data/localSnapshot.test.ts`<br>`src/pages/StatsExercises.test.tsx`<br>`tests/integration/athletesRepository.test.ts` |  |
| LEC-A7 | `src/data/localSnapshot.test.ts`<br>`tests/integration/athletesRepository.test.ts`<br>`tests/integration/catalogSource.test.ts`<br>`tests/integration/exerciseHistory.test.ts` |  |
| LEC-A8 | `tests/integration/catalogSource.test.ts`<br>`tests/integration/dataContract.test.ts` |  |
| LEC-A9 | `src/data/localSnapshot.test.ts`<br>`tests/integration/exerciseHistory.test.ts` |  |
| LEC-A10 | `tests/integration/dataContract.test.ts`<br>`tests/integration/exerciseHistory.test.ts` |  |
| LEC-A11 | `e2e/privacy.spec.ts`<br>`src/data/firebase/repositories.test.ts`<br>`src/data/localSnapshot.test.ts` |  |

## Spec 018 — Series por RM

| Criterio | Tests | Manual |
| --- | --- | --- |
| SER-A1 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/SeriesSection.test.tsx` |  |
| SER-A2 | `src/pages/ExerciseDetail.test.tsx` |  |
| SER-A3 | `e2e/series.spec.ts`<br>`e2e/touch.spec.ts`<br>`src/ui/SeriesSection.test.tsx` |  |
| SER-A4 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/SeriesSection.test.tsx` |  |
| SER-A5 | `e2e/series.spec.ts`<br>`e2e/touch.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/SeriesSection.test.tsx` |  |
| SER-A6 | `src/ui/SeriesSection.test.tsx` |  |
| SER-A7 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| SER-A8 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/styles/styles.test.ts`<br>`src/ui/HistoryRow.test.tsx` |  |
| SER-A9 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| SER-A10 | `src/pages/EditExercise.test.tsx`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| SER-A11 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/SeriesSection.test.tsx` |  |
| SER-A12 | `e2e/series.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/SeriesSection.test.tsx` |  |
| SER-A13 | `tests/integration/exerciseHistory.test.ts` |  |
| SER-A14 | `src/data/firebase/converters.test.ts`<br>`src/data/localSnapshot.test.ts`<br>`tests/integration/exerciseHistory.test.ts`<br>`tests/rules/entries.test.ts` |  |
| SER-A15 | `tests/rules/entries.test.ts` |  |

## Spec 019 — Compartir la app y las marcas, y tutorial del ejercicio

| Criterio | Tests | Manual |
| --- | --- | --- |
| COM-A1 | `e2e/share.spec.ts`<br>`src/pages/Account.test.tsx` |  |
| COM-A2 | `e2e/share.spec.ts`<br>`src/ui/ShareApp.test.tsx` |  |
| COM-A3 | `e2e/share.spec.ts`<br>`src/domain/share.test.ts`<br>`src/ui/ShareApp.test.tsx` |  |
| COM-A4 | `e2e/share-mark.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| COM-A5 | `e2e/register.spec.ts`<br>`e2e/share-mark.spec.ts`<br>`src/domain/entries.test.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/pages/NewExercise.test.tsx`<br>`src/ui/SavedNotice.test.tsx` |  |
| COM-A6 | `e2e/share-mark.spec.ts`<br>`src/ui/ShareMarkDialog.test.tsx` |  |
| COM-A7 | `e2e/share-mark.spec.ts`<br>`src/lib/markImage.test.ts`<br>`src/ui/ShareMarkDialog.test.tsx` |  |
| COM-A8 | `e2e/share-mark.spec.ts`<br>`src/domain/share.test.ts`<br>`src/ui/ShareMarkDialog.test.tsx` |  |
| COM-A9 | `e2e/share-mark.spec.ts`<br>`src/lib/share.test.ts`<br>`src/ui/ShareMarkDialog.test.tsx` | En Android e iPhone, Instagram y Facebook aparecen en el menú y reciben la imagen, y el texto copiado se puede pegar. Lo que la app le entrega al menú tiene test. _(REL-6)_ |
| COM-A10 | `e2e/share-mark.spec.ts`<br>`src/lib/share.test.ts`<br>`src/ui/ShareMarkDialog.test.tsx` |  |
| COM-A11 | `src/lib/share.test.ts`<br>`src/ui/ShareMarkDialog.test.tsx` |  |
| COM-A12 | `e2e/share-mark.spec.ts`<br>`src/lib/markImage.test.ts`<br>`src/ui/ShareMarkDialog.test.tsx` |  |
| COM-A13 | `e2e/tour.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx` |  |
| COM-A14 | `e2e/tour.spec.ts`<br>`src/ui/Tour.test.tsx` |  |
| COM-A15 | `e2e/tour.spec.ts`<br>`src/ui/Tour.test.tsx` |  |
| COM-A16 | `e2e/tour.spec.ts`<br>`src/pages/ExerciseDetail.test.tsx`<br>`src/ui/Tour.test.tsx` |  |
| COM-A17 | `e2e/tour.spec.ts`<br>`src/ui/tourPlacement.test.ts` |  |
| COM-A18 | `src/domain/exercises.test.ts`<br>`src/pages/Home.test.tsx` |  |
