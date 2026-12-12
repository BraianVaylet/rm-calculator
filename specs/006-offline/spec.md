# Spec 006 — Uso sin conexión y sincronización

> **Estado:** lista para planificar.

## Por qué

Muchos boxes tienen mala señal. La app tiene que servir igual: ver ejercicios, calcular cargas y anotar marcas, y sincronizar sola cuando vuelva la conexión.

## User stories

- **US1** — Como atleta sin señal, quiero ver mis ejercicios y calcular cargas.
- **US2** — Como atleta sin señal, quiero cargar, editar o borrar ejercicios y registros, y que se guarden solos cuando vuelva la señal.
- **US3** — Como atleta, quiero saber si tengo cambios que todavía no se guardaron en la nube.

## Criterios de aceptación

- **OFF-A1** — Con la sesión iniciada y los datos cargados alguna vez en el dispositivo, sin señal se pueden ver ejercicios e historial y usar la calculadora.
- **OFF-A2** — Sin señal se pueden crear, editar y borrar ejercicios y registros; la pantalla refleja el cambio al instante (no queda "cargando").
- **OFF-A3** — Los cambios hechos sin señal se sincronizan solos al volver la conexión, sin acción del usuario.
- **OFF-A4** — Mientras haya cambios sin sincronizar, arriba del contenido aparece un aviso discreto "Cambios sin sincronizar" con un punto pulsante del color de acento. Desaparece al sincronizar.
- **OFF-A5** — Si el servidor rechaza un cambio al sincronizar, se muestra un banner "No pudimos guardar un cambio. Revisá los datos y probá de nuevo." con un botón "Entendido" que lo cierra.
- **OFF-A6** — Login, registro, recuperación y eliminar cuenta requieren conexión y lo dicen con un mensaje claro (specs 001, 002).
- **OFF-A7** — Cerrar sesión con cambios pendientes avisa que se perderán (spec 002).
- **OFF-A8** — La app abre sin conexión (el "cascarón" de la app está disponible offline tras la primera visita).
- **OFF-A9** — Los datos persisten entre recargas y entre pestañas abiertas a la vez.

## Edge cases

- El mismo registro editado sin señal en dos dispositivos → al sincronizar queda el último cambio que llega.
- Crear un ejercicio sin señal y navegar a su detalle → el detalle funciona con el id local.
- Borrar el único registro sin señal → igual se aplica la regla (spec 004 REG-A14) con los datos locales.
- Horas sin señal con muchos cambios → todos se encolan y se envían en orden.
- Misma cuenta en dos dispositivos con señal → cada uno ve los cambios del otro como mínimo al recargar (en vivo es deseable, no exigido).
- Primer uso absoluto sin señal (nunca se cargaron datos) → no hay datos para mostrar; login exige conexión.

## Fuera de alcance

- Resolución de conflictos manual o por campo.
- Indicador de "última sincronización" con hora.
- Forzar sincronización manualmente.
