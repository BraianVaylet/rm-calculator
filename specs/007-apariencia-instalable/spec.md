# Spec 007 — Apariencia (tema y color) y app instalable

> **Estado:** lista para planificar.

## Por qué

Se usa en gimnasios con luz muy variable y a toda hora: el tema oscuro es necesario. Elegir el color hace la app propia. Instalarla en la pantalla de inicio la vuelve tan accesible como una app nativa.

## User stories

- **US1** — Como atleta, quiero alternar entre tema claro y oscuro, y que por defecto siga al sistema.
- **US2** — Como atleta, quiero elegir el color de acento de la app.
- **US3** — Como atleta, quiero instalar la app en mi celular.

## Criterios de aceptación

### Tema

- **APA-A1** — Primera visita: tema según la preferencia del sistema. Botón en el header con ícono de luna ("Usar tema oscuro") o sol ("Usar tema claro") que alterna y recuerda la elección en el dispositivo.
- **APA-A2** — Al cargar no hay parpadeo: la primera pintura ya tiene el tema y el color correctos. La barra del navegador del celular toma el color de fondo del tema.
- **APA-A3** — Toda pantalla y componente se ve correcto en ambos temas.

### Color de acento

- **APA-A4** — Botón de paleta en el header ("Cambiar color de la app") que abre un menú "Color de la app" con 5 opciones _(enmienda v2)_, cada una con muestra de color y nombre: Cian (por defecto), Verde, Magenta, Rojo, Lima. La elegida tiene un check. Elegir cierra el menú.
- **APA-A5** — El menú se cierra tocando afuera o con Escape.
- **APA-A6** — El color se aplica a botones primarios, links, chips activos, foco y badges, manteniendo texto legible sobre el acento en ambos temas. Se recuerda en el dispositivo.

### Instalación

- **APA-A7** — Si el navegador permite instalar la app, aparece un botón de descarga en el header ("Instalar app") que abre el diálogo nativo de instalación. Tras instalar o descartar, el botón se oculta.
- **APA-A8** — En iPhone/iPad (sin instalación automática), el botón abre "Instalar en tu iPhone" con los pasos: 1. Tocá **Compartir** en la barra de Safari. 2. Elegí **Agregar a pantalla de inicio**. 3. Confirmá con **Agregar**. Nota: "En iPhone la instalación es manual: no hay un botón automático como en Android."
- **APA-A9** — Si la app ya corre instalada, el botón no aparece.
- **APA-A10** — Instalada: nombre "BV Cross" (o el nombre del nuevo producto), ícono propio (incluido ícono adaptable/maskable), orientación vertical, pantalla completa sin barra del navegador, color de fondo y tema `#ffffff` (`base` claro de `design-system/`; enmienda FE-8, antes `#F7F8F3`).
- **APA-A11** — Una versión nueva se aplica sola, sin preguntar.

## Edge cases

- Almacenamiento local bloqueado (modo privado estricto) → tema claro + naranja, sin errores.
- Cambiar el tema con un acento claro (amarillo) → el texto sobre el acento cambia a oscuro si da mejor contraste.
- Preferencia guardada inválida → valores por defecto.

## Fuera de alcance

- Más colores o color libre.
- Tamaño de letra configurable.
- Sincronizar tema/color entre dispositivos (es preferencia del dispositivo).
