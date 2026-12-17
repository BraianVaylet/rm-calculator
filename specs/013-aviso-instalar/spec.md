# Spec 013 — Aviso para instalar la app

> **Estado:** lista para implementar (2026-12-17). Pedido del autor del 2026-12-17. Enmienda APA-A12 (007): el aviso de FE-16 pasa a tener «Cancelar», la casilla «No volver a preguntar» y un camino para navegadores que no instalan. Decisiones en `docs/BITACORA.md`.
>
> Respuestas del autor (2026-12-17): «Cancelar» vuelve a preguntar **en el siguiente ingreso**; el aviso sale **en todos los dispositivos** (también en la compu); en iPhone «Instalar» muestra los pasos de Safari; en un navegador que no permite instalar, el aviso **pide abrirla con Chrome**; la casilla se guarda con **cualquier** salida del diálogo.

## Por qué

- El requisito duro es abrir, tocar el % y ver el peso en un box con señal mala. Instalada, la app arranca desde el inicio del celular y funciona sin señal: **el objetivo es que la instalen**.
- Hoy «Ahora no» calla el aviso 7 días: quien lo cierra sin pensar no lo vuelve a ver en una semana.
- Quien no quiere instalarla no tiene cómo decirlo una vez y para siempre.
- En Firefox, en el navegador de Instagram o en Safari de la compu no sale nada: nadie le dice que con Chrome se instala.

## Criterios de aceptación

### Cuándo aparece

- **INS-A1** — Al entrar con sesión (nunca en las pantallas de login o registro), en cualquier dispositivo, se abre el diálogo «Instalá la app» si la app no corre instalada y hay algo que ofrecer: el navegador permite instalarla, es iPhone/iPad, o el navegador no permite instalar apps (ver INS-A5). En un navegador que sí instala pero todavía no ofreció hacerlo (p. ej. Chrome con la app ya instalada, abierta en una pestaña) no aparece; si el ofrecimiento llega después, aparece en ese momento.
- **INS-A2** — Sale como mucho **una vez por ingreso** (cada vez que se abre o recarga la app). «Cancelar» no lo silencia por días: vuelve en el siguiente ingreso.
- **INS-A3** — Con «No volver a preguntar» guardado, no aparece nunca más en ese dispositivo, tampoco después de cerrar sesión o entrar con otra cuenta. El botón «Instalar app» del header (APA-A7..A9) sigue igual.

### Qué muestra

- **INS-A4** — El diálogo «Instalá la app» tiene el texto «Se agrega al celular como una app más y funciona sin señal: abrís el ejercicio y ves el peso aunque en el box no haya conexión.», la casilla «No volver a preguntar» (sin marcar) y los botones «Cancelar» (primero, con el foco) e «Instalar».
- **INS-A5** — «Instalar»:
  - Si el navegador permite instalar: cierra el diálogo y abre el diálogo nativo de instalación.
  - En iPhone/iPad: el diálogo pasa a «Instalar en tu iPhone» con los pasos de APA-A8 y el botón «Listo» (con el foco).
  - En un navegador que no permite instalar apps: el diálogo pasa a «Abrila en Chrome» con los pasos 1. Abrí **Chrome**. 2. Entrá a **{dirección de la app}**. 3. Tocá **Instalar** en el aviso que aparece., la nota «Este navegador no permite instalar apps.» y el botón «Listo» (con el foco).
- **INS-A6** — «Cancelar», «Listo», «Cerrar», Escape o tocar afuera cierran el diálogo.

### No volver a preguntar

- **INS-A7** — Si la casilla está marcada cuando el diálogo se cierra, por cualquiera de las salidas (incluida «Instalar»), se guarda en el dispositivo y el aviso no vuelve (INS-A3). Desmarcada, no se guarda nada.
- **INS-A8** — Si la app se instala por otro lado con el diálogo abierto (desaparece el ofrecimiento del navegador), se cierra solo, sin guardar la casilla.

## Edge cases

- Sin almacenamiento (modo privado estricto): la casilla no se puede guardar; el aviso vuelve en el siguiente ingreso.
- iPad con iPadOS (se presenta como Mac táctil): se trata como iPhone (007 tech §5).
- Navegadores de terceros en iPhone (Chrome, Firefox): todos usan WebKit y se instalan desde «Compartir»; se tratan como iPhone.
- Navegador dentro de otra app (Instagram, Facebook) en Android: no permite instalar → «Abrila en Chrome».
- Cerrar sesión y volver a entrar sin recargar: es el mismo ingreso, no vuelve a salir.
- Quien había tocado «Ahora no» antes de este cambio (valor viejo `bv-install-dismissed`): se ignora; vuelve a ver el aviso en el siguiente ingreso.

## Fuera de alcance

- Abrir Chrome directamente desde otro navegador (intents de Android): no es confiable entre navegadores.
- Un botón para copiar la dirección.
- Deshacer «No volver a preguntar» desde Ajustes: el botón del header sigue disponible.
