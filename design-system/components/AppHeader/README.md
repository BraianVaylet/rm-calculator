# AppHeader

Barra sticky de 56px con la marca a la izquierda y las acciones globales a la derecha, sobre `base` y con un hairline `line` abajo.

Envuelve todas las rutas autenticadas (`AppLayout`), junto con el `main` de la columna de 448px.

## Lo que provee el consumidor
- El logo (link al inicio), el nombre de la app, las acciones propias (instalar PWA) y `onLogout`.
- Las acciones comunes de la familia BV —selector de acento y cambio de tema— vienen con el header.

## Reglas
- Fondo opaco `base`, sin blur ni transparencia: en un sistema blanco/negro el vidrio ensucia el texto que pasa debajo.
- Hasta cuatro `IconButton`; el orden es instalar · acento · tema · salir.
- No lleva título de página: el `h1` vive en el contenido, en estilo `title-xl`.
- El `main` reserva `space-28` abajo para que el CTA flotante no tape la última fila.
