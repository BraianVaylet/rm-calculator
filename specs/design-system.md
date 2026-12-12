> **⚠️ Reemplazado (enmienda v2, 2026-12-12).** El documento canónico es [`design-system/README.md`](../design-system/README.md) con sus tokens, componentes y las guías `01-paginas` a `04-implementacion`. Este archivo queda como **registro histórico** de la versión heredada de bv-cross. Siguen vigentes de acá, mientras no los contradiga `design-system/`: §4 (ritmo de espaciado), §8 (mecánica anti-parpadeo), §9 (patrones de interacción) y §10 (localización y formato).

# Design system (agnóstico de stack)

Identidad visual y de interacción. Todo valor está expresado en unidades CSS (px / rem / hex) para poder implementarse con cualquier tecnología de estilos. Los nombres de tokens son el contrato: se mantienen aunque cambie la implementación.

## 1. Principios

1. **Estética cálida.** Fondos crema/verdosos, nunca blanco puro de fondo. Acento naranja por defecto. Sensación de calma y foco.
2. **Mobile-first.** Columna centrada de 28 rem (448 px) máximo.
3. **Tokens semánticos.** Ningún componente usa colores crudos.
4. **Dark mode de primera clase**, aplicado antes del primer paint.
5. **Componentes chicos y compartidos** en una única librería interna; las pantallas componen, no reinventan.
6. **Redondeado y suave.** Esquinas grandes, bordes finos de 1 px, transiciones de color.
7. **Tipografía con personalidad.** Serif display para títulos y números grandes; sans del sistema para el cuerpo; una fuente redondeada solo en el logo.

## 2. Tokens de color

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `base` | `#F7F8F3` | `#191B16` | Fondo de la app |
| `surface` | `#FFFFFF` | `#24271F` | Cards, inputs, header |
| `raised` | `#ECEEE5` | `#2F332A` | Hover, fondo de segmented, skeletons |
| `ink` | `#1E241A` | `#E8EBE1` | Texto principal |
| `ink-muted` | `#5C6356` | `#A0A697` | Labels, texto secundario |
| `ink-dim` | `#8B9281` | `#71776A` | Placeholders, hints, metadatos |
| `line` | `#E2E5DA` | `#353930` | Bordes y divisores |
| `accent` | derivado | derivado | Botón primario, links, foco |
| `accent-strong` | derivado | derivado | Hover/active del primario |
| `accent-soft` | derivado | derivado | Fondos suaves, selección |
| `on-accent` | derivado | derivado | Texto sobre el acento |
| `danger` | `#C9403F` | `#E5615F` | Errores, destructivo |
| `ok` | `#2F9E6F` | `#56C08A` | Éxito |

`theme-color` del navegador: `#F7F8F3` (claro) / `#191B16` (oscuro), siempre igual a `base`.

### Acento seleccionable (derivado)

El usuario elige un acento de esta paleta; se persiste en el dispositivo (clave `bv-accent`) y se aplica en runtime:

| id | Etiqueta | Base |
| --- | --- | --- |
| `orange` (default) | Naranja | `#FF5722` |
| `green` | Verde | `#2F9E6F` |
| `blue` | Azul | `#307BD1` |
| `red` | Rojo | `#D13030` |
| `yellow` | Amarillo | `#E0A92E` |
| `magenta` | Magenta | `#C430D1` |

Derivación a partir del color base (`mix(a, b, t)` = interpolación lineal RGB de `a` hacia `b`):

- `accent` = claro: `base` · oscuro: `mix(base, #FFFFFF, 0.12)`
- `accent-strong` = claro: `mix(accent, #000000, 0.16)` · oscuro: `mix(accent, #FFFFFF, 0.18)`
- `accent-soft` = claro: `mix(accent, #FFFFFF, 0.86)` · oscuro: `mix(accent, #000000, 0.80)`
- `on-accent` = `#FFFFFF` o `#2A1206`, el que tenga **mayor contraste WCAG** contra `accent` (luminancia relativa WCAG 2.x).

La derivación se recalcula al cambiar acento **o** tema, y debe ejecutarse también antes del primer paint (ver §8) con la misma matemática.

## 3. Tipografía

- **Display (títulos y números):** serif clásico — `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif`.
- **Sans (cuerpo, default):** fuente del sistema — `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- **Logo:** fuente redondeada tipo "Chewy", usada **solo** en el wordmark del logo.

| Contexto | Familia | Tamaño | Peso |
| --- | --- | --- | --- |
| Título de página | display | 24 px (26 px en detalle de ejercicio) | 600 |
| Título de pantallas de auth | display | 22 px | 600 |
| Título de card / diálogo | display | 18 px | 600 |
| Número destacado (RM en lista) | display | 24 px | 600 |
| Número del calculador (disco) | display | 48 px | 600, tracking ajustado |
| Nombre de ítem en lista | sans | 17 px | 500 |
| Cuerpo / inputs | sans | 15 px | 400 |
| Secundario | sans | 14 px | 400 |
| Hints / metadatos / badges | sans | 12 px (badges 11 px) | 400–500 |

Patrón: *eyebrow* en 14 px `ink-muted` encima de un título display (ej. "Hola, Ana" / "Tus ejercicios").

## 4. Layout y espaciado

- Contenedor: ancho máx. 448 px, centrado. Padding horizontal 16 px en la app, 24 px en auth.
- Altura mínima: viewport dinámico (`100dvh`). Respetar safe areas (`env(safe-area-inset-*)`, `viewport-fit=cover`).
- Header sticky: alto 56 px, fondo `base` al 85 % con blur, borde inferior `line`.
- Main: padding superior 20 px, inferior 112 px (deja lugar al CTA flotante).
- Ritmo vertical: secciones 20 px; ítems de lista 10 px; campos de formulario 16 px; dentro de un campo (label/control/error) 6 px.

## 5. Radios, bordes, sombras, transiciones

- Radios: 8 px (chicos), 12 px (botones, inputs, ítems de historial), 16 px (cards, diálogos, ítems de lista), círculo completo para badges/pills.
- Bordes: 1 px `line`. Estados vacíos con borde **punteado** (dashed).
- Sombras mínimas: thumb de segmented (sutil), CTA flotante (sombra del acento al 25 %), diálogos (grande).
- Transiciones de color en todo lo interactivo; estado `active` visible para feedback táctil.
- Foco visible: anillo de 2 px del acento al 50 %.

## 6. Iconografía

Íconos propios, estilo único: **viewBox 24, trazo 2, extremos y uniones redondeadas, sin relleno**, color heredado del texto. Compatibles con el estilo Lucide/Feather (se pueden copiar paths de ahí).

Tamaños: 16 px en botones, 20 px en acciones de header y chevrons, 14 px en indicadores de lista, 40 px en estados vacíos.

Set necesario: sol, luna, más, chevron derecha/izquierda, lápiz, tacho, logout, check, barra olímpica (ícono de dominio), alerta, paleta, descarga, imagen, cerrar (X), globo de mensaje (observación), rayo (dolor), usuario, logo de Google (color oficial).

## 7. Componentes base

| Componente | Especificación |
| --- | --- |
| **Botón** | Variantes `primary` (fondo accent, texto on-accent, hover accent-strong), `secondary` (borde line + surface), `ghost` (transparente, hover raised), `danger` (fondo danger). Tamaños `sm` 36 px, `md` 44 px (default), `lg` 48 px. Radio 12 px, peso 500. Prop `full` (ancho completo). Estado `loading` con spinner inline y deshabilitado. Deshabilitado: opacidad 50 %. |
| **Campo de texto / área / select** | Label arriba, control, y debajo error (`danger`) o hint (`ink-dim`). Alto 44 px, radio 12 px, fondo surface, borde line; foco: borde accent + halo accent al 25 %. Con error: borde danger. Soporta sufijo a la derecha ("kg", "%"). Label asociado al control (accesible). |
| **Card** | Radio 16 px, borde line, fondo surface, padding 16 px. |
| **Banner de error** | Rol `alert`. Borde danger al 30 %, fondo danger al 10 %, texto danger, ícono alerta. |
| **Spinner / spinner de pantalla completa** | Círculo animado; la versión de pantalla completa se usa mientras se resuelve la sesión. |
| **Skeleton** | Bloque `raised` con pulso, radio 12 px. Se usa en listas y detalle mientras carga. |
| **Estado vacío** | Caja con borde dashed, ícono 40 px `ink-dim`, título display, texto y acción opcional. |
| **Segmented** | Control de 2–4 opciones: fondo raised con padding 4 px, opción activa en surface con sombra sutil. Tiene label. |
| **Modal** | Overlay negro al 40 % con blur; panel surface radio 16 px, título y botón cerrar. En móvil aparece anclado abajo; en pantallas anchas, centrado. Cierra con Escape y tocando afuera; bloquea el scroll del fondo. |
| **Diálogo de confirmación** | Modal con título, mensaje, botón cancelar (secondary) y confirmar (danger por defecto) con estado loading. Toda eliminación pasa por él. |
| **Logo** | SVG inline en dos tamaños: grande (wordmark completo, pantallas de auth) y mediano (compacto, header). Parte en acento + partes en color de texto para adaptarse al tema. |
| **Volver** | Link con chevron izquierdo, `ink-muted`, hover `ink`. |
| **Shell de auth** | Columna centrada verticalmente: logo grande, título, subtítulo, contenido, footer con link alternativo. |
| **Shell de app** | Header sticky (logo a la izquierda; a la derecha: instalar, acento, tema, cuenta) + main centrado. |
| **Botón Google** | Botón secondary de ancho completo con el logo oficial de Google y "Continuar con Google", seguido de un divisor "o con tu email". |

## 8. Dark mode sin parpadeo

1. El tema se representa con una marca en el elemento raíz del documento (clase o atributo).
2. Un script **síncrono en el `<head>`, antes del bundle**, lee la preferencia guardada (`bv-theme` = `light|dark`) o, si no hay, `prefers-color-scheme`; aplica el tema, actualiza `theme-color` y aplica el acento derivado (§2). Si el almacenamiento no está disponible: claro + naranja.
3. La app lee el tema ya resuelto del documento al iniciar; el toggle persiste la elección y actualiza `theme-color`.

## 9. Patrones de interacción

- **CTA flotante** en listas: botón primario `lg` fijo abajo, con degradado desde `base` para separarlo del contenido y respeto de safe-area.
- **Carga explícita:** skeletons para contenido; spinner inline en el botón para acciones.
- **Nunca pantalla en blanco:** estado vacío con ícono, copy y acción.
- **Errores:** de campo bajo el input; generales en banner arriba del formulario o sección.
- **Confirmación destructiva** siempre con diálogo y texto que dice qué se pierde y que no se puede deshacer.
- **Doble toque:** toda acción que crea o borra ignora un segundo toque mientras la primera está en curso.
- **Feedback de guardado:** en formularios de edición, el botón muestra "✓ Guardado" durante 2 s tras guardar.

## 10. Localización y formato

- Idioma `es`, voseo rioplatense.
- Números con locale `es-AR`, hasta 2 decimales, coma decimal: `78,25`.
- Fechas visibles `dd/mm/aaaa`; almacenadas como `aaaa-mm-dd`.
- "Hoy" es la fecha **local** del dispositivo, nunca UTC.
- Entrada numérica acepta coma o punto decimal.
