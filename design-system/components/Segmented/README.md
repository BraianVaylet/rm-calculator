# Segmented

Selector de 2 a 4 opciones excluyentes, con radios nativos y una pista `raised`; la opción activa sube a `surface` con borde `line-strong`.

En bv-cross elige el redondeo de la carga (Exacto, 1,25, 2,5, 5) y la preferencia se persiste en el dispositivo.

## Lo que provee el consumidor
- `options` (valor + etiqueta), el valor actual y `onChange`.
- `label`: va en un `role="radiogroup"` con `aria-label`, obligatorio aunque haya un título visible.

## Reglas
- Hasta cuatro opciones; con cinco usá un `Select`.
- Cada opción mide `size-control-md` (44px) de alto, el mínimo táctil: se toca con una mano entre series. No la achiques (revisado 2026-12-12, ver bitácora de rm-calculator).
- Etiquetas de una o dos palabras, en `font-sans` (enmienda 2026-12-22, `UI-8`): `font-mono` queda para datos numéricos. El peso no cambia al seleccionar, así el ancho tampoco.
- El activo no lleva acento: en un sistema monocromo el contraste de superficie alcanza y el acento queda libre para la acción primaria.
