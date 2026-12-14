# Tareas 008 — Gráfico de progresión (FE-15)

> Pares test → implementación del [`plan.md`](plan.md). Cada tarea: escribir el test, **verlo fallar**, implementar, verlo pasar. Gate: `pnpm lint && pnpm typecheck && pnpm test`. Al terminar, quitar GRA-A1–A8 de `PENDING_CRITERIA`.

## Restricciones globales

- Sin librerías de gráficos ni de íconos; SVG propio.
- Solo `var(--token)` vía clases `bv-chart*`; acento solo en el punto seleccionado.
- Fechas `dd/mm/aaaa` y números con `formatKg` (es-AR).

## Foco de revisión

1. **Dos registros el mismo día** → los dos en el mismo x; tocar ahí elige el más reciente (T1).
2. **Un registro gimnástico sin reps entre otros con reps** → se omite y, si quedan menos de 2, no hay gráfico (T1, T2).
3. **Arrastrar el dedo en vertical sobre el gráfico** → la página hace scroll; no queda "atrapada" (T2, verificación en navegador).
4. **Editar o borrar un registro con el gráfico visible** → el gráfico se redibuja y la selección no apunta a un punto que ya no existe (T2).
5. **Valores de un solo dígito y de 4 cifras (1000 kg)** → los rótulos no se cortan a 320 px (T2, verificación visual).

---

### T1 · Geometría pura

**Archivos:** `src/domain/chart.ts` (+ `chart.test.ts`)
**Produce:**
- `type ChartPoint = { id: string; date: IsoDate; value: number; comment: string | null; x: number; y: number }`
- `progressPoints(entries: readonly RmEntry[], gimnastico: boolean): Omit<ChartPoint, 'x' | 'y'>[]`
- `dayNumber(date: IsoDate): number`
- `layout(points, box: { width: number; height: number; padding: number }, gimnastico: boolean): ChartPoint[]`
- `nearestIndex(points: readonly ChartPoint[], x: number): number`
- `chartLabel(points: readonly ChartPoint[], gimnastico: boolean): string` → GRA-A8

- [ ] Tests: orden por fecha y `createdAt`; omite nulls; `dayNumber('2024-03-01') − dayNumber('2024-02-28')` = 2; con 3 puntos en días 0, 1 y 300 el segundo queda pegado al primero (x proporcional); misma fecha → mismo x; un solo día → x al centro; valores iguales → y al medio y rango ≥ 5 kg (2 reps en gimnásticos); `nearestIndex` en empate → el más reciente; `chartLabel` → "Progreso: de 80 kg el 01/02/2026 a 100 kg el 01/12/2026".
- [ ] Ver fallar; implementar según `008 tech` §1; ver pasar.

### T2 · `ProgressChart` y montaje en el detalle

**Archivos:** `src/ui/ProgressChart.tsx` (+ test), `src/styles/app.css`, `src/pages/ExerciseDetail.tsx` (+ test)
**Consume:** T1.
**Produce:** `ProgressChart({ entries: readonly RmEntry[]; gimnastico: boolean; width?: number })`.

- [ ] Tests: con 1 registro no renderiza nada; con 2, `role="img"` con el `aria-label` de `chartLabel`; seleccionado por defecto el último y su detalle visible; `pointerdown` cerca del primero → detalle con su valor, fecha y comentario; → y ← mueven la selección y no salen del rango; al recibir `entries` sin el punto seleccionado vuelve al último; ningún atributo `fill`/`stroke` con color literal; `package.json` sin `chart`, `d3`, `recharts`, `victory`, `nivo`; en `ExerciseDetail` aparece arriba de la lista del historial.
- [ ] Ver fallar; implementar; ver pasar. Verificar en el navegador a 320 y 360 px, claro y oscuro, con toque real (scroll vertical intacto).
