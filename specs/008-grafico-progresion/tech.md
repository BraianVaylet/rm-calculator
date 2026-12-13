# Spec técnica 008 — Gráfico de progresión

## 1. Dominio (`src/domain/chart.ts`, puro)

```
ChartPoint = { id, date: IsoDate, value: number, comment: string|null, x: number, y: number }

progressPoints(entries: RmEntry[], gimnastico) → ChartPoint[] sin x/y
  valor = gimnastico ? reps : rmKg; se omiten los null
  orden: date asc, createdAt asc

dayNumber(date) = Date.UTC(y, m - 1, d) / 86_400_000      // fecha de calendario: sin huso horario

layout(points, { width, height, padding }) → ChartPoint[] con x, y
  x: lineal de [primer día, último día] a [padding, width − padding]
     (primer día == último día → todos en el centro)
  y: lineal e invertida de [min − m, max + m] a [height − padding, padding]
     m = max((max − min) × 0.1, minSpan / 2)
     minSpan = 5 (kg) o 2 (reps): un rango plano no colapsa

nearestIndex(points, xTocado) → índice del punto de x más cercano (empate: el más reciente)
```

## 2. Componente (`src/ui/ProgressChart.tsx`)

- `<svg viewBox="0 0 W H">` con `width: 100%` y alto fijo (~160 px): escala con la columna sin scroll (GRA-A5). `W` se toma del ancho medido del contenedor para que los textos no se deformen.
- `role="img"` + `aria-label` de GRA-A8 en el contenedor; el SVG interno `aria-hidden`. Un elemento `tabIndex=0` recibe ← / → (GRA-A3).
- Toque: `pointerdown` / `pointermove` sobre todo el área de trazado → `nearestIndex`. No hay círculos chicos que acertar: el área táctil es el gráfico entero.
- Detalle del punto debajo del SVG, en texto (`aria-live="polite"`): valor `bv-num`, fecha `dd/mm/aaaa`, comentario en cursiva.
- Colores: línea `ink-muted`, puntos `ink`, punto seleccionado `accent` con anillo `surface`; rótulos `ink-muted` en `bv-num`. Ningún hex (GRA-A4).
- Sin estado guardado; por defecto seleccionado el último punto.

## 3. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| GRA-A1, A2 | Componente | 2 registros → se ve; 1 o 0 → no; gimnástico usa reps |
| GRA-A3 | Componente | `pointerdown` cerca de un punto lo selecciona y muestra valor, fecha y comentario; ← / → mueven |
| GRA-A4 | Unit (repo) | El componente y sus estilos no tienen colores literales |
| GRA-A5 | Componente + manual | `width: 100%` del SVG; a 320 px sin scroll horizontal (verificación en navegador) |
| GRA-A6 | Unit (repo) | `package.json` sin librerías de gráficos |
| GRA-A7 | Unit | `layout`: x proporcional a días (1 día vs. 300 días); misma fecha → mismo x; valores iguales → rango ≥ `minSpan` |
| GRA-A8 | Componente | `aria-label` con primer y último valor y fecha |
