# Acento

La app es blanco y negro; el acento es el único color de marca y el usuario lo elige entre cinco. Por eso ocupa poco: un relleno por pantalla, el estado seleccionado y los discos del logo.

## Las cinco opciones

Los cinco valores del catálogo están como tokens (`accent-cyan`, `accent-green`, `accent-magenta`, `accent-red`, `accent-lime`) y **sólo** los pinta el `AccentPicker`. La UI nunca los usa directo: usa `accent` y sus derivados, que se sobrescriben en runtime.

| Opción | Token de catálogo | `accent` claro | `accent-strong` claro | `accent-ink` claro | `accent` oscuro | `accent-strong` oscuro | `accent-ink` oscuro | `on-accent` |
|---|---|---|---|---|---|---|---|---|
| Cian | `accent-cyan` `#00d8ff` | `#00d8ff` | `#00b5d6` | `#007a90` | `#1adcff` | `#43e2ff` | `#1adcff` | `#0a0a0a` |
| Verde | `accent-green` `#00ff18` | `#00ff18` | `#00d614` | `#00810d` | `#1aff2f` | `#43ff54` | `#1aff2f` | `#0a0a0a` |
| Magenta | `accent-magenta` `#ff00e1` | `#ff00e1` | `#d600bd` | `#ca00b1` | `#ff1ae4` | `#ff43e9` | `#ff1ae4` | `#0a0a0a` |
| Rojo | `accent-red` `#ff0000` | `#ff0000` | `#d60000` | `#de0000` | `#ff1a1a` | `#ff4343` | `#ff1a1a` | `#0a0a0a` |
| Lima | `accent-lime` `#d0ff00` | `#d0ff00` | `#afd600` | `#627800` | `#d5ff1a` | `#ddff43` | `#d5ff1a` | `#0a0a0a` |
Los cinco son neón de saturación alta y luminancia alta: como relleno son excelentes y como texto son ilegibles. De ahí la regla del sistema — `accent` rellena, `accent-ink` escribe — y de ahí que `on-accent` sea tinta oscura en los cinco casos, incluido el rojo.

## Cómo se derivan

Del color base del catálogo salen los cuatro tokens que usa la UI, con aritmética de color, no a ojo:

```
accent        claro: el valor del catálogo
              oscuro: mix(base, #ffffff, 0.10)   — levanta un punto el neón sobre fondo negro
accent-strong claro: mix(accent, #000000, 0.16)  — hover
              oscuro: mix(accent, #ffffff, 0.18)
accent-ink    claro: oscurecer accent hacia #000 hasta 4.5:1 sobre raised (el peor fondo)
              oscuro: aclarar accent hacia #fff hasta 4.5:1 sobre surface
accent-soft   rgba(accent, 0.16) en claro · rgba(accent, 0.20) en oscuro
on-accent     el que más contraste dé entre #0a0a0a y #ffffff sobre accent
```

`accent-ink` depende del tema, así que **se recalcula al cambiar de tema, no sólo al cambiar de acento**.

## Contraste verificado

| Opción | `accent-ink` sobre `base` claro | sobre `raised` claro | `accent-ink` sobre `base` oscuro | sobre `surface` oscuro | `on-accent` sobre `accent` |
|---|---|---|---|---|---|
| Cian | 5.02 | 4.56 | 12.00 | 11.15 | 11.56 |
| Verde | 5.07 | 4.61 | 14.51 | 13.48 | 14.44 |
| Magenta | 5.06 | 4.61 | 6.15 | 5.71 | 5.98 |
| Rojo | 5.11 | 4.65 | 5.10 | 4.74 | 4.95 |
| Lima | 4.99 | 4.54 | 17.11 | 15.90 | 16.96 |

El piso es 4,5:1 para texto y 4,5:1 para `on-accent` sobre su relleno. El peor caso de todo el cuadro es el rojo en oscuro (4,74:1 sobre `surface`): pasa, pero es el margen más fino de la paleta.

## Dónde se usa y dónde no

| Uso | Token |
|---|---|
| Botón primario, chip de % activo, borde de fila seleccionada, discos del logo | `accent` + `on-accent` |
| Hover de esos rellenos | `accent-strong` |
| Link, el `404`, ícono de marca, cifra enfatizada | `accent-ink` |
| Fondo de fila seleccionada, badge «Vigente», `::selection` | `accent-soft` |
| Anillo de foco | **`focus`**, no acento |
| Nivel de carga | **`load-1`…`load-5`**, no acento |
| Error, éxito | **`danger`, `ok`**, no acento |

No lo uses para: texto de párrafo, bordes de card, fondos de sección, iconografía general, ni para «destacar» algo que ya está destacado por su posición.

## Persistencia y anti-parpadeo

El id elegido se guarda en `localStorage('bv-accent')` y la derivación se aplica sobre el `<html>` como propiedades inline. Corre en dos lugares y los dos tienen que coincidir:

1. El script del `<head>`, antes del primer pintado (si no, se ve un destello del acento por defecto).
2. El proveedor de tema de la app, que la reaplica cuando cambia el acento **o** el tema.

Si tocás la derivación en uno, tocala en el otro. Sin acento guardado, vale el acento por defecto del archivo de tokens: **cian** (`accent-cyan`).

## Agregar un acento

No agregues una sexta opción sin esto: calcular `accent-ink` en los dos temas, verificar 4,5:1 sobre `base`, `surface` y `raised`, verificar `on-accent` sobre el relleno, y revisar que el logo siga legible con ese color en los discos. Si alguno no llega, el color no entra.
