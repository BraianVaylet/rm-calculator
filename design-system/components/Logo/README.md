# Logo

La marca en SVG inline (nunca `<img>`): los dedos cruzados en contorno (MEJ-A13), en dos tamaños — 52px (`lg`) y 36px para el header. La pantalla de inicio (`Splash`) lo lleva al 20 % del alto de la pantalla y las pantallas de auth a `clamp(80px, 14dvh, 120px)` (MEJ-A15), las dos por CSS.

## Lo que provee el consumidor
- `size`: `md` (header) o `lg` (auth). Nada más: el color sale de los tokens.
- `decorative`: lo oculta a lectores de pantalla cuando el nombre ya está escrito al lado.

## Partes y tokens
| Parte | Clase | Token |
|---|---|---|
| Mano (trazos) | `.bv-logo__hand` | `ink` como trazo, sin relleno: el fondo es el `base` de la pantalla |

## Reglas
- Dos versiones, por tema: negro sobre blanco en claro, blanco sobre negro en oscuro. No hay que elegir: sale de `ink`/`base`.
- Sin acento: el logo dejó de llevar los discos de acento (2026-12-17). El acento queda para el relleno del primario y la selección.
- La geometría no se toca: vive en `LOGO` (`src/domain/brand.ts`) y la comparten el componente, la pantalla de inicio de `index.html` y los íconos. Los archivos del grupo de assets **Brand** se generan desde ahí.
- No hay wordmark propio: «RM DN'T-QT.» se escribe con la tipografía `sans` en 600.
