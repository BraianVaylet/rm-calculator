# AppHeader

Barra sticky de 56px sobre `base`, con un hairline `line` abajo. Tiene dos variantes (enmienda 2026-12-22, spec 015): la del inicio y la de página.

Cada pantalla con sesión monta la suya, junto con el `main` de la columna de 448px.

## Inicio (`AppHeader`)
- A la izquierda, el logo con el nombre de la app, que es link al inicio.
- A la derecha, en este orden: instalar (sólo cuando aplica) · «Estadísticas» (`chart`) · «Tu cuenta» (`user`).
- El color, el tema y salir viven en «Tu cuenta».

## Página (`PageHeader`)
- «‹» (`chevron-left` en un área de 44px) que lleva a la pantalla de arriba, nunca al historial. Su nombre accesible dice a dónde va: «Volver a Ejercicios».
- El título de la pantalla en `title-md`: es su único `h1`. Si no entra, se corta con puntos suspensivos. Mientras carga va un `Skeleton`.
- Las acciones de la pantalla a la derecha, hasta tres `IconButton`. No se encogen ni quedan tapadas.

## Reglas
- Fondo opaco `base`, sin blur ni transparencia: en un sistema blanco/negro el vidrio ensucia el texto que pasa debajo.
- El primer y el último ícono terminan en el borde de la columna: se descuentan los 12px de aire de su botón.
- El `main` reserva `space-28` abajo sólo en las pantallas con barra fija (el detalle); en el resto, `space-6` más el borde del teléfono.
