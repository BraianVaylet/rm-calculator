# Brand

La marca tal como está en el repo: el tile cuadrado con la barra y los dos pares de discos.

- `icon.svg` — 512×512, el ícono de la PWA y la fuente de los `icon-192/512.png`.
- `favicon.svg` — 64×64, la misma geometría con los trazos engrosados para que aguante el tamaño de pestaña.

Los dos archivos conservan las tintas de la etapa anterior: tile `#191b16`, barra `#f7f8f3`, discos `#c96442` y centro `#2f9e6f`. **No los repintamos**: son los archivos que el navegador y el sistema operativo ya tienen cacheados, y el favicon no puede seguir al tema ni al acento del usuario.

En la interfaz la marca no usa estos archivos: usa el componente `Logo`, que es el mismo dibujo en SVG inline con cada parte atada a un token (`ink` el tile, `base` la barra y el centro, `accent` los discos), así se invierte con el tema y cambia con el acento elegido.

No hay wordmark: «BV Cross» se escribe con la tipografía `sans` en 600 al lado del tile.
