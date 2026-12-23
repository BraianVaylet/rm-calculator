# Brand

La marca desde el 2026-12-17 (MEJ-A13): los **dedos cruzados** en contorno, negro sobre blanco o blanco sobre negro. Reemplaza a la mancuerna.

- `crossed-fingers.svg` — el dibujo fuente: «crossed fingers» de **EmojiOne Monotone** (JoyPixels), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modificado (espejado, girado -15° y contorno unificado de un solo grosor). La atribución es obligatoria: va en cada SVG generado.
- `logo-light.svg` — versión clara: fondo `#ffffff`, trazo `#000000`.
- `logo-dark.svg` — versión oscura: fondo `#000000`, trazo `#ffffff`.
- `icon.svg` — 512×512, el ícono de la PWA (MEJ-A3): la versión clara a sangre (sin redondeo: lo pone el sistema), con el trazo un poco más grueso para que aguante 48 px.
- `favicon.svg` — 64×64, tile blanco redondeado (se ve en pestañas claras y oscuras) con el trazo engrosado para 16 px.

- `public/share.png` — 1200×630, la vista previa al compartir el link (USO-A19): el logo solo, centrado, negro sobre blanco. Entra en el recorte cuadrado que hacen los chats. El nombre lo pone `og:title`.

Todos salen de `LOGO` en `src/domain/brand.ts` con `node scripts/generate-icons.mjs`, que también escribe `public/icons/` (SVG, `icon-192/512.png` y el maskable). **No se editan a mano.**

- `dont-quit-original.png` — el logo del **box**, Don't Quit, tal como está en dontquitprogram.com (500×500, trazo blanco sobre transparente; bajado el 2026-12-23 a pedido del autor, `DEC-9`). La app usa el recorte `src/assets/dont-quit.png` (333×121) como máscara: el color lo pone `ink`, así un solo archivo sirve para los dos temas. No sale de `generate-icons.mjs`.

En la interfaz la marca de la app no usa estos archivos: usa el componente `Logo`, el mismo dibujo en SVG inline con el trazo en `ink` sobre el `base` de la pantalla, así las dos versiones salen solas del tema.

No hay wordmark: «RM DN'T-QT.» se escribe con la tipografía `sans` en 600.
