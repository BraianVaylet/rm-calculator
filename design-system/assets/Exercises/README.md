# Exercises

Las diez imágenes de técnica que muestra el `Modal` del detalle, ya optimizadas en WebP (5–7 KB cada una) por `client/scripts/gen-assets.mjs` a partir de los PNG originales de `client/assets/`.

El match es por nombre normalizado del ejercicio (`back sq`, `front sq`, `clean`, `snatch`, `split jerk`, `dl`, `push press`, `press militar`, `floor press`, `hip thrust`, `thruster`): si un ejercicio no está en la tabla, la página simplemente no ofrece el botón de técnica. `clean` y `front sq` comparten `front-sq-clean.webp`.

Uso: `<img>` dentro de `Modal`, a ancho completo con `radius-md`, `loading="lazy"` y `alt` «Demostración de {nombre}». No tienen fondo transparente ni versión para tema oscuro: van sobre el panel `surface` del modal, que es la superficie más clara disponible en los dos temas.
