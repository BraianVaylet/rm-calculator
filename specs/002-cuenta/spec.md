# Spec 002 — Tu cuenta: cerrar sesión y eliminar cuenta

> **Estado:** lista para planificar.

## Por qué

La persona tiene que poder ver con qué cuenta está, salir de forma segura (sin dejar datos en un celular compartido) y borrar definitivamente su cuenta y sus datos cuando quiera.

## User stories

- **US1** — Como usuario, quiero ver mi alias y email, para saber con qué cuenta estoy.
- **US2** — Como usuario, quiero cerrar sesión sin dejar mis datos en el dispositivo.
- **US3** — Como usuario, quiero eliminar mi cuenta y todos mis datos de forma definitiva.

## Criterios de aceptación

- **CTA-A1** — Pantalla "Tu cuenta" (`/cuenta`, acceso desde el ícono de usuario del header) con link "Ejercicios" para volver, card con alias (display) y email, botón "Cerrar sesión" y una zona de peligro "Borrar mi cuenta" _(enmienda 2026-12-22, spec 015: es el enlace «Eliminar cuenta» al final, sin card ni título; USO-A18)_. _(enmienda 2026-12-22, spec 015)_ Se vuelve desde el encabezado (USO-A14). Suma la card «Apariencia» (USO-A13) y, para el admin, «Compartir la app» (USO-A20). La zona de peligro pasa a ser un enlace al final (USO-A18). _(enmienda 2026-12-22, spec 016)_ Suma «Editar alias» (ACC-A15) y, para el admin, «Código de acceso» (ACC-A9).
- **CTA-A2** — "Cerrar sesión" sin cambios pendientes cierra directo y vuelve al login.
- **CTA-A3** — Con cambios sin sincronizar (spec 006), "Cerrar sesión" abre una confirmación: "¿Cerrar sesión?" / "Tenés cambios sin sincronizar. Si cerrás sesión sin conexión se van a perder." / botón "Cerrar sesión igual".
- **CTA-A4** — Al cerrar sesión o eliminar la cuenta no quedan datos del usuario guardados en el dispositivo, y navegar hacia atrás no muestra datos.
- **CTA-A5** — "Eliminar cuenta" pide confirmación: "¿Eliminar tu cuenta?" / "Se van a borrar tu cuenta y todos tus datos. No se puede deshacer." / "Eliminar cuenta".
- **CTA-A6** — Si la plataforma exige un login reciente: con Google se reabre el flujo de Google; con email se abre "Confirmá que sos vos" / "Por seguridad, ingresá tu contraseña para eliminar la cuenta." con campo Contraseña y botón "Confirmar y eliminar". Contraseña incorrecta muestra el error dentro de ese modal y permite reintentar.
- **CTA-A7** — Al terminar, la cuenta y todos sus datos dejan de existir y la app vuelve al login.
- **CTA-A8** — Con cambios pendientes, el texto de la zona de peligro dice "Esperá a que se sincronicen tus cambios para poder eliminarla." y el botón queda deshabilitado. Sin pendientes dice "Se borran tu cuenta y todos tus RMs.". _(enmienda 2026-12-22, spec 015)_ El botón es un enlace en `danger` (USO-A18); los textos y el bloqueo no cambian.
- **CTA-A9** — Eliminar la cuenta requiere conexión; sin señal muestra el mensaje de conexión.
- **CTA-A10** — Cancelar la reautenticación de Google no muestra error.
- **CTA-A11** _(enmienda 2026-12-16, spec 011)_ — Al pie de "Tu cuenta", en `caption` `ink-muted`, "Versión {versión}" con la versión de la app (`package.json`, p. ej. "Versión 1.0.0").
- **CTA-A12** _(enmienda 2026-12-16, spec 011)_ — Debajo de la card de alias y email, un botón-link "Estadísticas" a ancho completo que lleva a `/estadisticas` (STA-A1). _(enmienda 2026-12-22, spec 015)_ Retirado: «Estadísticas» se abre desde el encabezado del inicio (USO-A13).
- **CTA-A13** _(enmienda 2026-12-23, `DEC-9`)_ — "Tu cuenta" va agrupada por tema, en este orden: la card de identidad (alias, email y "Editar alias"); "Administración", solo para el admin, con "Código de acceso" y "Compartir la app"; "Apariencia"; la card del box (CTA-A14); "Ayuda" (CTA-A15); "Cerrar sesión" y "Eliminar cuenta"; y la versión. Lo que se abre va en filas con ícono, título y una línea que dice para qué es.
- **CTA-A14** _(enmienda 2026-12-23, `DEC-9`)_ — La card del box lleva de título el logo de Don't Quit y el aviso: "Aplicación de uso exclusivo" / "Esta aplicación es para uso exclusivo de los atletas que entrenan en Don't Quit. La plataforma se reserva el derecho de admisión." / "Administrada por Rocio Boxall.". Debajo, "Instagram" con "@dontquit.bahiablanca", que abre el perfil del box en otra pestaña. _(enmienda 2026-12-23, `DEC-11`)_ Y "Don't Quit Program" con "dontquitprogram.com", que abre la plataforma en otra pestaña. _(enmienda 2026-12-31, spec 019)_ Para el atleta, la primera fila es «Compartir la app» (COM-A1).
- **CTA-A15** _(enmiendas 2026-12-23, `DEC-9` y `DEC-11`)_ — "Ayuda" tiene una fila, "WhatsApp" / "Consulta técnica por chat directo.", que abre en otra pestaña un chat con el autor y el mensaje "Hola, necesito ayuda con {nombre de la app} (versión {versión}).". El número no se ve en la app, tampoco como destino de un link: la dirección se arma al tocar la fila. Sale de `VITE_SUPPORT_WHATSAPP`, no del código; sin él, "Ayuda" no aparece. Ya no hay consultas por correo.

## Edge cases

- Falla el borrado de la cuenta después de borrar los datos → el próximo login re-crea una cuenta vacía con la precarga (aceptable, documentado).
- Doble toque en "Eliminar cuenta" → una sola operación.
- La misma cuenta abierta en otro dispositivo al eliminarla → ese dispositivo pierde la sesión/los datos al reconectar.

## Fuera de alcance

- Editar perfil (alias, email, contraseña). _(enmienda 2026-12-22, spec 016)_ El alias se edita (ACC-A15); email y contraseña siguen afuera.
- Exportar datos antes de borrar.
- Período de gracia / restaurar cuenta eliminada.
