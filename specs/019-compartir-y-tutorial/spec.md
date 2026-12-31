# Spec 019 — Compartir la app y las marcas, y tutorial del ejercicio

> **Estado:** aprobada por el autor el 2026-12-31. Enmienda EJE-A24 (003), USO-A7, USO-A10 y USO-A20 (015), ACC-A14 (016) y CTA-A14 (002). Decisiones en `docs/BITACORA.md` (`DEC-12`).
>
> Respuestas del autor (2026-12-31): el atleta comparte la app **sin el código de acceso**; la imagen del RM va en **fondo negro con letra blanca**, con el diseño de la app y **sin «Es una promesa»**.

## Por qué

- La app crece de boca en boca dentro del box, y hoy solo la profe puede compartirla.
- Un RM nuevo es el momento en que un atleta quiere contarlo: que salga con el logo y la cuenta de Don't Quit.
- La página del ejercicio tiene muchas partes y nadie explica para qué sirve cada una.
- Con muchos ejercicios, los que no tienen marca quedan al final y cuesta encontrarlos.

## Qué se puede hacer desde una webapp

Investigado el 2026-12-31. Condiciona COM-A8 a COM-A10.

- **Abrir el editor de historias con todo puesto: no.** Meta lo documenta solo para apps nativas de Android (intents) e iOS (esquema de URL con el portapapeles del sistema): [Sharing to Stories](https://developers.facebook.com/documentation/instagram-platform/sharing-to-stories).
- **Pasar una imagen a Instagram o Facebook: sí,** con el menú de compartir del celular (Web Share API con archivos). Se elige la app y, adentro, historia o publicación, que se puede editar antes de publicar.
- **Texto y hashtags: no llegan.** Según otros desarrolladores, Instagram y Facebook descartan el texto que acompaña a la imagen, y mandarlo junto puede hacer que otras apps ignoren la imagen. Va al portapapeles.
- **Etiquetar por el atleta: no.** En una historia la mención vale si se escribe la @ y se elige la cuenta de la lista.

## Criterios de aceptación

### Compartir la app, para atletas

- **COM-A1** — En «Tu cuenta», el atleta ve «Compartir la app» en la card del box, antes de «Instagram», con «QR y link para tu gente del box.». El admin la sigue viendo solo en «Administración», sin el aviso de COM-A2.
- **COM-A2** — Al tocarla se abre el diálogo «Solo para la gente de Don't Quit» con el texto «Esta app es exclusiva para quienes entrenan en el box. Compartila solo con tus compañeros de Don't Quit.» y los botones «Cancelar» (primero, con el foco) y «Aceptar». Sale cada vez.
- **COM-A3** — «Aceptar» pasa a «Compartir la app», con el mismo QR y el mismo «Enviar por WhatsApp» que el admin, pero **sin el código de acceso**: dice «Pedile el código de acceso a la profe.» debajo de la dirección y en la segunda línea del mensaje. No lee Firestore y funciona sin señal.

### Compartir una marca

- **COM-A4** — Debajo de la card de porcentaje personalizado y redondeo hay una card a todo el ancho que es un botón: ícono `share`, título «Compartir mi RM» y la línea «Compartí tu RM en otras apps, obtené una captura de tu RM y no te olvides de etiquetar a Don't Quit.». En un gimnástico, que no tiene calculadora, va en el mismo lugar y dice «Compartir mi marca» y «tu marca». Comparte la vigente. Sin valor que mostrar no está. _(Enmienda 2026-12-31, `FE-71`: antes era un ícono en la card «RM base».)_
- **COM-A5** — Al guardar un registro que queda vigente y supera a todos los demás, o que es el primero con valor, el aviso «Guardado» suma «¿Compartís tu nuevo RM?» («¿Compartís tu nueva marca?») con «Ahora no» y «Compartir». No tapa la pantalla ni toma el foco, y queda hasta que se elige o se abre el formulario. También al crear un ejercicio con su primera marca. Una marca igual, más baja o más vieja que la vigente no lo ofrece.
- **COM-A6** — Compartir abre el diálogo «Compartir mi RM» («Compartir mi marca») con la imagen, el texto a la vista, «Compartir» y «Copiar texto».
- **COM-A7** — La imagen es un PNG de 1080 × 1920 (historia) con fondo `base` y letra `ink` **del tema oscuro**, con cualquier tema elegido. De arriba a abajo: logo y nombre de la app; «NUEVO RM» o «MI RM» («NUEVA MARCA» o «MI MARCA»); el ejercicio; el valor con su unidad; en una nueva que supera a otra, la diferencia («+5 kg»); el logo de Don't Quit y «@dontquit.bahiablanca». Todo lo importante queda dentro del recorte 4:5 del centro, para que sirva también como publicación. Un nombre largo baja de línea o se achica, nunca se corta afuera.
- **COM-A8** — El texto va en una sola línea:
  - Nueva: «¡Nuevo RM! 70 kg en Snatch, 5 kg más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevoRM #CrossFit». La primera va sin la comparación. Gimnástico: «¡Nueva marca! 12 reps en Dominadas, 2 reps más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevaMarca #CrossFit».
  - En cualquier momento: «Mi RM de Snatch: 70 kg, y voy por más. Gracias @dontquit.bahiablanca #DontQuit #RM #CrossFit». Gimnástico: «Mi máximo de Dominadas: 12 reps, y voy por más. Gracias @dontquit.bahiablanca #DontQuit #CrossFit».
- **COM-A9** — En un celular que comparte archivos, «Compartir» copia el texto y abre el menú del sistema **solo con la imagen**. El diálogo lo anticipa: «Elegí Instagram o Facebook en el menú que se abre. El texto se copia solo: pegalo en tu publicación.», y ayuda con la etiqueta: «Para etiquetar al box en una historia, escribí @dontquit.bahiablanca y elegí la cuenta.». Cerrar el menú sin compartir no es un error. Si el menú no se pudo abrir: «No pudimos abrir el menú de compartir. Descargá la imagen y subila vos.», y el botón pasa a ser el de COM-A10.
- **COM-A10** — Donde no se pueden compartir archivos, o en una compu, el botón es «Descargar» y el texto dice «Descargá la imagen y subila a Instagram o Facebook con este texto.».
- **COM-A11** — «Copiar texto» confirma con «Copiado». Si no se pudo copiar: «No pudimos copiar el texto. Mantenelo apretado para seleccionarlo.». Si no se pudo armar la imagen: «No pudimos armar la imagen. Probá de nuevo.» con «Reintentar».
- **COM-A12** — La imagen se arma en el dispositivo: funciona sin señal y la app no manda la marca a ningún lado.

### Tutorial del ejercicio

- **COM-A13** — El encabezado de un ejercicio tiene, último a la derecha, el ícono `info` «Cómo funciona esta página». No está mientras carga ni si el ejercicio no existe. El tutorial nunca se abre solo.
- **COM-A14** — Abierto, el ícono pasa a una cruz «Cerrar tutorial» en el mismo lugar. Un globo con título, una o dos frases y «{n} de {total}» señala una parte de la página; el resto queda atenuado y no responde.
- **COM-A15** — Un toque en cualquier lado pasa al siguiente, y en el último cierra. «Siguiente» («Listo» en el último) hace lo mismo con teclado o lector de pantalla, que anuncia cada globo. La cruz y Escape cierran en cualquier momento. Al cerrar, la página vuelve a donde estaba y el foco al ícono.
- **COM-A16** — Recorre en orden solo lo que hay en pantalla: marca, disco, porcentajes, otro porcentaje y redondeo, compartir, «Mis notas», «Notas de la profe», «Mis Series», registrar, estimación, historial, y editar o eliminar.

  | Parte | Título | Texto |
  | --- | --- | --- |
  | Marca | Tu RM base | Es tu última marca cargada. De acá salen todos los pesos de esta página. |
  | Marca (gimnástico) | Tu máximo de reps | Es tu última marca cargada en este ejercicio. |
  | Disco | Cuánto cargar | Es el peso para el porcentaje elegido. El color y el nivel dicen qué tan pesada es la carga. |
  | Porcentajes | Elegí el porcentaje | Tocá el que pide la clase y el peso cambia al instante. |
  | Opciones | Otro porcentaje y redondeo | Escribí cualquier otro porcentaje. «Aproximado» redondea al 0,5 kg más cercano. |
  | Compartir | Compartí tu marca | Arma una imagen con tu marca para subir a Instagram o Facebook. |
  | Notas propias | Mis notas | Lo que anotaste para tener en cuenta la próxima vez. Tocá para abrirlas. |
  | Notas del profe | Notas de la profe | Sus indicaciones para hacer mejor este ejercicio. Tocá para abrirlas. |
  | Series | Mis Series | Anotá las repeticiones y el peso de cada serie. Si estiman un RM más alto que el tuyo, te avisa. |
  | Registrar | Registrá tus marcas | Cargá acá cada marca nueva. Se guarda aunque no tengas señal. |
  | Estimación | Estimación de RM | Poné el peso y las repeticiones de una serie, y te dice cuál sería tu RM. |
  | Historial | Historial | Todas tus marcas, con el gráfico y cuánto cambió cada una. |
  | Acciones | Editar o eliminar | El lápiz cambia los datos del ejercicio y el tacho lo elimina. |
- **COM-A17** — Cada parte se desplaza hasta quedar a la vista debajo del encabezado. El globo va debajo o, si no entra, arriba, y nunca queda fuera de la pantalla a 320 × 568.

### Ordenar por «Sin marca»

- **COM-A18** — «Ordenar por» suma «Sin marca», al final. Van primero los que no tienen marca, con el título «Sin marca», y después los demás, con el título «Con marca»; cada grupo por nombre. Si solo hay un grupo no hay título. Se recuerda como los demás (EJE-A24).

## Edge cases

- Ejercicio pasado a gimnástico con marcas en kg: la vigente no tiene reps → sin botón de compartir ni ofrecimiento.
- Guardar otra marca sin responder el ofrecimiento: el aviso pasa a hablar de la última.
- «1 rep» en singular en el texto y en la imagen.
- Girar el teléfono con el tutorial abierto: el globo se reacomoda.
- Nombre de 60 caracteres en la imagen: hasta tres renglones y con letra más chica.

## Fuera de alcance

- Publicar por el atleta o usar la API de Instagram: pide cuenta profesional, revisión de Meta y un servidor (Art. V).
- Saber si se publicó, o contar cuántos comparten.
- Editar la imagen o el texto dentro de la app: se editan en Instagram o Facebook.
- Compartir una marca vieja del historial.
