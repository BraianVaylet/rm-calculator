# Spec 000 — Fundaciones: shell, navegación y producto

> **Estado:** lista para planificar. Describe **qué** y **por qué**. Base de todas las demás specs.

## Visión del producto

App **mobile-first** para que atletas de CrossFit registren sus máximos (RM en kg, o máximo de repeticiones en ejercicios gimnásticos) y calculen en segundos el peso a cargar para un porcentaje del RM. Se usa desde el celular en el box: abrís el ejercicio, tocás el porcentaje y ves el peso.

**Criterio de éxito global:** una persona nueva entra con Google en un toque, encuentra sus ejercicios precargados y calcula la carga de un porcentaje en menos de 3 toques desde la Home.

## Personas

- **Atleta** — usuario final, celular en mano en el gimnasio, a veces sin señal, con poco tiempo entre series.

## Mapa de pantallas

| Ruta | Pantalla | Acceso | Spec |
| --- | --- | --- | --- |
| `/login` | Iniciar sesión | Solo sin sesión | 001 |
| `/register` | Crear cuenta | Solo sin sesión | 001 |
| `/recover` | Recuperar contraseña | Solo sin sesión | 001 |
| `/` | Home: lista de ejercicios | Con sesión | 003 |
| `/exercises/new` | Nuevo ejercicio | Con sesión | 003 |
| `/exercises/:id` | Detalle + calculadora + historial | Con sesión | 003, 004, 005 |
| `/exercises/:id/edit` | Editar ejercicio e historial | Con sesión | 003, 004 |
| `/cuenta` | Tu cuenta | Con sesión | 002 |
| cualquier otra | 404 | Siempre | 000 |

## User stories

- **US1** — Como atleta, quiero que la app se vea y se use bien con una mano en el celular, para usarla entre series.
- **US2** — Como atleta, quiero que si entro a una pantalla privada sin sesión me lleve al login y, al entrar, me devuelva adonde iba.
- **US3** — Como atleta, quiero un mensaje claro si abro un link que no existe.

## Criterios de aceptación

- **FUN-A1** — Toda pantalla vive en una columna de máx. 448 px centrada, sin scroll horizontal en anchos desde 320 px.
- **FUN-A2** — Las pantallas con sesión comparten un header fijo arriba con: logo (lleva a la Home), botón de instalar (cuando aplica, spec 007), selector de color, alternador claro/oscuro y acceso a "Tu cuenta". _(enmienda 2026-12-22, spec 015)_ El logo, instalar, «Estadísticas» y «Tu cuenta» van solo en el inicio (USO-A13); las demás pantallas muestran «‹», su título y sus acciones (USO-A14). El color y el tema pasan a «Tu cuenta».
- **FUN-A3** — Mientras se determina si hay sesión se muestra un spinner de pantalla completa; nunca un parpadeo de la pantalla equivocada.
- **FUN-A4** — Sin sesión, cualquier ruta privada redirige a `/login` recordando el destino; tras iniciar sesión se vuelve a ese destino (o a `/` si no había). _(enmienda 2026-12-22, spec 015)_ Cerrar sesión a propósito no guarda destino (USO-A15).
- **FUN-A5** — Con sesión, `/login`, `/register` y `/recover` redirigen al destino recordado o a `/`.
- **FUN-A6** — Una ruta inexistente muestra "404 · Esta página no existe · Capaz el link está mal escrito o la página se movió." y un botón "Ir al inicio".
- **FUN-A7** — Toda la UI está en español rioplatense; números y fechas con formato argentino (`78,25`, `10/06/2026`).
- **FUN-A8** — Toda pantalla se ve correcta en claro y oscuro, sin parpadeo al cargar.
- **FUN-A9** — Accesibilidad básica: todo control tiene nombre accesible (los botones de solo ícono tienen etiqueta), los campos tienen label asociado, el foco es visible, los errores generales se anuncian como alerta y los estados de sincronización como estado.
- **FUN-A10** — Ningún error técnico se muestra crudo: los inesperados se muestran como "Ocurrió un error inesperado."

## Edge cases

- Link profundo a `/exercises/:id` sin sesión → login → vuelve al detalle.
- Ventana muy angosta (320 px) → nada se corta ni desborda; textos largos se truncan con elipsis.
- Notch / barra de inicio de iOS → el contenido y el CTA flotante respetan las safe areas.

## Fuera de alcance

- Versión de escritorio con layout propio (se ve la misma columna centrada).
- Otros idiomas.
- Panel de administración, compartir datos, notificaciones.
