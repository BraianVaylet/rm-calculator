# Skeleton

Placeholder de carga: bloque `raised` con un latido suave, del alto exacto del contenido que va a ocupar.

Se usa mientras los datos son `null`: tres filas de 76px en «Mis ejercicios», y en el detalle un título, una card, un disco y una card.

## Lo que provee el consumidor
- El alto y el ancho por clase o estilo; el radio por defecto es `radius-md` (usá `radius-lg` si reemplaza una card y `radius-pill` si reemplaza el disco).

## Reglas
- **Skeleton para listas y pantallas, `Spinner` para acciones.** Nunca un spinner centrado para la primera carga: el skeleton evita el salto de layout.
- Mismo alto que el contenido real, o la página salta cuando llegan los datos.
- Máximo tres por lista: no hace falta simular diez filas.
- El latido respeta `prefers-reduced-motion`.
