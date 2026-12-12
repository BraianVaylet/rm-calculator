# Logo

La marca en SVG inline (nunca `<img>`): el tile cuadrado con la barra y los dos pares de discos, en dos tamaños — 52px para auth y 36px para el header.

## Lo que provee el consumidor
- `size`: `md` (header) o `lg` (auth). Nada más: el color sale de los tokens.

## Partes y tokens
| Parte | Clase | Token |
|---|---|---|
| Tile | `.bv-logo__tile` | `ink` (negro en claro, blanco en oscuro) |
| Barra | `.bv-logo__bar` | `base` (invierte con el tile) |
| Discos | `.bv-logo__plate` | `accent` |
| Centro | `.bv-logo__core` | `base` |

## Reglas
- El tile se invierte con el tema: es la marca más literal del sistema blanco/negro.
- Los discos son el único elemento permanente de acento en la UI, y por eso el logo cambia cuando el usuario cambia el acento.
- La geometría no se toca. El archivo original de la marca está en el grupo de assets **Brand** (`icon.svg`, `favicon.svg`) y conserva el naranja heredado de la etapa anterior: para favicon y íconos de PWA se usa ese archivo, no el SVG tokenizado.
- No hay wordmark propio: «BV Cross» se escribe con la tipografía `sans` en 600, al lado del tile.
