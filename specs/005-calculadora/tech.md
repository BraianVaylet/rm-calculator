# Spec técnica 005 — Calculadora de cargas

Lógica 100 % de cliente, pura y sin I/O salvo la preferencia de redondeo.

## 1. Funciones de dominio

```
percentWeight(rmKg, pct) = rmKg * pct / 100

roundTo(value, step | null):
  si !step → value
  r = round(value / step) * step
  return round(r * 100) / 100           // limpia residuos binarios (56.25000000000001 → 56.25)

PRESET_PCTS = [65, 75, 80, 85, 90, 95]; DEFAULT_PCT = 80
ROUND_OPTIONS = exact | approx; DEFAULT_ROUND = approx     // v2 (DOM-9); approx = paso 0.5
```

## 2. Estado de la calculadora

```
pct: number = 80                 // chip activo
custom: string = ''              // campo libre
customNum = custom == '' ? null : Number(custom.replace(',', '.'))
customValid = customNum == null || (finito && customNum > 0 && customNum <= 200)
activePct = (customNum != null && customValid) ? customNum : pct
step = round == 'exact' ? null : 0.5
rmKg = base.rmKg ?? 0
exact  = percentWeight(rmKg, activePct)
result = roundTo(exact, step)
showExact = |result - exact| > 0.004          // en Exacto, result == exact
chip p activo ⇔ custom == '' && pct == p
peso del chip p = roundTo(percentWeight(rmKg, p), step)
```

- Tocar un chip: `pct = p; custom = ''`.
- Preferencia de redondeo persistida en almacenamiento local del dispositivo con clave `bv-round` (valores `'exact' | 'approx'`). Los valores de la v1 (`'1.25'`, `'2.5'`, `'5'`) se leen como `'approx'`; si no hay o es inválida → `'approx'`.

## 3. Escala de esfuerzo

> **Reemplazada por la enmienda v2 (2026-12-12).** La escala vigente es `loadLevel(pct)` de [`design-system/03-carga.md`](../../design-system/03-carga.md): cinco niveles con colores de token (`load-N`, `load-N-ink`, `load-N-soft`), sin HSL calculado en runtime. Lo de abajo queda como registro histórico.

```
EFFORT_LOW = 50, EFFORT_HIGH = 100
ratio(pct) = clamp((pct - 50) / 50, 0, 1)
color(pct, alpha = 1) = hsl( hue = round(115 - 115·r),
                             sat = round(62 + 16·r) %,
                             light = round(46 - 4·r) %, alpha )
label(pct) = pct < 70 ? 'Liviana' : pct < 90 ? 'Media' : 'Pesada'   // UI: "Carga {label en minúscula}"
```

- Etiqueta: texto en `color(pct)`, fondo `color(pct, 0.14)`, pill.
- Es el **único** lugar donde se permite un color calculado fuera de los tokens (Art. II): es una escala de datos, no de UI. Debe ser legible en ambos temas.

## 4. Disco (geometría de referencia)

SVG de 240 × 240, mostrado a 200 px (`--size-dial`, enmienda v2): la geometría queda en unidades del `viewBox` y escala.

- Fondo interior: círculo r = 110, relleno `surface`.
- Guía: círculo r = 100, trazo `line` de 1 px.
- Pista: círculo r = 115, trazo `line` de 10 px.
- Progreso: círculo r = 115, trazo `color(activePct)` de 10 px, extremos redondeados, comienza arriba (rotado −90°). `dasharray = 2π·115`, `dashoffset = dasharray · (1 − clamp(activePct/100, 0, 1))`. Transición ~500 ms ease-out.
- Centro: "{pct}% de {RM} kg" (13 px, `ink-muted`), resultado (display 48 px) o "—" si el % libre es inválido, "kg", y opcional "exacto: … kg" (12 px, `ink-dim`).
- La sección tiene nombre accesible "Carga calculada".

## 5. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| CAL-A9 | Unit | `percentWeight(100, 85)` → 85; `roundTo(19.2, 0.5)` → 19; `roundTo(21.5, 0.5)` → 21.5; `roundTo(15.75, 0.5)` → 16; `roundTo(19.25, 0.5)` → 19.5; `roundTo(56.25000000000001, null)` → igual; `parseRoundOption('2.5')` → `approx` |
| CAL-A3, A4 | Componente | 80 % activo por defecto; chip cambia resultado; % libre válido desactiva chips; inválido muestra error y "—"; chip vacía el libre |
| CAL-A5 | Componente | Cambiar redondeo persiste y se recupera al remontar |
| CAL-A6 | Componente | "exacto" visible solo cuando difiere > 0,004 |
| CAL-A7 | Unit | `label(69.9)` Liviana, `label(70)` Media, `label(90)` Pesada; `ratio` acotado |
| CAL-A1 | Componente | Gimnástico no renderiza la calculadora |
| CAL-A8 | Componente | ~~Elegir registro histórico cambia base y badge "Histórico"~~ Tocar el historial no cambia la base; un vigente nuevo sí _(enmienda 2026-12-22, spec 018)_ |
