# Acento

La app es blanco y negro; el acento es el único color de marca y el usuario lo elige entre seis. Por eso ocupa poco: un relleno por pantalla, el estado seleccionado y los discos del logo.

## Las seis opciones

Los seis valores del catálogo están como tokens (`accent-blue`, `accent-sky`, `accent-olive`, `accent-amber`, `accent-orange`, `accent-magenta`) y **sólo** los pinta el `AccentPicker`. La UI nunca los usa directo: usa `accent` y sus derivados, que se sobrescriben en runtime.

| Opción | Token de catálogo | `accent` claro | `accent-strong` claro | `accent-ink` claro | `accent` oscuro | `accent-strong` oscuro | `accent-ink` oscuro | `on-accent` |
|---|---|---|---|---|---|---|---|---|
| Azul | `accent-blue` `#33658a` | `#33658a` | `#2b5574` | `#33658a` | `#477496` | `#688da9` | `#648aa7` | `#ffffff` |
| Celeste | `accent-sky` `#86bbd8` | `#86bbd8` | `#719db5` | `#537486` | `#92c2dc` | `#a6cde2` | `#92c2dc` | `#0a0a0a` |
| Oliva | `accent-olive` `#758e4f` | `#758e4f` | `#627742` | `#627742` | `#839961` | `#99ab7d` | `#839961` | `#0a0a0a` |
| Ámbar | `accent-amber` `#f6ae2d` | `#f6ae2d` | `#cf9226` | `#91671b` | `#f7b642` | `#f8c364` | `#f7b642` | `#0a0a0a` |
| Naranja | `accent-orange` `#f26419` | `#f26419` | `#cb5415` | `#ba4d13` | `#f37430` | `#f58d55` | `#f37430` | `#0a0a0a` |
| Magenta | `accent-magenta` `#b5278c` | `#b5278c` | `#982176` | `#b5278c` | `#bc3d98` | `#c860ab` | `#c860ab` | `#ffffff` |

La paleta v3 es de saturación media y luminancias repartidas: el azul y el magenta son oscuros, el celeste y el ámbar claros, el oliva y el naranja intermedios. Como relleno funcionan los seis; como texto, sólo a través de `accent-ink`. De ahí la regla del sistema — `accent` rellena, `accent-ink` escribe — y de ahí que `on-accent` salga del cálculo: tinta blanca sobre el azul y el magenta, oscura sobre los otros cuatro.

## Cómo se derivan

Del color base del catálogo salen los cuatro tokens que usa la UI, con aritmética de color, no a ojo:

```
accent        claro: el valor del catálogo
              oscuro: mix(base, #ffffff, 0.10)   — levanta un punto el color sobre fondo negro
accent-strong claro: mix(accent, #000000, 0.16)  — hover
              oscuro: mix(accent, #ffffff, 0.18)
accent-ink    claro: oscurecer accent hacia #000 hasta 4.5:1 sobre raised (el peor fondo)
              oscuro: aclarar accent hacia #fff hasta 4.5:1 sobre raised (el peor fondo)
              (pasos de 1 % del mix; se toma el primero que cruza)
accent-soft   rgba(accent, 0.16) en claro · rgba(accent, 0.20) en oscuro
on-accent     el que más contraste dé entre #0a0a0a y #ffffff sobre accent
```

`accent-ink` depende del tema, así que **se recalcula al cambiar de tema, no sólo al cambiar de acento**.

## Contraste verificado

| Opción | `accent-ink` sobre `base` claro | sobre `raised` claro | `accent-ink` sobre `base` oscuro | sobre `raised` oscuro | `on-accent` sobre `accent` claro | `on-accent` sobre `accent` oscuro |
|---|---|---|---|---|---|---|
| Azul | 6.23 | 5.67 | 5.41 | 4.54 | 6.23 | 4.99 |
| Celeste | 4.99 | 4.54 | 10.34 | 8.69 | 9.53 | 10.34 |
| Oliva | 4.96 | 4.51 | 6.31 | 5.30 | 5.41 | 6.31 |
| Ámbar | 5.05 | 4.59 | 11.05 | 9.28 | 10.38 | 11.05 |
| Naranja | 5.05 | 4.59 | 6.93 | 5.82 | 6.23 | 6.93 |
| Magenta | 5.78 | 5.26 | 5.39 | 4.53 | 5.78 | 4.93 |

El piso es 4,5:1 para texto y 4,5:1 para `on-accent` sobre su relleno. Se mide contra `raised` porque es el fondo más difícil de cada tema: en claro es el más oscuro y en oscuro el más claro. Los márgenes más finos son el oliva en claro (4,51:1 sobre `raised`) y el magenta en oscuro (4,53:1 sobre `raised`; 4,93:1 de la tinta blanca sobre su relleno).

> **Revisión 2026-12-23 (`DEC-10`).** Se suma el magenta `#b5278c`, a pedido del autor. Tira al violeta para no confundirse con `danger` ni con `load-5`, que son rojos. Pasa la verificación de «Agregar un acento».

> **Revisión 2026-12-16 (paleta v3).** Los cinco neón (cian, verde, magenta, rojo, lima) se reemplazan por azul `#33658a`, celeste `#86bbd8`, oliva `#758e4f`, ámbar `#f6ae2d` y naranja `#f26419`, con azul por defecto. Un id v2 guardado en el dispositivo cae en el default. Ver `docs/BITACORA.md`.

> **Revisión 2026-12-12 (rm-calculator, `DOM-8`).** Los `accent-ink` de la versión anterior de esta tabla no salían de la regla de arriba (verde y magenta no se alcanzan mezclando hacia negro) y el rojo en oscuro, medido contra `surface`, quedaba en 4,29:1 sobre `raised`. Ahora la tabla es la salida exacta de `deriveAccent` en `src/domain/accent.ts`, y un test lo verifica.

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

Si tocás la derivación en uno, tocala en el otro. Sin acento guardado, vale el acento por defecto del archivo de tokens: **azul** (`accent-blue`).

## Agregar un acento

No agregues una séptima opción sin esto: calcular `accent-ink` en los dos temas, verificar 4,5:1 sobre `base`, `surface` y `raised`, verificar `on-accent` sobre el relleno, y y revisar que las pastillas sigan entrando a 320 px en filas parejas. Si alguno no llega, el color no entra.
