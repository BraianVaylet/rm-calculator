RM DN'T-QT. calcula cargas de CrossFit a partir de tus RMs. Se usa de pie, con una mano, entre series, en un gimnasio con luz de más o de menos. Todo el diseño sale de ahí: una columna, cifras grandes, blanco y negro, y color sólo donde significa algo.

## Principios

1. **Blanco y negro primero.** `base` e `ink` son los dos extremos y hacen el 90% de la pantalla. Lo que separa una superficie de otra es un hairline `line`, no un gris de relleno: en tema claro `surface` y `base` son el mismo blanco a propósito.
2. **El acento se gasta poco.** Un solo relleno `accent` por pantalla —el botón primario o, en el inicio, el «+»— más el estado seleccionado y los discos del logo. Nada más. Si hay dos acentos a la vista, sobra uno.
3. **El color que informa no es el acento.** La escala `load-1` → `load-5` (verde → rojo) es vocabulario de datos: dice cuán pesada es una carga. Nunca decora.
4. **Legibilidad antes que estilo.** Tipografía `sans` de alta altura-x, numerales tabulares en todo dato, 4.5:1 mínimo en texto y 3:1 en bordes de control, verificado en los dos temas.
5. **Una columna de 448px.** `size-container` es el ancho de toda la app, centrado. No hay layout de escritorio: hay la misma columna con más aire alrededor.
6. **Dos temas de primera clase.** Claro y oscuro se aplican con `data-theme` en `<html>` antes del primer pintado. Cada token tiene valor en los dos.

## Contenido

Escribí en español rioplatense, con voseo y en segunda persona: «Registrá tu primer RM», «¿No tenés cuenta?». Directo y breve — el usuario está entre series.

- Títulos sin punto final; frases de ayuda con punto.
- Sentence case en todo: títulos, botones, labels. Mayúsculas sólo en el estilo `micro` de los badges.
- Nombrá la acción, no el sistema: «Guardar ejercicio», no «Enviar formulario».
- Números con coma decimal (`132,5`) y fechas `dd/mm/aaaa`; el ISO queda en la API.
- Las unidades van en `ink-muted` al lado de la cifra en `ink`: `165` **kg**, `12` **reps**.
- Sin emoji en la interfaz (enmienda 2026-12-23, `DEC-10`: los títulos del detalle los tuvieron unas horas y pasaron a íconos). Los estados se dicen con palabras y con el set de íconos.

## Color

Superficies y tintas:

- Pintá el fondo de la app con `base` y toda card, input, fila o panel con `surface`. Usá `raised` sólo para hover de `ghost`, pista del segmented, badge neutro y `Skeleton`.
- Texto principal y cifras grandes en `ink`; secundario, labels y unidades en `ink-muted`; placeholders y metadatos en `ink-dim`. Los tres llegan a 4.5:1 sobre `base`, `surface` y `raised` en los dos temas.
- Hairline decorativo (divisores, borde de card y de fila): `line`. Separadores con más peso y grilla del dial: `line-strong`. **Borde de cualquier control interactivo: `line-control`**, que es el único que llega a 3:1 — un input con borde `line` es un input que no se ve.
- El anillo de foco es `focus`, monocromo, 2px sólido con 2px de offset. No es de acento a propósito: el celeste y el ámbar no llegan a 3:1 sobre blanco.

Acento:

- `accent` es **relleno o trazo grueso**, nunca texto: botón primario (con `on-accent`), chip de % activo, borde de la fila seleccionada, discos del logo.
- Para texto, link, ícono o cifra de marca usá `accent-ink`, que está derivado hasta 4.5:1 sobre `base` y `surface`.
- `accent-soft` es el tinte de fondo del estado seleccionado, del badge «Vigente» y de `::selection`.
- `accent-strong` es el hover del relleno. `on-accent` sale del cálculo: tinta blanca sobre el azul y el magenta, oscura sobre los demás.
- El usuario elige entre seis acentos; ver **Acento**.

Carga:

- Para cualquier indicador de carga usá la escala de cinco niveles con sus tres formas: `load-N` para rellenar, `load-N-ink` para texto, `load-N-soft` para el tinte del chip.
- **Siempre con su número de nivel o su palabra al lado.** Ver **Escala de carga**.

Feedback:

- Error, acción destructiva y marca de dolor: `danger` sobre `danger-soft`, o relleno `danger` con `on-danger`.
- Confirmación: `ok` sobre `ok-soft`. Son el rojo y el verde de los extremos de la escala, derivados para texto: no hay un segundo rojo ni un segundo verde en el sistema.

## Tipografía

Una sola familia, la de la web del box (enmienda 2026-12-23, `DEC-9`; antes Archivo e IBM Plex Mono):

- `sans` — **Montserrat**, en 400/500/600. Es toda la interfaz: títulos, cuerpo, labels, botones y números. Es más ancha que la anterior: los textos largos se prueban a 320 px.
- **Todo dato numérico** (kg, porcentajes, repeticiones, fechas, pasos de redondeo) lleva `font-variant-numeric: tabular-nums`: las cifras alinean en columna y no se mueven mientras se tipea. `font:` abreviado lo reinicia, así que va después.

La escala está en los grupos `Display` (resultado del dial y RM base), `Títulos`, `Texto` y `Números`. Usá los estilos tal como están: `title-xl` para el `h1` de cada página, `body-lg` para el nombre de un ítem de lista, `body` para cuerpo e inputs, `caption` para metadatos, `micro` para badges en mayúsculas.

No hay serif ni segunda familia: la etapa anterior usaba una serif editorial para los títulos y se retiró, porque a 48px en un celular, con las manos ocupadas, la grotesca gana.

## Espaciado y layout

- Columna: `size-container` (448px) centrada, padding horizontal `space-4` en la app y `space-6` en auth.
- Ritmo vertical: secciones a `space-5`, filas de lista a `space-2.5`, campos de formulario a `space-4`, label a control a `space-1.5`.
- Padding de card `space-4`; de modal `space-5`; el `main` reserva `space-28` abajo para el CTA flotante.
- Alturas de control fijas: `size-control-sm` (36px) para icon buttons, `size-control-md` (44px) para inputs y botones, `size-control-lg` (48px) para submits. El mínimo táctil es 44px y no se negocia.
- Header `size-header` (56px), sticky, opaco.
- Pie (enmienda 2026-12-23, `DEC-9`): `.bv-footer` cierra todas las pantallas con el logo del box, `.bv-box-logo`, centrado y en `ink`, de 120px de ancho. Con poco contenido queda abajo de todo; nunca debajo de la barra fija. No va en «Tu cuenta», que lo muestra a 168px en su card.

## Bordes, radios y sombras

- Todo borde mide `size-hairline` (1px). El único punteado del sistema es el de `EmptyState`.
- Radios: `radius-xs` checkbox, `radius-sm` botón sm e icon button, `radius-md` input y botón, `radius-lg` card y fila, `radius-pill` badge y swatch.
- `shadow-none` es el valor por defecto de todo: el sistema separa con bordes. `shadow-pop` existe sólo para el panel del modal y el CTA flotante.

## Estados

- **Carga de pantalla o lista:** `Skeleton` del alto real del contenido, nunca un spinner centrado.
- **Carga de una acción:** `Spinner` dentro del botón que la disparó, con el botón en `aria-disabled` y la etiqueta en gerundio.
- **Vacío:** `EmptyState` con ícono, una línea y una acción. Nunca una pantalla en blanco.
- **Error de la API:** `Alert` arriba del formulario o de la sección. **Error de un campo:** debajo del campo, en `danger`.
- **Destructivo:** `Modal` de confirmación que dice qué se pierde y que no se puede deshacer.
- **Táctil:** cambio de `border-color` o de fondo en hover y active. Sin desplazamientos ni escalas.

## Iconografía

Set propio en línea, sin librería externa: `viewBox 24`, `fill: none`, `stroke: currentColor`, `stroke-width: 2`, puntas y uniones redondeadas (estilo Lucide/Feather). Los archivos están en el grupo de assets **Icons**.

- Heredan el color del contexto con `currentColor`: nunca les pongas un fill fijo.
- Tamaños: 14px junto a texto chico, 16–18px en botones, 20px en icon buttons, 36px en `EmptyState`.
- Un ícono nunca va solo si transporta información: lleva `aria-label` o texto al lado.
- `barbell` es el ícono de dominio y `zap` significa dolor. Si hace falta uno nuevo, copiá el path de Lucide: comparte exactamente este estilo.
- **Única excepción: la «G» de Google** en «Continuar con Google» (`src/ui/GoogleButton.tsx`). Va con sus cuatro colores oficiales en hex, sin `currentColor` y a 20px, porque las pautas de marca de Google no permiten recolorearla. Es decorativa (`aria-hidden`): el nombre lo da el texto del botón. Ningún otro ícono ni color de la app puede usar hex (bitácora 2026-12-12, FE-1).

## Movimiento

Transiciones de 150ms sobre `background-color`, `border-color` y `color`; 500ms para el arco del `LoadDial`, que es el único movimiento con significado. Nada entra deslizándose, nada rebota. Todo se apaga o se acorta con `prefers-reduced-motion: reduce`.

## Temas

El tema vive en `data-theme="light" | "dark"` sobre `<html>`; claro es el tema primario del archivo de tokens. Se resuelve antes del primer pintado con el script del `<head>` (`localStorage('bv-theme')`, si no `prefers-color-scheme`) y se sincroniza con `<meta name="theme-color">` usando `base` de cada tema. Nada en la UI asume un tema: si escribís un `#fff` o un `#000` literal, es un bug.

## Accesibilidad verificada

Medido con WCAG 2 sobre los valores de este archivo, en los dos temas:

| Par | Claro | Oscuro | Piso |
|---|---|---|---|
| `ink` sobre `base` / `surface` / `raised` | 19,8 / 19,8 / 18,0 | 19,0 / 17,6 / 15,9 | 4,5 |
| `ink-muted` sobre las tres | ≥ 6,6 | ≥ 6,5 | 4,5 |
| `ink-dim` sobre las tres | ≥ 4,9 | ≥ 4,5 | 4,5 |
| `line-control` sobre las tres | ≥ 3,1 | ≥ 3,1 | 3,0 |
| `focus` sobre `base` | 19,8 | 19,0 | 3,0 |
| `accent-ink` sobre `base`, `surface` y `raised` (los 5 acentos) | ≥ 4,5 | ≥ 4,5 | 4,5 |
| `on-accent` sobre `accent` (los 5 acentos) | ≥ 4,9 | ≥ 4,9 | 4,5 |
| `load-N-ink` sobre `surface` y sobre `load-N-soft` | ≥ 4,5 | ≥ 4,5 | 4,5 |
| `on-load` sobre `load-1`…`load-4` | ≥ 6,5 | ≥ 6,5 | 4,5 |
| `on-load-5` sobre `load-5` | 5,2 | 5,2 | 4,5 |
| `danger` / `ok` sobre `base`, `surface`, `raised` y su tinte | ≥ 4,5 | ≥ 4,5 | 4,5 |

Dos límites conocidos, a la vista:

- `line` (hairline decorativo) queda en 1,3:1. Es correcto: no transporta significado. Todo borde que sí lo hace usa `line-control`.
- La escala verde→rojo tiene 1,06:1 de separación entre los niveles 1 y 2, y 1,09:1 entre 2 y 3: **no se distingue por luminancia ni es segura para daltonismo**. Es un pedido explícito del producto, así que se conserva exacta y se compensa con texto: todo indicador de carga muestra su nivel o su palabra. Si algún día se quiere una variante segura, va como un tercer tema al lado de los dos actuales, no retiñendo estos valores.
