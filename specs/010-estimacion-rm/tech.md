# Spec técnica 010 — Estimación de RM

## 1. Dominio

```
LIMITS.estimateReps = { min: 1, max: 20 }      // src/domain/limits.ts
peso: mismos límites que rmKg (> 0, ≤ 1000)

estimateRm(kg, reps) = kg / (1.0278 − 0.0278 * reps)     // Brzycki
  precondición: kg y reps válidos → denominador ≥ 1.0278 − 0.556 = 0.4718 > 0

estimateState(kgText, repsText) →
  { kg: number|null, reps: number|null,
    errors: { kg?: string, reps?: string },
    result: number|null,            // redondeado a 2 decimales; null si falta o es inválido
    canSave: boolean }              // result != null && result ≤ LIMITS.rmKg.max

estimateComment(kg, reps) = `Estimado con ${formatNumber(kg)} kg × ${reps} reps`   // ≤ 300 siempre
```

- `parseDecimal` (coma o punto) para el peso; las repeticiones, entero estricto.
- Redondeo de presentación `Math.round(x * 100) / 100` y `formatNumber` es-AR. El valor que se guarda con "Guardar como RM" es el redondeado: es el que ve el atleta.
- Esquema Zod con los textos de EST-A3, en `src/domain/schemas.ts`.

## 2. Componente

```
RmEstimate({ hasRm: boolean, onSaveAsRm(prefill: { rmKg, date, comment }) })
  open inicial = false (enmienda 2026-12-16)
  al pasar hasRm de false a true → open = false (EST-A4)
  encabezado: <button aria-expanded aria-controls> con chevron
  campos: Field con inputMode decimal / numeric; errores al blur (useFocusFirstInvalid no aplica: no hay submit)
  resultado: bv-num, "—" si null
```

- El detalle pasa `onSaveAsRm` que abre `EntryForm` de REG-A10 con los valores precargados (prop `initial` del formulario).
- No escribe nada: la escritura es la de spec 004.

## 3. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| EST-A1 | Componente | Común → se ve; gimnástico → no |
| EST-A2, A3 | Unit + componente | Coma y punto; errores con texto literal; "—" sin datos |
| EST-A4 | Componente | Con y sin RM arranca cerrada; toggle con `aria-expanded`; `hasRm` false → true la cierra |
| EST-A5 | Componente | "Guardar como RM" abre el formulario con valor, fecha de hoy y comentario; deshabilitado sin resultado o > 1000 |
| EST-A6 | Unit | 100×1 = 100; 100×5 = 112,51; 60×10 = 80,02; 21 reps → error |
| EST-A7 | Componente | Sin red simulada en el fake: calcula igual (no hay I/O) |
