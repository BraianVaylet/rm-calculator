# Plan 018 — Series por RM

> Implementa [`spec.md`](spec.md) con los contratos de [`tech.md`](tech.md). Tareas `DOM-19`, `DATA-24`, `DATA-25`, `FE-49` a `FE-51`, `SEC-7`, `TEST-5` y `REL-5` en `docs/ACTION_PLAN.md`, fase 8.

## Punto de partida

- El detalle ya trae todos los RM del ejercicio, y los guarda en el dispositivo mientras `updatedAt` no cambie (`DATA-23`).
- «Estimación de RM» ya calcula con peso y repeticiones, y «Guardar como RM» ya abre el formulario precargado (`FE-14`).
- Tocar un registro del historial lo elige como base (`baseId` en `ExerciseDetail.tsx`). Eso se retira.
- Las reglas exigen los campos exactos de un registro: hoy rechazan `series`.

## Decisiones

1. **Dos PR.** A: dominio, reglas y datos, sin cambios visibles. B: las tres pantallas, seguridad y E2E. A se puede publicar sola: las reglas nuevas aceptan todo lo que aceptaban las anteriores.

2. **Las series van dentro del RM** (tech §1). Se descartaron un documento por serie (lecturas que crecen con el uso) y guardarlas en el ejercicio (una versión vieja las pisa).

3. **La sección es un componente propio,** `src/ui/SeriesSection.tsx`, con el mismo patrón plegable de `RmEstimate`: botón con `aria-expanded`, chevron y panel con `hidden`. Las clases `bv-estimate__toggle` y `bv-estimate__panel` pasan a un nombre común en el design system en lugar de duplicarse.

4. **Sin RM no se agrega nada:** la sección no se muestra y la «Estimación de RM» ya está en la pantalla. Se descartó un botón «Estimar mi RM» en el aviso de «Todavía no registraste tu RM» (decisión del autor).

5. **El aviso vive en la card de «Series», fuera del panel plegable,** para verse con la sección cerrada y sin empujar los porcentajes (USO-A4). Se calcula al mostrar: no se guarda nada. Un aviso emergente se perdería a los segundos, y el atleta quizás lo mira al terminar el entrenamiento.

6. **La base deja de ser estado.** `base = entries[0]`. Se van `baseId`, el badge «Histórico» y `aria-pressed` en `HistoryRow`. La fila es un botón con `aria-expanded` si tiene series y un `div` si no: un botón que no hace nada confunde.

7. **Mismo dato, dos lugares:** las series del vigente se ven en la sección (con tacho) y en el historial (sin tacho). Una regla especial para el vigente sería más difícil de entender que la repetición.

8. **«El último cargado» es el vigente** (REG-A6: la fecha más reciente y, a igual fecha, el último cargado). Quien pasa a la app un RM viejo con su fecha no pierde la base actual.

## Archivos

| Archivo | Cambio |
|---|---|
| `src/domain/series.ts` | Nuevo |
| `src/domain/{limits,schemas,commands}.ts` | Límites, esquema y `prepareSerie` |
| `firestore.rules`, `firestore.indexes.json` | R5 y exención de índice |
| `src/data/ports.ts`, `trackWrites.ts`, `localSnapshot.ts` | Contrato, pendientes y copia vieja |
| `src/data/firebase/{converters,exercisesRepository}.ts` | Leer y escribir series |
| `src/test/{memoryRepositories.ts,contracts/dataContract.ts}` | El mismo contrato en memoria |
| `src/ui/{SeriesSection,SeriesList}.tsx` | Nuevos |
| `src/ui/{HistoryRow,RmEstimate}.tsx`, `src/pages/ExerciseDetail.tsx`, `src/hooks/useEntryEditor.ts` | Historial, plegable común, texto de borrado |
| `design-system/` (+ `pnpm sync:ds`) | `HistoryRow`, plegable común, `01-paginas.md` |

## Dependencias (Art. III)

Ninguna nueva. El bundle está en 354,3 kB de 360: quedan 5,7 kB. Si no alcanza, se avisa antes de subir el presupuesto.

## Verificación constitucional

- **I y VI:** 320 y 360 px, claro y oscuro. Los seis porcentajes siguen a la vista a 360×640.
- **IV:** límites en `limits.ts` y en las reglas, con test de permitido y denegado. Sin lecturas dentro de las reglas.
- **V:** campo opcional, sin migración. Una versión anterior de la app sigue funcionando (SER-A14).
- **VIII:** cada tarea empieza por su test. Sin test previo, solo los estilos.

## Riesgos

| Riesgo | Qué se hace |
|---|---|
| Un atleta usa RM viejos como base | Se retira a pedido del autor. Los datos quedan: volver atrás es solo pantalla |
| El aviso molesta a quien no quiere actualizar | Una línea, sin modal, solo con 0,5 kg o más y hasta 10 repeticiones |
| El consumo real supera al estimado | Se compara en la consola de Firebase una semana después de publicar (`REL-5`) |
