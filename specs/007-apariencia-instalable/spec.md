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

- **APA-A1** — Primera visita: tema según la preferencia del sistema. Botón en el header con ícono de luna ("Usar tema oscuro") o sol ("Usar tema claro") que alterna y recuerda la elección en el dispositivo. _(enmienda 2026-12-22, spec 015)_ El control pasa a la card «Apariencia» de «Tu cuenta» (USO-A13).
- **APA-A2** — Al cargar no hay parpadeo: la primera pintura ya tiene el tema y el color correctos. La barra del navegador del celular toma el color de fondo del tema.
- **APA-A3** — Toda pantalla y componente se ve correcto en ambos temas.

### Color de acento

- **APA-A4** — Botón de paleta en el header ("Cambiar color de la app") que abre un menú "Color de la app" con 5 opciones _(enmienda v2; paleta v3 del 2026-12-16)_, cada una con muestra de color y nombre: Azul (por defecto), Celeste, Oliva, Ámbar, Naranja. La elegida tiene un check. Elegir cierra el menú. _(enmienda 2026-12-22, spec 015)_ Las cinco muestras van a la vista en la card «Apariencia», sin menú (USO-A13). _(enmienda 2026-12-23, `DEC-10`)_ Son seis: se suma Magenta, al final.
- **APA-A5** — El menú se cierra tocando afuera o con Escape. _(enmienda 2026-12-22, spec 015)_ Retirado: ya no hay menú, las muestras están siempre a la vista (USO-A13).
- **APA-A6** — El color se aplica a botones primarios, links, chips activos, foco y badges, manteniendo texto legible sobre el acento en ambos temas. Se recuerda en el dispositivo.

### Instalación

- **APA-A7** — Si el navegador permite instalar la app, aparece un botón de descarga en el header ("Instalar app") que abre el diálogo nativo de instalación. Tras instalar o descartar, el botón se oculta.
- **APA-A8** — En iPhone/iPad (sin instalación automática), el botón abre "Instalar en tu iPhone" con los pasos: 1. Tocá **Compartir** en la barra de Safari. 2. Elegí **Agregar a pantalla de inicio**. 3. Confirmá con **Agregar**. Nota: "En iPhone la instalación es manual: no hay un botón automático como en Android."
- **APA-A9** — Si la app ya corre instalada, el botón no aparece.
- **APA-A10** — Instalada: nombre "RM DN'T-QT.", con el punto (enmienda 2026-12-23, `DEC-8`; antes "RM-DQ" y "BV Cross"), ícono propio (incluido ícono adaptable/maskable), orientación vertical, pantalla completa sin barra del navegador, color de fondo y tema `#ffffff` (`base` claro de `design-system/`; enmienda FE-8, antes `#F7F8F3`).
- **APA-A11** _(enmienda v2, implementa `FE-17`; enmienda 2026-12-22, `FE-48`: actualizar es obligatorio; enmienda 2026-12-23, `FE-63`: también se busca al volver)_ — La versión nueva se busca al abrir la app y cada vez que se vuelve a ella desde otra app o con la pantalla apagada, sin recargar. Cuando la versión nueva está lista, aparece una barra abajo (no un modal: no tapa la pantalla ni roba el foco) con "Hay una **versión nueva** de la app. Se instala en unos segundos." y un solo botón, "Actualizar". No se puede cerrar: sigue en todas las pantallas, también al recargar, hasta que se actualiza. Mientras tanto la app se puede usar. "Actualizar" muestra "**Instalando** la versión nueva…" con una barra de progreso y su porcentaje, "**Listo.** Reiniciando…" al llegar a 100 % y recarga la app; al volver, "**App actualizada.** Ya tenés la versión nueva." durante 5 s, solo si la versión cambió de verdad. Si la recarga no llega en 8 s: "**No se pudo terminar** la actualización. Tus marcas siguen guardadas." y "Reintentar". La app nunca se actualiza sola mientras está abierta: el momento lo elige el usuario. Si la cierra del todo, al reabrirla ya es la versión nueva. _(Antes de la v2, la versión nueva se aplicaba sola; hasta `FE-48`, "Ahora no" ocultaba la barra hasta la próxima apertura.)_
- **APA-A12** _(v2, implementa `FE-16`)_ — Al entrar con sesión, si la app no está instalada y el navegador permite instalarla (o es iPhone/iPad), se abre un diálogo "Instalá la app" con "Se agrega al celular como una app más y funciona sin señal: abrís el ejercicio y ves el peso aunque en el box no haya conexión." y los botones "Ahora no" e "Instalar" (con prompt nativo) o los pasos de APA-A8 (en iPhone/iPad). ~~"Ahora no", cerrar o instalar lo ocultan; no vuelve a aparecer por 7 días. Nunca aparece en la app instalada ni en navegadores que no permiten instalar.~~ _(Enmienda 2026-12-17, spec 013: «Cancelar» en lugar de «Ahora no», vuelve en el siguiente ingreso, casilla «No volver a preguntar», y en navegadores que no permiten instalar pide abrirla con Chrome; ver INS-A1..A8.)_ Nunca aparece en la app instalada. El botón del header (APA-A7) sigue igual.
- **APA-A13** _(enmienda 2026-12-23, `DEC-9`)_ — Toda la app usa Montserrat, la tipografía de la web del box, también en los números. Las cifras son de ancho fijo: alinean en columna y no se mueven al cambiar.
- **APA-A14** _(enmienda 2026-12-23, `DEC-9`)_ — Al pie de todas las pantallas, con y sin sesión, va el logo de Don't Quit centrado, en el color del texto del tema. En "Tu cuenta" no se repite al pie: está en la card del box (CTA-A14).

## Edge cases

- Almacenamiento local bloqueado (modo privado estricto) → tema claro + azul, sin errores.
- Cambiar el tema con un acento claro (amarillo) → el texto sobre el acento cambia a oscuro si da mejor contraste.
- Preferencia guardada inválida → valores por defecto.

## Fuera de alcance

- Más colores o color libre.
- Tamaño de letra configurable.
- Sincronizar tema/color entre dispositivos (es preferencia del dispositivo).
