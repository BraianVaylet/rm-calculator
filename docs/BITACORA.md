# Bitácora — RM DN'T-QT.

Registro de avance. **Se actualiza al terminar cada tarea de [`ACTION_PLAN.md`](ACTION_PLAN.md)** (skill de proyecto `/cerrar-tarea`).

Qué anotar en cada entrada:
- Qué se hizo, en una o dos líneas.
- **Decisiones tomadas** que no estaban en la documentación, y por qué.
- **Desvíos** respecto de lo planificado o de las specs, y su justificación.
- **Deuda técnica** que se deja abierta, con el ID de la tarea que la resolvería.

Qué **no** anotar: el detalle de la implementación (para eso está el código), ni el listado de archivos tocados (para eso está el commit).

Formato: entradas nuevas **arriba**.

---

## 2026-12-31 · `FE-71` — Compartir en una card propia

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/compartir-y-tutorial`, sin deploy.

El ícono de compartir sale de la card «RM base». Ahora es una card a todo el ancho, «Compartir mi RM», debajo del porcentaje personalizado y el redondeo. El tutorial la señala después del redondeo.

**Decisiones:**
- **Reemplaza la decisión de `FE-69` de usar un ícono en la card de base,** a pedido del autor. Debajo de la calculadora tampoco baja el dial ni los porcentajes.
- **El texto del autor pasa a voseo,** como el resto de la app: «Compartí tu RM en otras apps, obtené una captura de tu RM y no te olvides de etiquetar a Don't Quit.».
- **El diálogo se llama igual que el botón que lo abre.**
- **En un gimnástico dice «Compartir mi marca»,** porque ahí no hay RM.

**Desvíos:** ninguno.

**Tests:** los siete que cambiaron se vieron fallar primero. La suite completa queda en 2169 en verde y la E2E en 77 en verde y 2 omitidos. Revisado a 320 × 568 y 360 × 640, en claro y en oscuro.

El autor probó compartir en un Android con Chrome, contra la versión local y antes de este cambio, y anduvo bien.

**Deuda:** `REL-6`, con iPhone y con la app instalada.

## 2026-12-31 · `DEC-12` y `FE-67` a `FE-70` — Compartir la app y las marcas, y tutorial (spec 019)

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/compartir-y-tutorial`, sin deploy. Falta `REL-6` 👤, la prueba en celulares.

El atleta comparte la app desde «Tu cuenta», después de un aviso. El inicio se ordena también por «Sin marca». Cada marca se comparte como imagen, y un récord lo ofrece al guardarlo. El detalle del ejercicio tiene un tutorial que se abre desde el encabezado.

**Decisiones del autor (`DEC-12`):** el atleta comparte sin el código de acceso, y quien recibe el link se lo pide a la profe. La imagen va en fondo negro con letra blanca, sin «Es una promesa».

**Decisiones:**
- **Se comparte con el menú del sistema, no abriendo Instagram.** Instagram solo acepta historias ya armadas desde una app nativa: una web no puede precargar ni el texto ni la etiqueta. La app entrega la imagen, copia el texto y explica cómo etiquetar. La cuenta del box va escrita en la imagen, pero no es una mención que se pueda tocar.
- **Al menú va solo la imagen.** Con texto al lado, varias apps descartan una de las dos cosas.
- **La imagen se arma al abrir el diálogo.** El menú solo se abre dentro del toque, y esperarla ahí lo pierde.
- **El logo de Don't Quit se pide al abrir el ejercicio y queda en memoria.** Lo encontró el E2E sin señal: en la primera visita el service worker todavía no responde por la página (APA-A11), y pedido recién al compartir la imagen no se armaba.
- **En la computadora, o donde el navegador no comparte archivos, el botón es «Descargar».**
- **Se ofrece compartir solo si la marca supera a todas las anteriores.** Una marca vieja cargada después no es un récord. Mientras hay un ofrecimiento, el aviso no se va solo.
- **El botón de compartir es un ícono en la card de base.** Con texto le sumaba alto y a 360 × 640 los porcentajes dejaban de entrar.
- **El tutorial es un `<dialog>` propio, sin librería,** y recorre solo lo que hay en pantalla. No usa CSS anchor positioning, que falta en Firefox y en iPhone con iOS anterior a 27.

**Desvíos:** ninguno respecto de la spec 019.

**Tests:** 2169 en verde; cada función nueva se vio fallar primero. E2E completa: 77 en verde y 2 omitidos. El bundle pasa de 318,4 a 325,1 kB, con un tope de 360. Aikido marca un falso positivo: `share-mark.spec.ts` lee el archivo que descargó el propio Playwright. Revisado a 320 × 568 en oscuro y a 360 × 640 en claro.

**Deuda:** `REL-6`.

## 2026-12-30 · `INF-6` — Dominio propio

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** en curso en la rama `feat/dominio-propio`, sin deploy. Faltan el DNS, las autorizaciones en las consolas y la prueba en celulares 👤.

La dirección pública pasa a ser `rmdontquit.site`: la llevan el link para compartir, el QR, la vista previa y el mensaje del código de acceso. La de Firebase sigue sirviendo la misma app.

**Decisiones:**
- **Conviven las dos direcciones, sin redirigir.** Las PWA instaladas y sus datos locales pertenecen a la dirección vieja: mover a la gente obliga a entrar de nuevo y a reinstalar, y deja allá lo cargado sin señal.
- **`authDomain` se elige según la dirección abierta.** La CSP solo admite el iframe de Auth del mismo dominio, así que un valor fijo dejaba a una de las dos sin login con Google. Se descartó abrir la CSP: el redirect igual pierde el resultado entre dominios (`INF-3`).
- **Una dirección desconocida usa la configurada,** nunca la que se abrió.
- **No se mergea a `main` hasta que el dominio figure «Conectado».** El merge publica solo, y el link y el QR llevarían a una dirección que no abre.

**Tests:** tres de `authDomain`, uno visto fallar primero; los de la dirección pública se cambiaron antes que el código y fallaron doce. E2E completa: 65 en verde y 2 omitidos. El login con Google en el dominio nuevo no se puede probar hasta conectarlo.

**Deuda:** pasos 👤 de `INF-6`.

## 2026-12-29 · `FE-66` — % de evolución en el ejercicio

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/evolucion-en-ejercicio`, sin deploy.

La card «RM base» suma a la derecha la evolución del ejercicio, solo con más de una marca (CAL-A11).

**Decisiones:**
- **Es el % de «Todo» en Estadísticas,** de la primera marca a la vigente, con la misma función. Así las dos pantallas nunca dicen números distintos.
- **Lleva el rótulo «Evolución».** Un «+10 %» suelto al lado de los porcentajes de carga se confunde con uno de ellos.
- **Va en la fila de la cifra y no centrado en toda la card.** Centrado, a 360 px partía los badges en dos líneas y bajaba el dial.
- **Con una sola marca no se muestra nada,** ni «Una sola marca» como en Estadísticas.

**Tests:** cinco de CAL-A11; tres se vieron fallar primero.

**Deuda:** ninguna nueva.

## 2026-12-29 · Firebase 13.5.0 y herramientas de desarrollo (sin tarea del plan)

**Autor:** Claude Opus 5.6 · **Estado:** completado en los PR de Dependabot #36 y #38, sin deploy.

Los dos PR tenían CI en rojo y conflictos con `development`. #36 fallaba por el formato de Biome 2.6.11, que junta en una línea las uniones de tipos que entran en el ancho.

**Peso del bundle:** #38 llegó a 363,7 kB contra el presupuesto de 360,0 (`REL-1`). El aumento es código de Auth y de App Check que la app sí usa. No se subió el tope: Firestore trae `re2js` solo para evaluar sin red `like`, `regex_contains` y `regex_match` de los pipelines, que la app no usa. El build lo cambia por `src/build/re2jsNative.ts`, que cubre esas tres llamadas con el `RegExp` del navegador. Queda en 318,4 kB.

**Decisiones:**
- **Un test lee el Firestore instalado** y falla si una versión nueva usa `re2js` en más lugares o de otra forma. Ahí hay que revisar el reemplazo antes de subir la versión.
- **Con pipelines y patrones escritos por usuarios hay que volver a `re2js`:** `RegExp` no garantiza tiempo lineal.

**Desvíos:** ninguno.

**Deuda:** ninguna nueva.

## 2026-12-23 · README del proyecto (sin tarea del plan)

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `docs/readme-profesional`.

El repositorio no tenía README. Ahora tiene uno con la marca, capturas en tema claro y oscuro, funciones, arquitectura, instalación y seguridad.

**Decisiones:**
- **Sin datos sensibles.** El repositorio es público: no van la dirección de producción (lleva el id del proyecto de Firebase, y la app es solo para el box), nombres ni contactos de personas del box, ni la contraseña de las cuentas de prueba, que muestra `pnpm seed`.
- **Las capturas usan los datos de `pnpm seed`,** contra los emuladores. Las imágenes están en `docs/images/`.
- **Sin cantidades que envejecen:** ni versiones de librerías ni número de tests.

**Deuda:** las capturas se sacaron a mano; si cambia una pantalla, hay que repetirlas.

## 2026-12-23 · Todo PR sube la versión de la app (sin tarea del plan)

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** regla vigente desde hoy (`CLAUDE.md`, regla 11).

Entre el 17 y el 19 de diciembre `main` recibió varios PR con la app siempre en 0.1.0: el número de «Tu cuenta» no decía qué tenía instalado cada uno.

**Decisiones:**
- **Se compara con la rama destino.** Así, el PR de `development` a `main` cumple con la versión que ya subieron los PR anteriores.
- **Parche, menor o mayor según lo que vea el usuario.** El mayor lo decide el autor.

**Deuda:** es una regla escrita; el CI todavía no la controla.

## 2026-12-23 · `DEC-11`, `FE-64` y `FE-65` — Don't Quit Program y ayuda por WhatsApp

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/perfil-y-marca-del-box`, sin deploy.

Pedido del autor: sumar la plataforma Don't Quit Program al perfil y dejar la ayuda técnica por WhatsApp, en un chat directo, sin mostrar su número.

**Decisiones:**
- **Se va el correo.** Primero se hizo una fila que lo abría ya preparado; el autor prefirió dejar solo WhatsApp. Reemplaza lo decidido en `DEC-9`.
- **El número no está en el código.** El repositorio es público. Llega del entorno del build, y en GitHub va como secret: los logs también son públicos y muestran las variables comunes.
- **Excepción a la regla de `SEC-1` «sin `secrets.*` en los workflows».** El test ahora acepta ese nombre, solo en el job de deploy, y rechaza cualquier otro. No es una credencial: el deploy sigue entrando por Workload Identity Federation. Enmienda en `inf-4.md`.
- **La fila es un botón, no un link.** El destino de un link se ve al mantenerlo apretado o pasar el mouse.
- **Sin el número cargado, «Ayuda» no aparece.** Mejor que un botón que no lleva a nada.
- **El mensaje no lleva el email de la cuenta:** iría en una dirección web, y en el chat ya se ve quién escribe.

**A tener en cuenta:** quien toca ve el número al abrirse el chat, y quien inspeccione el código publicado también lo puede encontrar. Evitarlo pide un servidor que reciba las consultas.

**Secret:** `VITE_SUPPORT_WHATSAPP` cargado en GitHub el 2026-12-23, con el OK del autor.

**Pendiente 👤:** probar la fila en un teléfono.

**Cambios del design system:** entran `globe` y `message-circle`, de Feather, y sale `mail` (28 íconos).

**Tests:** 1649 unitarios, 415 con emuladores y 65 E2E (2 salteados) en verde; lint, tipos y trazabilidad (254 criterios, 0 pendientes) sin avisos. Los de CTA-A14, CTA-A15 y los íconos se vieron fallar antes del código. El de los workflows se probó con otro secret y con el mismo secret fuera del deploy: rechaza los dos. Aikido: 0 hallazgos en 15 archivos; IaC no corrió (falta Checkov local). Revisado a 320 y 360 px: el número no aparece en la página.

**De paso:** `ACC-A3` fallaba a veces con la máquina cargada, porque miraba el foco antes de que llegara. Ahora lo espera.

## 2026-12-23 · `FE-63` — Buscar la versión nueva al volver a la app

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/perfil-y-marca-del-box`, sin deploy. Falta verlo en un celular (`REL-3`).

La app buscaba otra versión solo al cargar la página. Tocar el ícono con la app en segundo plano la trae como estaba, sin cargar nada, y el aviso no salía hasta recargar. Ahora también busca cada vez que se vuelve a ella.

**Decisiones:**
- **Solo al volver** (del autor). Se descartó buscar también al recuperar la señal y cada 15 minutos. Si al volver no hay señal, se busca la próxima vez.
- **Sigue sin actualizarse sola.** Cambia cuándo sale el aviso, no quién decide el momento (APA-A11).
- **En la primera visita, sin recargar, no se busca.** Ahí la versión nueva se activa sin esperar y «Actualizar» fallaba a los 8 segundos. Lo mostró la prueba con dos versiones.

**Cuándo se nota:** el aviso lo muestra la versión instalada. El deploy que lleve este cambio todavía se va a enterar como antes; desde el siguiente, al volver.

**Tests:** 3 nuevos, vistos fallar primero: busca al volver y solo ahí, sin señal no deja un error suelto, y la primera visita. Gate en verde: lint, tipos y 2059 tests (1644 unitarios, 415 con emuladores). Los tests y el E2E completo (65 pasan, 2 se saltean) corrieron en una copia con otros puertos, porque los emuladores estaban en uso. Aikido: 3 archivos sin hallazgos; la parte de infraestructura no corrió porque falta Checkov.

**Verificación en Chromium,** simulando la vuelta a la app una hora después: antes, ninguna consulta y ningún aviso en 20 s. Ahora sale en 1 s con buena red y en 4,9 s a 1 Mbps, sin repetir la descarga si se vuelve dos veces. «Actualizar» recarga y confirma «App actualizada.».

## 2026-12-23 · `DEC-10`, `FE-59`, `FE-60`, `FE-61` y `FE-62` — Magenta, íconos, explicaciones y ejercicios propios

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/perfil-y-marca-del-box`, sin deploy.

Pedido del autor: un color de acento magenta, los íconos de la app en lugar de los emoji, una explicación breve en cada sección del ejercicio y poder distinguir en el inicio los ejercicios de la profe de los propios.

**Decisiones:**
- **El magenta tira a violeta,** para que no se confunda con el rojo de «Genera dolor» y «Eliminar cuenta».
- **Seis colores entran en una fila de 44 px a 360 px de ancho.** A 320 van en dos filas de tres: cinco y uno suelto se leía como un error.
- **Los íconos dicen qué hay adentro:** hoja escrita para «Mis notas», mensaje para «Notas de la profe», barra para «Mis Series», calculadora para «Estimación de RM» y línea en alza para «Historial».
- **Las explicaciones se ven con la sección cerrada.** Sirven para decidir si abrirla. El pedido nombraba tres secciones; también llevan las dos de notas, para que ninguna quede distinta.
- **Las notas pasan a usar la misma card plegable que el resto.** Tenían su propia versión, casi igual.
- **Cada fila del inicio dice de quién es el ejercicio:** «Box» los de la profe, «Propio» con un ícono de persona los del atleta. La primera versión marcaba solo los propios y el autor pidió identificar los dos.
- **«Box» y no «Público»:** «Público» se puede leer como que los demás ven tu marca. En el detalle siguen diciendo «Recomendado» (MEJ-A2).
- **Los tags tienen su renglón, el último de cada fila,** a pedido del autor: nombre con los íconos al lado, fecha y tags. Las filas crecen unos 22 px; a cambio, ningún tag compite con el nombre.

**Cambios del design system:** sexto acento; vuelve «sin emoji en la interfaz», sin excepciones; `calculator`, `file-text` y `trending-up` (27 íconos en total); `calculator` es de Lucide porque Feather no tiene.

**Arreglos encontrados de paso:**
- Los porcentajes y las filas del historial que se tocan se veían en Arial, no en Montserrat (`FE-55`): el navegador les pone su propia letra a los botones.
- Con «reducir movimiento» activado, las flechas de las secciones y de las series se animaban igual.
- El test «muestra «Instalar app» primero…» (APA-A7) fallaba de a ratos con la máquina cargada: disparaba el evento antes de que React suscribiera el botón. Ahora espera al botón: 1800 repeticiones sin fallas. La app no tenía el problema.

**Tests:** vistos fallar primero, salvo el E2E de los tags. Cubren el acento, el ícono y la explicación de cada sección, que no quede ningún emoji en `src/`, el tag, la letra de los botones y el movimiento reducido. Gate en verde: lint, tipos y 2056 tests (1641 unitarios, 415 con emuladores). E2E completo: 65 pasan y 2 se saltean, las mismas de antes. Aikido: 39 archivos sin hallazgos; la parte de infraestructura no corrió porque falta Checkov. Revisado en el navegador a 320 px en claro y a 360 en oscuro, sin desborde: los seis porcentajes siguen terminando a 535 px. Trazabilidad: 254 criterios, 0 pendientes.

## 2026-12-23 · `DEC-9`, `FE-55`, `FE-56`, `FE-57` y `FE-58` — Identidad del box y «Tu cuenta» ordenada

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/perfil-y-marca-del-box`, sin deploy.

Pedido del autor: la tipografía y el logo de dontquitprogram.com en la app, y en el perfil el aviso de uso exclusivo, el Instagram del box, un correo para consultas técnicas y la información mejor agrupada. El historial pasa a titularse «📈 Historial».

**Decisiones:**
- **Montserrat también en los números.** El pedido decía «toda la aplicación», así que se fue la monoespaciada. Las columnas siguen alineadas porque las cifras se piden de ancho fijo. Las fuentes van en la app, no desde Google: tienen que andar sin señal.
- **El logo es una máscara y el color lo pone el tema.** El original es blanco sobre transparente y en el tema claro no se vería. Un archivo alcanza para los dos.
- **El logo del pie va en todas las pantallas menos en «Tu cuenta»,** que ya lo muestra más grande en la card del box.
- **«Tu cuenta» se agrupa por tema:** datos, administración (solo la profe), apariencia, el box, ayuda y, al final, salir y eliminar. Lo que se abre va en filas con una línea que dice para qué es; antes eran botones iguales, uno debajo del otro.
- **El aviso no lleva color de alerta.** Informa quién puede usar la app; no pide ninguna acción.
- **El correo se ve escrito.** Un teléfono sin correo configurado no abre nada al tocarlo, y así se puede copiar. El asunto lleva la versión de la app.
- **«Rocio Boxall» va sin tilde,** como lo escribió el autor y como figura en la web del box.
- **En «Editar ejercicio» el título sigue siendo «Historial»:** el emoji es de las cards del detalle.

**Cambios del design system:** una sola familia tipográfica; quinto título con emoji; grupo de filas en `Card`; pie con el logo del box; cinco íconos nuevos de Feather (24 en total).

**A tener en cuenta:** el correo de consultas queda público, porque viaja en el código de la app. Es lo pedido.

**Tests:** vistos fallar primero, salvo los E2E. Cubren la familia y las cifras de ancho fijo en cada regla que usa un estilo numérico, el logo en los tres tipos de pantalla, el orden de los grupos con y sin admin, el texto del aviso y los dos contactos. Gate en verde: lint, tipos y 2030 tests (1615 unitarios, 415 con emuladores). E2E completo: 63 pasan y 2 se saltean, las mismas de antes. Los tests con emuladores corrieron en una copia con otros puertos, para no borrar los datos que el autor tenía cargados. Aikido: 12 archivos sin hallazgos; la parte de infraestructura no corrió porque falta Checkov. Revisado en el navegador a 320 y 360 px, en claro y oscuro, sin desborde: el dial y los seis porcentajes terminan a 535 px y la barra fija empieza a 560. Trazabilidad: 254 criterios, 0 pendientes.

## 2026-12-23 · Datos de prueba para usar la app en local (sin tarea del plan)

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/nombre-y-orden-detalle`.

Pedido del autor. `pnpm seed` carga en los emuladores una profe, tres atletas y el catálogo. Rehace `scripts/seed-emulator.mjs`, que fallaba si se corría dos veces.

**Decisiones:**
- **Se puede repetir.** Rehace solo las cuentas de prueba y el catálogo; las cuentas creadas a mano quedan. `--limpiar` borra todo antes. Las sesiones abiertas de las cuentas de prueba se cierran.
- **Los ejercicios base usan los mismos ids que la precarga de la app,** así la profe no los duplica al entrar.
- **Las fechas son relativas a hoy,** para que la marca vieja, el tag «Nuevo» y el aviso de RM estimado se vean siempre.
- **Direcciones y proyecto `demo-` fijos en el archivo:** no hay forma de apuntarlo a producción.

**Tests:** sin tests automáticos. Probado contra los emuladores: primera vez, repetido, `--limpiar`, opción desconocida y emuladores apagados. En la app, con Ana se agregó una serie y un RM, que pasaron por las reglas; con la profe se abrió «Atletas». Aikido marca la contraseña de prueba: el mismo falso positivo ya anotado.

## 2026-12-23 · `DEC-8`, `FE-52`, `FE-53` y `FE-54` — La app pasa a llamarse RM DN'T-QT. y el detalle cambia de orden

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/nombre-y-orden-detalle`, sin deploy.

Pedido del autor: nombre nuevo, «Estadísticas» solo con «Evolución», y en el ejercicio primero el dial, después los porcentajes y debajo las secciones plegables, con el historial como una más.

**Decisiones:**
- **El punto es parte del nombre,** confirmado con el autor. En los mensajes queda «Sumate a RM DN'T-QT., la app del box…».
- **Las notas del catálogo se titulan «Notas de la profe».** El pedido traía el mismo título para las dos secciones; el autor eligió este.
- **«Mis notas» junta lo que escribe el atleta:** la observación de un ejercicio propio y el comentario del RM vigente, que estaba en la card de base.
- **«Genera dolor» sigue arriba,** debajo de la card de base. El pedido no lo nombraba y es una advertencia: se lee antes de cargar.
- **El formulario de registro se abre entre «Mis Series» y «Estimación de RM»,** el mismo lugar relativo que tenía.
- **«Atletas» del profe no cambia.** El pedido hablaba de las estadísticas del atleta.
- **Los emoji llevan `aria-hidden`:** el lector de pantalla dice «Mis Series», no la descripción del dibujo.

**Cambios del design system:**
- Excepción a «sin emoji en la interfaz» para cuatro títulos del detalle.
- El título plegable es un componente, `CollapseHeading`. Lo usan «Mis Series», «Estimación de RM» e «Historial».
- Adentro del historial las filas y el formulario de edición van sin borde propio: una card no se anida.

**Desvío:** USO-A4 pedía ver los seis porcentajes sin desplazarse también con «Genera dolor». Con el dial primero, en ese caso la segunda fila queda en parte debajo del botón fijo a 360×640. En los demás entran: terminan a 536 px y la barra empieza a 560. Ayudó sacar el comentario de la card de base.

**Tests:** vistos fallar primero en cada paso, salvo los textos con emoji, que se agregaron después. Gate en verde: lint, tipos y 2008 tests (1593 unitarios, 415 con emuladores). E2E completo: 59 pasan y 2 se saltean; la prueba de tamaños de toque ahora mide desde arriba de la página, porque desplazada contaba como choque lo que pasa por debajo del encabezado pegado. Aikido: 9 archivos sin hallazgos; la parte de infraestructura no corrió porque falta Checkov. Revisado en el navegador a 320 y 360 px, en claro y oscuro, sin desborde. Trazabilidad: 249 criterios, 0 pendientes (STA-A8 retirado).

**Guías en PDF:** se eliminaron las dos de `docs/guias/` (atletas y administradores) por pedido del autor: ya no son necesarias y tenían el nombre y las pantallas anteriores. Quedan en el historial de git.

## 2026-12-22 · `FE-49`, `FE-50`, `FE-51`, `SEC-7` y `TEST-5` — Series: pantallas, revisión y E2E

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/series-datos`, sin deploy. Queda `REL-5`, del autor.

El atleta carga sus series debajo de la calculadora, las ve en cada RM del historial y se entera cuando dicen que su RM subió. El historial ya no cambia la base de la calculadora: es siempre el RM vigente.

**Decisiones:**
- **Repeticiones y carga van lado a lado,** como se lee la serie. Un error largo baja de línea en su columna.
- **El aviso de RM estimado va entre el encabezado y el panel,** sin color de acento. Se ve con la sección cerrada y no corre los porcentajes, que están arriba.
- **En el historial, «3 series» y la flecha van en el último renglón de la fila,** para no quitarle ancho al peso a 320 px.
- **La sección queda como estaba cuando llega un RM nuevo:** si estaba abierta, sigue abierta y vacía.
- **La confirmación de borrar un RM nombra sus series también en gimnásticos,** donde no se ven: se borran igual y no vuelven.
- **Un segundo toque en «Agregar serie» no marca errores** en los campos recién vaciados: devuelve el foco a «Repeticiones».
- **Al borrar se anuncia «Serie borrada.»** La spec no traía el texto; el DoD pedía el anuncio.

**Cambios del design system:**
- `HistoryRow` ya no se selecciona. Sin series es un `<div>`, sin estados de toque; con series, el botón que las despliega. Se retira el badge «Histórico».
- `Card` suma la variante plegable (`bv-collapse`). La usan «Estimación de RM», «Series» y «Ver quién lo cargó», que antes repetían los estilos.

**Desvío:** el plan pedía dos PR, datos y pantallas. Las dos partes quedaron juntas en la misma rama.

**Seguridad (`SEC-7`):** sin hallazgos altos ni medios. Las series las escribe solo su dueño, de a una y con la forma exacta. El profe no las recibe. Al cerrar sesión no queda ninguna en el dispositivo, comprobado con un E2E que busca en todo el almacenamiento. Aikido: 22 archivos sin hallazgos; la parte de infraestructura no corrió porque falta Checkov.

**Tests:** gate en verde, 2.003 tests (1.588 unitarios, 255 de reglas y 160 de integración). E2E completo: 59 y 2 salteados, los de instalación en iPhone que no aplican al Pixel 7. Después hubo un ajuste de estilos y de E2E, y se repitieron los 23 que toca. Los de emulador y los E2E corrieron en puertos propios, porque el autor tenía los suyos abiertos. Medido en el navegador a 360×640: los seis porcentajes terminan a 387 px; toques de 44 px o más y campos de 16 px; sin desborde a 320 y 360 px, en claro y oscuro. Trazabilidad: 250 criterios, 0 pendientes.

**Deuda:**
- El bundle está en 356,2 kB de 360 (antes 354,3). La próxima función grande va a necesitar recortar algo.
- Publicar la v3 (`REL-3`) antes de mergear esta fase, y medir el consumo real en `REL-5`.

## 2026-12-22 · `DOM-19`, `DATA-24` y `DATA-25` — Series: dominio, reglas y datos

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `feat/series-datos`, desde `development`. Sin deploy y sin cambios visibles: las pantallas son `FE-49` a `FE-51`.

Las series ya se guardan dentro de su RM, se leen con él y se validan en el servidor. Falta dónde cargarlas.

**Decisiones:**
- **Editar un RM y tocar sus series son dos escrituras distintas** para las reglas, nunca una sola. Así una versión anterior de la app, que no conoce el campo, edita un RM sin borrarle las series.
- **Agregar o borrar una serie no lee nada antes.** El RM vigente no cambia, así que no hace falta el historial. El tope lo miran la pantalla y las reglas.
- **La copia del dispositivo sin series se descarta** y se lee de nuevo, una vez por ejercicio. Cambiar la versión de todas las copias habría borrado también el catálogo y la lectura del día de «Atletas».
- **El profe no recibe series** en «Atletas».
- **Los tests de dominio no citan criterios `SER-*`:** casi todos se cumplen en pantalla, y citarlos ahora los daría por cubiertos. Quedan 12 pendientes, cada uno con su tarea.

**Tests:** vistos fallar primero en cada paso. Cubren el tope de 20, dos series iguales, dos dispositivos que agregan a la vez, reabrir sin volver a leer, la copia de una versión anterior y el intento de reemplazar una serie repitiendo otra. Gate: lint y tipos en verde, 1.965 tests (1.550 unitarios, 255 de reglas y 160 de integración). Los de emulador corrieron en puertos propios, porque el autor tenía los suyos abiertos. E2E sin correr. Aikido: 16 archivos sin hallazgos; la parte de infraestructura no corrió porque falta Checkov.

**Deuda:**
- Revisión de seguridad de las reglas antes de publicar: `SEC-7`.
- Publicar la v3 (`REL-3`) antes de mergear esta fase.

## 2026-12-22 · `DEC-7` — Series por RM: spec 018 y plan de la fase 8

**Autor:** Claude Opus 5.6, con las decisiones del autor · **Estado:** spec y plan escritos. Sin código de la app.

La profe pidió poder anotar repeticiones con su carga («en Front: 5 con tanto»), porque a veces no hay RM o se está subiendo de a poco. El atleta va a cargar «series» que quedan dentro de su RM vigente. Con un RM nuevo la lista empieza vacía y las anteriores se ven en el historial.

**Decisiones del autor:**
- **Hace falta un RM para cargar series.** Sin RM la sección no se muestra; quien no lo sabe, lo estima. Se descartó guardar series sueltas, sin RM.
- **Hasta 20 series por RM.** La propuesta era 100.
- **«Series» y no «Marcas»:** en la app «marca» ya es el RM.
- **El historial deja de elegir la base de la calculadora** (enmienda CAL-A8, REG-A9 y REG-A10). Tocar un RM muestra sus series. La base es siempre la vigente.
- **Un aviso cuando el RM estimado sube,** con «Guardar como RM». No guarda nada solo.
- **Dentro del registro del RM, no en documentos nuevos,** para no gastar cupo.

**Decisiones propuestas y anotadas en la spec:**
- **El aviso pide 0,5 kg o más y mira series de hasta 10 repeticiones.** Con muchas repeticiones la fórmula exagera (20 × 60 kg daría 127,17), y acá la app opina sin que se lo pidan.
- **«El último cargado» se lee como el vigente** (REG-A6): cargar un RM viejo con su fecha no cambia la calculadora.
- **Sin señal no se promete, pero tampoco se bloquea:** usa la misma escritura que los RM.

**Lo que se comprobó:** las reglas de Firestore no recorren arrays, así que se probó en un emulador aparte, con una prueba descartable de 20 casos, que se puede validar una serie agregada con `arrayUnion`, el tope y que una versión anterior de la app edite un RM sin borrar sus series. Las 20 pasaron.

**Costo estimado, sin medir:** 176 ingresos por día pasan de ~8.300 a ~11.100 lecturas, el 22 % del cupo. Un documento por serie llegaría al 92 % con 500 ingresos.

**Deuda:** producción sigue en `847c5a4`, sin el ahorro de lecturas de la v3. Conviene publicarla (`REL-3`) antes de mergear esta fase.

## 2026-12-22 · `FE-48` — Actualizar la app es obligatorio

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/mas-y-codigo-por-whatsapp`, sin deploy.

El aviso de versión nueva pierde «Ahora no». Queda «Actualizar» como único botón, y el aviso sigue en todas las pantallas hasta que la app se actualiza.

**Decisiones:**
- **Sigue siendo una barra abajo y no un modal.** El aviso no se puede cerrar, pero la app se puede usar mientras tanto. Si la instalación falla, un modal sin cierre dejaría al atleta sin sus porcentajes en medio del entrenamiento.
- **Si falla, tampoco se cierra:** queda «Reintentar», que recarga. Si la versión nueva todavía espera, la oferta vuelve a salir.

**Lo que mostró la prueba con dos builds:** al cerrar la app del todo y reabrirla, ya abre con la versión nueva y sin aviso. Lo hace el navegador cuando no queda ninguna ventana abierta. Ya pasaba antes; la spec no lo decía y ahora sí.

**Cuándo se nota:** el aviso lo muestra la versión instalada. Quien tenga una anterior a esta va a ver «Ahora no» una vez más.

**Tests:** 2 vistos fallar primero, uno de componente y uno de la máquina de fases, y 1 de respaldo que ya pasaba: si la recarga no trajo la versión nueva, la vuelve a ofrecer. Gate: 1.891 tests en verde (1.526 unitarios y 365 con emuladores), E2E 55 y 2 salteados, bundle de 354,3 kB, Aikido sin hallazgos.

**Verificación en Chromium,** con dos builds seguidos, a 360 px claro y 320 px oscuro: un solo botón, de 44 px; sigue tras cambiar de pantalla, tocar Escape y recargar; no tapa «Registrar nuevo RM»; actualiza con red y sin red.

**Deuda:** falta 👤 actualizar la app instalada en un celular (`REL-3`).

## 2026-12-22 · `FE-47` — «Atletas»: cuántos activos e inactivos

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/mas-y-codigo-por-whatsapp`, sin deploy.

Al entrar a «Estadísticas» → «Atletas», el profe ve cuántos atletas están activos (cargaron el código vigente) y cuántos inactivos. Sin código publicado, todos cuentan como activos.

**Decisiones:**
- **Cuentan todas las cuentas, tengan marcas o no,** menos la del profe. La lista de abajo muestra solo a quienes tienen marcas, así que los números pueden no coincidir. Cuando pasa, lo dice: «En la lista faltan 3, que todavía no tienen marcas.».
- **Sin lecturas nuevas.** Los perfiles ya se leían una vez por día para esa pantalla. El costo: si se publica un código después de la lectura del día, la cantidad cambia al día siguiente. Cuántos cargaron el nuevo se ve al momento en «Código de acceso».
- **Sin color en las cifras:** el rojo y el verde ya quieren decir otra cosa en la app.

**Compatibilidad:** la copia del día guardada por una versión anterior no trae las cantidades. Se descarta y se lee de nuevo, una sola vez.

**Tests:** todos vistos fallar primero: 2 de dominio, 1 de copia local, 5 de pantalla y 1 E2E ampliado. Gate: 1.890 tests en verde (1.525 unitarios y 365 con emuladores), E2E 55 y 2 salteados, bundle de 354,4 kB, Aikido sin hallazgos.

**Verificación visual:** 360 px claro y 320 px oscuro, con y sin código publicado. Sin desborde.

## 2026-12-22 · `FE-45`, `FE-46` y versión 1.0.0 — «+» con el color de la app y código por WhatsApp

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** completado en la rama `feat/mas-y-codigo-por-whatsapp`, sin deploy.

El «+» del inicio va relleno con el color que eligió cada uno. En «Código de acceso», el profe tiene «Enviar por WhatsApp»: abre WhatsApp con el código, su comentario y la dirección de la app. La versión pasa de 0.1.0 a 1.0.0.

**Decisiones:**
- **Radio del «+»: 12 px, el de los botones.** El `IconButton` usa 8 px, que sin fondo no se veía. Relleno queda al lado del buscador y de «Ordenar», que tienen la misma altura y 12 px.
- **Dos mensajes distintos.** «Compartir la app» invita a alguien nuevo. El de «Código de acceso» es para quien ya la usa y tiene que cargar el código nuevo. El comentario va en los dos: si el profe lo escribió, es para que lo lean.
- **El código nunca va en la dirección** (ACC-A14): quedaría en el historial del navegador.
- «Enviar por WhatsApp» es el único botón principal de esa pantalla; «Publicar un código nuevo» sigue secundario.

**Cambios del design system:** `data-tone="accent"` en `IconButton`, que hasta ahora no admitía acento. El principio «un solo relleno por pantalla» nombra al «+» del inicio. Con la lista vacía hay dos, el «+» y «Nuevo ejercicio», que hacen lo mismo.

**Error corregido de `FE-36`:** después de publicar un código, el foco se perdía. Se intentaba llevarlo al título con el diálogo todavía abierto, y ahí el resto de la pantalla no lo recibe. jsdom no reproduce ese bloqueo, así que el test va en Playwright.

**Tests:** todos vistos fallar primero: 4 de dominio, 5 de componente, 2 de estilos y 2 E2E ampliados. Gate: 1.882 tests en verde (1.517 unitarios y 365 con emuladores), E2E 55 y 2 salteados, bundle de 354,0 kB, Aikido sin hallazgos.

**Verificación visual:** 360 px claro y 320 px oscuro. Los cinco acentos en el inicio, el inicio del profe, «Código de acceso», «Compartir la app» y «Tu cuenta». Sin desborde ni controles de menos de 44 px.

**Deuda:** falta 👤 enviar el mensaje desde un celular (`REL-3`).

## 2026-12-22 · `REL-2` — Se quita del plan

**Autor:** Claude Opus 5.6, a pedido del autor · **Estado:** solo documentación.

El autor confirmó que los datos de la v1 ya se borraron y que **la app tiene usuarios reales**. La tarea seguía abierta y su primer paso era borrar `users/*` en producción: seguirla ahora habría borrado las marcas de los atletas.

**Decisión:** los datos de producción no se vuelven a borrar. Todo cambio de forma tiene que aceptar lo que ya está guardado. La v3 lo cumple: los campos del código de acceso son opcionales en el perfil (`016 tech` §1).

**Pasó a `REL-3`:** actualizar la app instalada, instalarla desde el aviso en Android y iPhone, y desplazar la página sobre el gráfico. Estaban apuntadas a `REL-2` y no hay registro de que se hayan probado.

**Desvíos:** `REL-4` pedía `REL-3` cerrada antes del deploy, pero parte de `REL-3` prueba lo que ese deploy publica. Ahora va primero el deploy, que lo hace el CI al mergear a `main`.

## 2026-12-22 · `SEC-6` y `TEST-4` — Cierre de la v3: seguridad, E2E y trazabilidad

**Autor:** Claude Opus 5.6 · **Estado:** completado en la rama `test/cierre-v3`, sin deploy.

Con esto la Fase 7 queda desarrollada. Falta publicarla: `REL-3` y `REL-4`, del autor.

**Seguridad (`SEC-6`):** sin hallazgos altos ni medios. Un test nuevo guarda datos, sale y los busca en todo lo que el navegador almacena (`localStorage`, `sessionStorage` e IndexedDB). No queda nada del atleta al cerrar sesión ni al eliminar la cuenta, nada de los atletas en el teléfono del profe, y nada con otra pestaña abierta.

**Queda así a propósito:** si la sesión se cae sola (cuenta deshabilitada o contraseña cambiada desde otro dispositivo), se borran las copias propias pero no la caché de Firestore. Ahí puede haber marcas sin sincronizar, y borrarla las perdería. La app no las muestra a otra cuenta, y se borran en el siguiente cierre de sesión.

**E2E (`TEST-4`):**
- **Código de acceso:** sin cargar, incorrecto, cargado, en otro dispositivo, en el mensaje para compartir, vencido por uno nuevo y sin señal.
- **«Por ejercicio»** con dos atletas, a 320 px.
- **«Nuevo»**, que aparece cuando el profe suma un ejercicio y se va con la primera marca.
- Porcentajes a 360×640, registrar con confirmación, volver a la lista, tamaños de toque y compartir ya estaban.

**Decisión:** los del código corren en un proyecto propio de Playwright, al final. Un código publicado deja afuera a toda cuenta nueva y rompería a los demás. Al terminar lo despublican.

**Trazabilidad:** 233 criterios, 7 con una parte manual y 0 pendientes.

**Desvíos:** comparar el consumo real necesita el deploy: pasó a `REL-4`.

**Tests:** gate: 1.870 en verde. E2E: 55 en verde y 2 salteados que solo corren en iPhone. Bundle: 354,0 kB de 360. Aikido sin hallazgos en 15 archivos (su revisión de infraestructura no corrió: falta Checkov).

## 2026-12-22 · `FE-35`, `FE-36`, `FE-37` y `SEC-5` — Código de acceso: pantallas

**Autor:** Claude Opus 5.6 (TDD y verificación en navegador) · **Estado:** completado en la rama `feat/codigo-acceso-pantallas`, sin deploy.

El profe publica el código desde «Tu cuenta», ve quién lo cargó y lo comparte junto con la app. El atleta que no lo cargó ve una pantalla para hacerlo en lugar de la que iba a abrir. Además, cualquiera puede cambiar su alias. **Mientras nadie publique un código, nada cambia.**

**Decisiones:**
- **El acceso vive en la guarda de rutas, no en la sesión** (`016 tech` §6 enmendado). La sesión no depende de un dato que solo mira una pantalla.
- **Con mala señal y nada guardado se espera 3 segundos y se entra.** Lo que no corresponde ver lo niega el servidor igual; si faltaba el código, se pide cuando llega la respuesta.
- **«Compartir la app» no ofrece el mensaje si no pudo leer el código:** mandarlo sin él obligaría a mandar otro después.
- **El código y las cuentas que lo cargaron se leen al abrir la pantalla;** la lista de nombres sale de la lectura del día de «Atletas». Con un código más nuevo que esa lectura se avisa que la lista está mañana.
- **Estadísticas sin nadie habilitado tiene un texto propio,** que la spec no traía: se sumó a ACC-A13.

**Seguridad (`SEC-5`):** `/security-review` y Aikido (41 archivos) sin hallazgos. La pantalla no protege nada por sí sola: quien la saltee no puede leer el catálogo ni el código, porque lo niegan las reglas. Probar códigos al azar sigue siendo posible: el propuesto tiene más de 800 millones de combinaciones y cada intento gasta cupo, pero **uno elegido a mano, como el nombre del box y el año, se adivina**. App Check (`SEC-1`) lo frena más.

**Cambios del design system:** `/cuenta`, `/cuenta/codigo`, la pantalla del código y `/estadisticas` (`01-paginas.md`).

**Desvíos:** el plan pedía un revisor nuevo para las reglas. Las revisó la misma sesión que las escribió; conviene sumar otra mirada antes de `REL-4`.

**Tests:** los nuevos se vieron fallar primero. Gate: 1.870 en verde. E2E: 42 en verde en Pixel 7 e iPhone y 2 salteados; el recorrido del código se suma en `TEST-4`. Bundle: 354,0 kB de 360. Un test del detalle (foco al abrir el formulario) fallaba a veces con la máquina cargada: ahora espera al foco.

**Verificación visual:** 360 px claro y 320 px oscuro, con un código de 20 caracteres, un comentario de casi 300 con un link largo y un alias de 40: sin desborde ni controles de menos de 44 px.

## 2026-12-22 · `DEC-6`, `DOM-17`, `DATA-18` y `DATA-19` — Código de acceso: reglas y datos

**Autor:** Claude Opus 5.6 (TDD) · **Estado:** completado en la rama `feat/codigo-acceso`, sin deploy.

El profe va a poder publicar un código que cada atleta carga una vez. Acá está la parte que no se ve: qué permite el servidor, cómo se publica y se carga, y el alias editable. **Mientras nadie publique un código, la app funciona igual que hoy.** Las pantallas van en el PR siguiente (`FE-35` a `FE-37`).

**Decisiones:**
- **Los dos puntos que faltaban confirmar** quedaron con la opción propuesta: los atletas ven el comentario del profe, y el código se pide al abrir la app, sin interrumpir a quien la usa.
- **La versión del código es la hora de publicación, no un contador.** Si alguien borra los documentos desde la consola, un contador volvería a 1 y quien cargó el primer código entraría sin el nuevo.
- **Los dos documentos se publican juntos o no se publica nada,** y lo exigen las reglas: uno solo dejaría a todos afuera sin un código que cargar.
- **Cargar y publicar son transacciones** (segunda excepción a la regla 3). Sin red fallan; en cola, la pantalla mostraría un acceso que todavía no existe.
- **Sin el código, lo ya guardado del catálogo se sigue viendo.** El error `ACCESS_REQUIRED` aparece solo si no hay nada guardado.
- **Las marcas propias no piden código:** una cargada sin señal antes del cambio se guarda igual.

**Enmiendas:** constitución v4 (Art. IV.2), `CLAUDE.md` regla 3, `000 tech` §4 a §6, `002`, `006 tech`, `009 tech`, ATL-A1, LEC-A3, USO-A20 y USO-A22.

**Desvíos:** el plan pedía publicar en un lote; es una transacción, por lo dicho arriba.

**Tests:** los nuevos se vieron fallar primero. Gate: 1.797 en verde. E2E: 42 en verde en Pixel 7 e iPhone y 2 salteados. Bundle: 349,9 kB de 360. Aikido sin hallazgos en 28 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Para tener en cuenta:** `disableNetwork` no corta las transacciones ni los conteos del SDK, así que un test que lo use para simular la falta de señal pasa por el motivo equivocado. Esos casos se prueban con un puerto cerrado.

**Deuda:** las reglas no limitan los intentos de adivinar el código. Lo cubren sus más de 800 millones de combinaciones y App Check (`SEC-1`); se revisa en `SEC-5`.

## 2026-12-22 · `DOM-18` y `FE-38` — Marcas por ejercicio para el profe

**Autor:** Claude Opus 5.6 (TDD y verificación en navegador) · **Estado:** completado en la rama `feat/por-ejercicio`, sin deploy.

En «Atletas», el profe elige «Por atleta» o «Por ejercicio». La segunda lista los ejercicios del catálogo con cuántos atletas tienen marca; al abrir uno se ve quién levanta cuánto, de mayor a menor, con las marcas de hace más de 90 días señaladas. Sale de la misma lectura del día: no gasta ninguna más.

**Decisiones:**
- **La lectura del día guarda las dos cosas,** atletas y ejercicios. Una copia de la versión anterior no sirve y se lee de nuevo, una vez.
- **«Hace más de 90 días» se calcula al mostrar,** contra la fecha de hoy: la copia puede ser de otro día.
- **Las marcas no se tocan.** Van en una sola card, sin borde por fila ni chevron, para que no parezcan links: cada atleta que se abre gasta lecturas.
- **«Reintentar» aparece solo si no hay nada guardado que mostrar,** en las dos vistas. El aviso queda a la vista mientras vuelve a leer.
- **Sin marcas en el catálogo hay un texto propio,** que la spec no traía: se sumó a sus casos.

**Cambios del design system:** «Por ejercicio» y «Reintentar» en `/estadisticas` (`01-paginas.md`). Enmiendas a MEJ-A9 y al fuera de alcance de la spec 012.

**Desvíos:** el plan pedía dejar afuera a los atletas no habilitados. El código de acceso todavía no existe: queda en `FE-36`.

**Tests:** los nuevos se vieron fallar primero. Gate: 1.690 en verde. E2E: 42 en verde en Pixel 7 e iPhone y 2 salteados; el recorrido de esta vista se suma en `TEST-4`. Bundle: 348,3 kB de 360. Aikido sin hallazgos en 19 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** 360 px claro y 320 px oscuro con 201 atletas en un ejercicio y un alias de 40 caracteres, sin desborde.

**Deuda:** ninguna nueva.

## 2026-12-22 · `DATA-20`, `DATA-22` y `DATA-23` — Leer del servidor solo lo que cambió

**Autor:** Claude Opus 5.6 (TDD y verificación en navegador) · **Estado:** completado en la rama `feat/menos-lecturas`, sin deploy.

El catálogo y el historial de cada ejercicio quedan guardados en el celular. En cada ingreso se pide solo lo que cambió: sin cambios, una lectura en lugar de unas 30 por el catálogo y ninguna por las marcas de un ejercicio ya visto. Con el cupo del día agotado, crear una cuenta dice qué pasa en lugar de mostrar un error genérico.

**Cuánto se ahorra (estimado, sin medir en producción):** de unas 90 lecturas por ingreso a unas 30, y de unas 16.000 por día a unas 5.500, con 176 ingresos, 4 ejercicios abiertos y una marca nueva en cada uno. El uso real se ve en la consola de Firebase después del deploy.

**Decisiones:**
- **Qué cambió lo dice el servidor.** La copia lleva el `updatedAt` más nuevo que se vio, con sus nanosegundos; el reloj del celular no participa.
- **La copia avanza solo con una respuesta del servidor y sin cambios pendientes.** Lo que sale de la caché puede estar incompleto y dejaría un cambio afuera para siempre.
- **El catálogo se lee completo cada 30 días** (`limits.ts`), por si algo se tocó desde la consola sin pasar por la app.
- **Una marca propia hace releer ese historial una vez.** Evitarlo obligaría a suponer que nadie escribió desde otro lado.
- **«Atletas» y el catálogo del profe usan la misma fuente,** así que también dejan de releer el catálogo.

**Lo que se encontró en el SDK de Firestore (13.4.0):**
- **Con el cupo agotado la app sigue como sin señal:** muestra lo guardado, y las marcas quedan en cola y se reintentan. Una lectura que exige servidor llega como `unavailable` (`NETWORK`); `resource-exhausted` solo sale de las transacciones, como la de crear la cuenta. Se leyó en el código del SDK: el emulador no simula el cupo.
- **Un cambio sin sincronizar no coincide con `updatedAt > versión`,** porque su hora todavía no existe. Por eso, al lado de la consulta se escucha la caché, que no gasta lecturas.

**Cambios del design system:** ninguno.

**Desvíos:** el plan 017 suponía que la consulta traía también lo pendiente; se corrigió la decisión 3 antes de implementar.

**Tests:** los nuevos se vieron fallar primero. El emulador no cuenta lecturas: los tests cambian un documento sin tocar `updatedAt`, algo que la app nunca hace, y comprueban que no se ve. El contrato de datos corre dos veces, sin copias y con copias. Gate: 1.662 en verde. E2E: 42 en verde en Pixel 7 e iPhone y 2 salteados. Bundle: 347,4 kB de 360. Aikido sin hallazgos en 22 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** la pantalla no cambia. En el navegador, con la cuenta de prueba, el catálogo y el historial quedan guardados al abrir un ejercicio.

**Deuda:** `SEC-6` revisa las copias del dispositivo.

## 2026-12-22 · `FE-43` y `FE-44` — Vista previa del link y «Compartir la app»

**Autor:** Claude Opus 5.6 (TDD y verificación en navegador) · **Estado:** completado en la rama `feat/compartir-la-app`, sin deploy.

El link de la app muestra nombre, descripción y logo al pegarlo en un chat. En «Tu cuenta», el profe tiene «Compartir la app»: un QR para escanear de su pantalla y «Enviar por WhatsApp» con el mensaje escrito. Anda sin señal y no lee Firestore. Con esto se cierra el Bloque K.

**Decisiones:**
- **La dirección pública vive en `BRAND.url`.** La usan la vista previa, el QR y el mensaje, así que son los mismos aunque la app se abra desde otro lado.
- **La vista previa es una imagen de 1200×630 con el logo solo,** dentro del recorte cuadrado que hacen los chats. Sale del mismo script que los íconos y no entra en la precarga de la app.
- **El test vuelve a generar el QR** y lo compara con el del repo: falla si cambia la dirección o si alguien toca el dibujo.
- **Corrección de errores Q (25 %):** con esta dirección ocupa lo mismo que la M y tolera mejor un reflejo o una rajadura de la pantalla.
- **Debajo del QR va la dirección escrita,** para dictarla si una cámara no lo toma.
- **Un diálogo más alto que la pantalla se desplaza** (teléfono acostado), sin dejar «Cerrar» afuera. Vale para todos los diálogos.

**Cambios del design system:** «Compartir la app» en `/cuenta` (`01-paginas.md`), README de `Modal` y de `Brand`.

**Dependencias:** `qrcode-generator` 2.0.4 (MIT, publicada el 2025-08-07), solo de desarrollo; justificada en el plan 015. No aparece en el bundle.

**Desvíos:** ninguno.

**Tests:** los nuevos se vieron fallar primero. `share.spec.ts` abre el diálogo sin red a 320 px y mide el QR (246 px). Un decodificador aparte, que no quedó en el repo, leyó la dirección a 74, 246 y 370 px. Gate: 1.604 en verde. E2E: 42 en verde en Pixel 7 e iPhone y 2 salteados. Bundle: 346,5 kB de 360. Aikido sin hallazgos en 22 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** 320 px oscuro y 360 px claro, y con el teléfono acostado. Falta 👤, anotado en `REL-3`: la vista previa en WhatsApp después del deploy y escanear el QR con un Android y un iPhone.

**Deuda:** ninguna nueva.

## 2026-12-22 · `FE-34`, `FE-39`, `FE-40`, `FE-41` y `FE-42` — Encabezado por pantalla y volver a la lista como estaba

**Autor:** Claude Opus 5.6 (TDD y verificación en navegador) · **Estado:** completado en la rama `feat/encabezado-y-navegacion`, sin deploy.

Cada pantalla tiene arriba «‹», su título y sus acciones en una sola fila; el logo queda para el inicio, junto con «Estadísticas» y «Tu cuenta». Al volver de un ejercicio, la búsqueda y la posición de la lista están como se dejaron, también sin señal. «Nuevo ejercicio» es un «+» junto al título y «Eliminar cuenta», un enlace al final de «Tu cuenta».

**Decisiones:**
- **Cada pantalla monta su encabezado** con `Screen`, y los avisos de sincronización llegan por contexto desde `AppLayout`: no se reinician al cambiar de pantalla.
- **La lista se lee de la copia local en el primer render** (`LocalSnapshot.readList`). Antes llegaba un instante después y la pantalla medía tres esqueletos, así que no había dónde restaurar la posición. De paso, el inicio ya no parpadea al volver.
- **La búsqueda y la posición duran lo mismo:** hasta cerrar la app o la sesión. Quien entra después empieza arriba y sin búsqueda.
- **El «+» se ve siempre,** también mientras carga la lista: crear un ejercicio no depende de ella.
- **La versión sigue al pie de «Tu cuenta»** (CTA-A11); «Eliminar cuenta» es la última acción, justo arriba.
- **En «Estadísticas», un atleta es una pantalla más adentro:** su alias es el título, «‹» vuelve a Atletas y el selector «Mías» / «Atletas» se ve solo en la lista (enmienda de ATL-A4 y ATL-A5).

**Cambios del design system:** `AppHeader` con dos variantes, inicio y página · `BackLink` y `.bv-back` retirados · `.bv-link[data-tone="danger"]` · `AccentPicker` en «Apariencia» · ícono `chart` · barra fija del inicio retirada; el pie reserva `space-6` y el borde del teléfono (`01-paginas.md` y README de los componentes).

**Desvíos:** el plan 015 (decisión 11) navegaba a `/login` antes de cerrar la sesión. Se marca en cambio el cierre como pedido por la persona y el guard no guarda el destino: cubre también eliminar la cuenta, sin carrera posible. Si la sesión se cae sola, el destino se conserva.

**Tests:** los nuevos se vieron fallar primero. `navigation.spec.ts` cubre un nombre de 60 caracteres a 320 px, «‹» desde un link directo y volver con «‹» y con el atrás del teléfono. Gate: 1.592 en verde. E2E: 36 en verde en Pixel 7 e iPhone y 2 salteados (instalar en iPhone, que solo corre en ese dispositivo). Eliminar la cuenta no tiene E2E: lo cubren los tests de la pantalla. Bundle: 345,5 kB de 360. Aikido sin hallazgos en 31 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** 360 px claro (inicio, detalle sin marcas, «Tu cuenta») y 320 px oscuro (inicio, detalle, atletas, un atleta y «Tu cuenta»), sin desborde. Falta 👤 en un iPhone instalado: la barra de arriba y el borde de abajo.

**Deuda:** ninguna nueva.

## 2026-12-22 · `DATA-17`, `DOM-16`, `FE-32` y `FE-33` — Registrar con confirmación e inicio con lo tuyo primero

**Autor:** Claude Opus 5.6 (TDD y verificación en navegador) · **Estado:** completado en la rama `feat/registro-e-inicio`, sin deploy.

El botón de registro queda siempre a la vista y, al guardar, un aviso dice cuánto cambió contra la marca anterior, también sin señal. El inicio muestra primero los ejercicios con marca y después «Sin marca». El tag «Nuevo» marca lo que el profe sumó después de que se creó la cuenta y se va con la primera marca.

**Decisiones:**
- **La vigente sigue siendo la más reciente (REG-A6).** Si es menor que la mejor, la card de base muestra además «Mejor marca» con su fecha.
- **«Nuevo» sale de comparar dos fechas que ya se leían** (alta de la cuenta y alta en el catálogo): sin campos ni lecturas nuevas. Si falta alguna de las dos, no se muestra.
- **«Nuevo» va en `Badge` neutro.** El tono de acento queda para lo vigente (README de `Badge`).
- **El formulario abierto en un ejercicio sin marcas es estado inicial, no se deriva de la lista.** Así, borrar la única marca no lo reabre y una sincronización no borra lo que se está escribiendo. Tampoco desplaza la pantalla, para no tapar el nombre.
- **La diferencia se redondea a 2 decimales,** los mismos que admite una marca.
- **La copia local cambia de versión** (`rmdq:v2:`): la anterior se borra al abrir y los datos vuelven del caché de Firestore.

**Cambios del design system:** `.bv-hrow__change` en `HistoryRow` · barra fija de registro y aviso «Guardado» en el detalle · grupos y tag «Nuevo» en el inicio (`01-paginas.md` y README de `ExerciseRow`).

**Desvíos:** ninguno respecto del plan 015.

**Tests:** los nuevos se vieron fallar primero. `register.spec.ts` cubre el botón a la vista a 320 y 360 px, el aviso sin red y los grupos del inicio. Gate: 1.573 en verde. E2E: 30 en verde en Pixel 7 e iPhone y 2 salteados (instalar en iPhone, que solo corre en ese dispositivo). Aikido sin hallazgos en 19 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** 360 px claro y 320 px oscuro, sin desborde y sin contenido tapado al final.

**Peso del bundle:** CI frenó este grupo con 360,9 kB contra el presupuesto de 360,0 (`REL-1`). No se subió el tope: los esquemas pasan a `zod/mini`, de la misma dependencia, que no trae el generador de JSON Schema ni los textos en inglés. Queda en 344,1 kB con las mismas validaciones y los mismos mensajes, que fijan los tests de dominio.

**Deuda:** ninguna nueva.

## 2026-12-22 · `UI-8`, `FE-31` y spec 015 de `DEC-6` — Controles y porcentajes a la vista

**Autor:** Claude Opus 5.6 (spec, TDD y verificación en navegador) · **Estado:** completado en la rama `feat/calculadora-a-la-vista`, sin deploy.

Al abrir un ejercicio a 360×640 se ven los seis porcentajes sin desplazarse: antes empezaban a los 633 px. En cada chip el peso pasa a ser el dato principal. Todo lo que se toca responde al presionarlo, mide 44 px o más y los campos usan letra de 16 px.

**Decisiones:**
- **La spec 015 junta calculadora, registro, inicio, navegación y compartir,** con 22 criterios (USO-A1 a A22), y enmienda 000, 002, 003, 004, 005, 007, 009 y 011. Se publica en cuatro PR.
- **Los porcentajes van arriba del dial y el dial baja a 168 px.** El dial confirma el resultado; lo que se busca al abrir es el chip.
- **El orden del DOM en el chip no cambia:** sigue primero el porcentaje, así un lector de pantalla dice «85 %, 100 kg».
- **El zoom del navegador queda habilitado.** El zoom solo del iPhone al enfocar se evita con letra de 16 px, no bloqueándolo.

**Cambios del design system:** `--size-dial` 168 px y cifra del dial de 40 px · chip con `num-lg`/`ink` para el peso y `num`/`ink-muted` para el porcentaje · `IconButton` de 44 px con el mismo ícono de 20 · estados `:active` con tokens existentes · `hover` solo con puntero, porque en táctil queda pegado después de tocar · opciones del `Segmented` en `font-sans`.

**Desvíos:** ninguno respecto del plan 015.

**Tests:** los nuevos se vieron fallar primero. `calculator.spec.ts` mide los chips en la pantalla; `touch.spec.ts` recorre cinco pantallas a 320 y 360 px y mide tamaño, superposición y letra de los campos. Gate: 1.513 en verde. E2E: 24 en verde en Pixel 7 e iPhone y 2 salteados (instalar en iPhone, que solo corre en ese dispositivo). `touch.spec.ts` encontró que el link del logo medía 36 px de alto: ahora mide 44. No cuenta como superposición lo que pasa por debajo de una barra fija al desplazarse. Aikido sin hallazgos en los 10 archivos (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** 360 px claro, 320 px claro y oscuro, sin desborde.

**Deuda:** probar en un iPhone real que enfocar un campo no hace zoom 👤.

## 2026-12-22 · `DATA-21` — «Atletas» se lee una vez por día

**Autor:** Claude Opus 5.6 (análisis, spec, TDD y verificación en navegador) · **Estado:** completado, sin commit ni deploy.

La lista de atletas y cada atleta se leen del servidor en la primera apertura del día; después salen de la copia local, también al recargar. El profe ve «Los datos se actualizan una vez por día» con la fecha y la hora de la última lectura (spec 014, ATL-A7; enmiendas de ATL-A6 y MEJ-A13).

**Decisiones:**
- **Sin botón «Actualizar»** (del autor): primero, economizar. Lo que se carga después de la lectura se ve al día siguiente.
- **Por fecha local, no 24 horas.** Con 24 horas, quien abre a las 19 vería datos de ayer hasta las 19 de hoy. El gasto es casi el mismo.
- **Cada atleta tiene su propia lectura del día y muestra su propia fecha.** Puede ser posterior a la de la lista; con una sola fecha para todo, una de las dos vistas mentiría.
- **Sin señal se muestra la última lectura, aunque sea de otro día.** Solo con `NETWORK`: un permiso denegado llega como `ERROR` y ahí no se muestra nada de los atletas.
- **El límite vive en la app, no en las reglas.** El objetivo es evitar un gasto accidental de alguien de confianza; en las reglas costaría más lecturas y un documento contador.
- **La copia es un decorador del puerto en `localSnapshot`,** como la de los ejercicios: se borra con la sesión sin código nuevo, y una lectura que llega después de cerrar sesión no se guarda.

**Desvíos:** se adelantó del Bloque M y quedó en la spec 014, no en la 017. No reusa el catálogo ni los ejercicios ya leídos al abrir un atleta (~40 de ~160 lecturas), como decía el plan.

**Tests:** los nuevos cubren la fecha local, la copia (mismo día, día nuevo, pedidos simultáneos, fallos, sin señal, cierre de sesión, otra cuenta, copia corrupta) y la pantalla. Se vieron fallar primero. Gate: 1.491 en verde. E2E sin correr: ninguno pasa por «Atletas». Aikido sin hallazgos en los 8 archivos de código (su revisión de infraestructura no corrió: falta Checkov).

**Verificación visual:** 360 px claro y 320 px claro y oscuro, sin desborde. Al cerrar sesión no queda nada en el dispositivo.

**Deuda:**
- Con la cuota agotada (no sin señal) se ve el error y no la última lectura guardada: `DATA-20`.
- A quien deja de ser admin la copia le queda en el dispositivo hasta que cierre sesión; la app no se la muestra: `SEC-6`.
- `docs/TRAZABILIDAD.md` sigue desactualizado desde la spec 013: `TEST-4`.

## 2026-12-19 · `DOM-15`, `DATA-16`, `FE-30`, `SEC-4` — Buscar y abrir atletas en Estadísticas

**Autor:** Claude Opus 5.5 (análisis, spec 014, coordinación y revisión final) con subagentes Sonnet (implementación por tarea, TDD) y Opus (revisión de toda la rama) · **Estado:** completado en la rama `feat/atletas-buscador`.

Con más de 200 atletas el selector «Atleta» era lento y poco práctico. Ahora «Atletas» es una lista con buscador, orden («Recientes» / «A–Z», recordado) y última marca por fila; cada atleta se abre en su propia vista con dirección propia (`?vista=atletas&atleta={uid}`) y al volver quedan la búsqueda, el orden y el foco en su fila (spec 014, enmienda MEJ-A10).

**Decisiones:**
- **Solo UX; la lectura acotada de MEJ-A13 no cambia.** El análisis inicial se hizo sobre una rama vieja que todavía leía toda la base; `main` ya tenía `DOM-14`/`DATA-15`/`FE-28`. La spec se reescribió sobre `main` con IDs nuevos.
- **Sin señal, «Atletas» avisa en vez de mostrar la caché** (`getDocsFromServer`). La caché del profe tiene solo lo que abrió antes: mostrarla como si fuera todo el box confunde. Costo: offline no hay vista de atletas, y reintentar es el camino de recuperación.
- **Lista y atleta en la misma pantalla, la lista queda montada.** Así volver no relee nada ni pierde la búsqueda; la navegación usa el historial (atrás del navegador funciona).
- **Reintentar un atleta que falló muestra esqueletos, no el error viejo.** Lo encontró la revisión final.
- **`useAthleteSort` y el campo de búsqueda duplican lo del Inicio.** Dos copias chicas; se extraen (`usePref`, `SearchField`) si aparece una tercera.

**Desvíos:** «Período» se ve siempre que el atleta existe (también mientras carga o si falló), como la pantalla anterior.

**Tests:** dominio de tablas (A1..A3), integración con red cortada (A6), pantalla (A4..A6, foco, reintento). Los nuevos se vieron fallar primero. Unit 1228 y emuladores 241. `pnpm test` completo no corrió porque los emuladores de la prueba manual ocupaban los puertos: se corrieron las dos partes por separado. Una corrida de unit salió con código 1 y las dos siguientes pasaron enteras: hay un test inestable sin identificar.

**Verificación visual:** con 204 atletas en el emulador, a 360 px claro y 320 px oscuro. Buscar, ordenar (el orden sobrevive a recargar), abrir, «Todos los atletas», atrás del navegador y entrar por dirección: la búsqueda, el orden y el foco quedan como estaban. Sin desborde horizontal, toques ≥ 44 px, sin errores de consola. Ojo: `pnpm test:emulator` contra los emuladores de la prueba manual borra sus datos; hay que volver a sembrar.

**Deuda:**
- Si la lista falla no hay botón «Reintentar»; hay que salir y volver.
- Al reabrir un atleta que falló, el error viejo puede verse un instante antes de los esqueletos (se limpia en un efecto).
- El índice `directory/{uid}` (fase 2) y la lectura incremental (fase 3) quedan fuera de la spec 014, sin ID.
- Regenerar `docs/TRAZABILIDAD.md` y desplegar con `REL-3`. Revisar que la guía del profe no describa el selector viejo.

## 2026-12-17 · `FE-29` — Logo centrado y con el nombre en login y registro

**Autor:** Claude Opus 5.5 (sesión lateral: spec, TDD y verificación en navegador) · **Estado:** completado en la rama `feat/login-logo-centrado`.

En login, registro y recuperación el logo estaba chico (52 px) y a la izquierda. Ahora va centrado, más grande y con «RM-DQ» debajo, como la pantalla de inicio (MEJ-A15, enmienda de la spec 012).

**Decisiones:**
- **Alto `clamp(80px, 14dvh, 120px)`, no el 20 % del splash.** En auth el formulario tiene que seguir entrando en pantallas bajas; a 640 px de alto el logo mide 90 px.
- **Solo la marca se centra.** Título, subtítulo y formulario siguen a la izquierda: el pedido era no tocar el resto.
- **El logo pasa a decorativo.** El nombre ya está escrito; anunciar «RM-DQ» dos veces molesta con lector de pantalla (regla del README de Logo).
- **Regla en `design-system/components/bundle.css`** junto a `.bv-auth__head`, con su preview y README actualizados, en vez de `app.css`: cambia la regla visual del componente.

**Tests:** 2 nuevos (Shells: nombre debajo del logo y antes del título, logo oculto; styles: centrado, piso de alto mayor a 52 px y nombre `ink` 600). Los dos se vieron fallar primero. Ajustados el test viejo de `AuthLayout` y el de `App` que buscaban el logo como imagen.

**Deuda:**
- El id `MEJ-A13` está repetido en la spec 012 (logo y lectura de «Atletas»). Renumerar uno queda para una tarea de docs.

## 2026-12-17 · `DOM-14`, `DATA-15`, `FE-28` — «Atletas» ya no lee toda la base

**Autor:** Claude Opus 5.5 (análisis de cuota, spec y TDD) · **Estado:** completado en la rama `feat/atletas-lectura-acotada`.

El box tiene 8 turnos de 22 personas por día (176 ingresos). En el plan Spark los atletas gastan ~16.000 de 50.000 lecturas diarias, pero cada apertura de «Atletas» leía todos los perfiles, ejercicios y registros: con meses de datos, una sola apertura pasaba la cuota. Ahora la lista sale sin registros y los registros se piden solo del atleta elegido (MEJ-A13).

**Decisiones:**
- **Carga por atleta y lista filtrada por ejercicios** (elección del autor). La lista lee perfiles, `collectionGroup('exercises')` y catálogo (~2.800 lecturas con 176 atletas), y cada atleta elegido ~100. No crece con el historial. Se descartaron una caché diaria (la lectura diaria sigue creciendo) y un resumen en el perfil (más escrituras y reglas).
- **«Activo» sale del `current` del ejercicio en su modo**, no de los registros. Se anotó el caso borde en la spec: si la última marca quedó en el otro modo después de cambiarlo, ese ejercicio no hace activo al atleta.
- **Cada atleta se pide una vez mientras la pantalla está abierta.** Si falla, se reintenta al volver a elegirlo.
- **Reglas sin cambios.** El `list` del admin sobre `{path=**}/exercises` y `entries` ya cubre la ruta de un atleta; lo prueba `adminRead.test.ts`.

**Desvíos:** spec 012 suma MEJ-A13, un caso borde y esqueletos al cambiar de atleta (MEJ-A12); el plan suma la decisión 9, que reemplaza a la 5 en lo que se lee.

**Tests:** dominio 8 (4 de la lista, 4 de los ejercicios de un atleta), integración 2 con emuladores, pantalla 3 nuevos (carga una vez por atleta, esqueletos, error del atleta). Se vieron fallar primero: función inexistente en dominio, `repo.list is not a function` en integración, y la pantalla con el puerto viejo. Mutación: sin la caché por atleta falla MEJ-A13. Gate 1425.

**Deuda:**
- Con muchos más atletas, la lista igual lee un documento por ejercicio de cada uno. Si hiciera falta, un resumen por atleta en su perfil (sin ID todavía).
- Desplegar con `REL-3`.

## 2026-12-17 · `FE-27` — La barra de navegación de Android sigue el tema del teléfono

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `fix/logo-y-barra`; falta verlo en el celular (`REL-3`).

Instalada en Android y con el tema oscuro, la barra de navegación seguía blanca. Chrome la pinta con el `theme_color` del manifest, que estaba fijo en `#ffffff`; el `<meta name="theme-color">` que alterna el tema solo mueve la barra de estado.

**Decisiones:**
- **Sin `theme_color` en el manifest** (elección del autor entre seguir al teléfono, siempre oscura o dejarla blanca). La barra queda clara u oscura según el modo del teléfono: coincide con la app cuando el tema sigue al sistema, no cuando se eligió otro a mano. Que siga al toggle de la app no es posible desde la web.
- **La clave queda con `undefined`**, no ausente: vite-plugin-pwa completa el manifest con un default `#42b883`. Su aviso de «no se va a poder instalar» no aplica: Chrome no pide `theme_color` para instalar.

**Desvíos:** enmienda MEJ-A4 (spec 012). Además, `FE-26` no había llegado a `main`: #12 se mergeó en `feat/aviso-instalar` después de que #11 ya estaba en `main`. Esta rama lo lleva.

**Tests:** `pwaOptions.test.ts` (sin `theme_color`, y el JSON emitido sobre el default del plugin tampoco lo trae); se vio fallar primero. Build revisado: `dist/manifest.webmanifest` sin la clave.

**Deuda:**
- Ver la barra en el celular: la WebAPK toma el manifest nuevo cuando Chrome la actualiza (hasta un día) o al reinstalar; `chrome://webapks` muestra el color que usa. Hay reportes de que en algunos Samsung, sin `theme_color`, la barra toma `background_color` (blanco): si pasa, la alternativa es la barra siempre oscura (`REL-3`).

## 2026-12-17 · `FE-26` — Logo de los dedos cruzados y pantalla de inicio

**Autor:** Claude Opus 5.5 · **Estado:** completado; llega a `main` por la rama `fix/logo-y-barra` (ver `FE-27`). Gate con emuladores: 1432 tests en verde.

El logo pasa a ser los dedos cruzados en contorno (MEJ-A13) en header, auth, favicon e íconos de la PWA, y la app abre con una pantalla de inicio: logo al 20 % del alto, «RM-DQ» y «ES UNA PROMESA» (MEJ-A14).

**Decisiones:**
- **Reemplaza a la mancuerna en toda la app** (respuesta del autor). Enmienda MEJ-A3 y la regla de `design-system/components/Logo`: el logo ya no lleva acento.
- **Dos versiones por tema, no por archivo.** El componente pinta el trazo en `ink` sobre `base`: negro sobre blanco en claro, blanco sobre negro en oscuro (respuesta del autor: la pantalla de inicio sigue el tema). Para usos fuera de la app, `logo-light.svg` y `logo-dark.svg` en Brand.
- **Primer renglón «RM-DQ», no «DQ - RM».** El autor eligió el nombre de la marca (`BRAND.name`); el lema vive en `BRAND.motto`.
- **La pantalla de inicio está en `index.html`.** Con la sesión optimista (MEJ-A7) el `Splash` de React casi no se ve; el mismo marcado dentro de `#root` se pinta antes del JavaScript y React lo reemplaza al montar. No hay espera mínima: frenar la entrada iría contra el requisito duro. Un test compara los dos marcados.
- **Una sola geometría.** `LOGO` en `src/domain/brand.ts`; `generate-icons.mjs` lo importa directo (Node 24 corre `.ts` sin compilar) y aplana las curvas en cápsulas para los PNG.
- **Trazo de los íconos más grueso (3 en vez de 2,2; favicon 4)** para que aguante 48 y 16 px.

**Desvíos:** `FullScreenSpinner` se borró: la pantalla de inicio la reemplaza. `crossed-fingers.svg` se movió de la raíz a `design-system/assets/Brand/` (rompía `pnpm lint`). La otra sesión commiteó por error esta tarea como `FE-25` en `63c9aa8`; se renombró a `FE-26`.

**Tests:** Logo (geometría, sin acento ni colores), Splash (textos y mismo marcado que `index.html`), brandHtml (#root pre-JS) e íconos (PNG decodificados: fondo blanco, proporción de tinta, todo dentro de la zona segura del maskable; SVG, favicon y versiones clara/oscura). Se vieron fallar primero por `LOGO`, `Splash` y `splashHtml` inexistentes.

**Deuda:**
- Atribución de EmojiOne (CC BY 4.0) solo en los SVG y en el README de Brand; falta decidir si va un crédito visible en «Tu cuenta».
- Ver la pantalla de inicio y el ícono instalados en Android e iPhone (`REL-3`). El splash del sistema en Android solo muestra ícono y nombre: el lema aparece después, con la de `index.html`.

## 2026-12-17 · `FE-25` — Aviso para instalar: «Cancelar», «No volver a preguntar» y abrirla con Chrome

**Autor:** Claude Opus 5.5 (spec, plan, TDD y verificación) · **Estado:** completado en la rama `feat/aviso-instalar`. Gate 1426 tests, E2E 18 pasan y 2 se saltean.

El aviso de FE-16 (APA-A12) pasa a la spec 013: «Cancelar» en lugar de «Ahora no», casilla «No volver a preguntar», y en navegadores que no instalan, pasos para abrirla en Chrome.

**Decisiones:**
- **Vuelve en el siguiente ingreso, no a los 7 días** (respuesta del autor). La casilla cubre a quien no lo quiere ver más. Se borraron `isInstallSnoozed` y la clave `bv-install-dismissed`; un valor viejo se ignora.
- **En todos los dispositivos, y en un navegador que no instala pide Chrome** (respuestas del autor, dadas en esta sesión). La sesión principal relayó después otra versión del punto 4 («que no salga nada»); se mantuvo la del autor y se le avisó. Revertirlo es borrar el estado `open-in-chrome`.
- **Se detecta la API, no el user agent.** «No instala» = sin `BeforeInstallPromptEvent` (Firefox, Safari de escritorio, webviews). Chrome sin prompt queda en `none`: puede estar ya instalada y abierta en una pestaña, y pedirle Chrome a Chrome no ayuda.
- **La casilla se guarda con cualquier salida** (respuesta del autor), «Instalar» incluida, en `bv-install-never` vía `writePref`: fuera de `rmdq:v1:`, sobrevive al cierre de sesión (verificado en el navegador).
- **En iPhone, «Instalar» cambia el contenido del diálogo** a los pasos de Safari con «Listo», en vez de mostrarlos de entrada: los mismos tres controles en todas las plataformas. El foco pasa a «Listo» a mano, porque «Instalar» desaparece.

**Desvíos:** la nota «Este navegador no permite instalar apps.» va debajo de los pasos, como en iPhone: arriba quedaba pegada a la lista y no hacía falta CSS nuevo. La spec se ajustó.

**Tests:** cuatro ciclos rojo → verde en el componente (oferta, «Instalar», salidas con la casilla, cuándo aparece) y uno en la lib (`installState` con `installable`, `supportsInstallPrompt`). En el ciclo de «cuándo aparece» solo falló INS-A3; el resto ya lo cubría la lógica de FE-16. El test de copia local que confirma que `clear` no borra la preferencia pasó de entrada (es de regresión). E2E de iPhone reescrito: el primer intento hacía `check()` sobre el input invisible y la caja interceptaba el clic; ahora toca la fila, como el usuario.

**Deuda:**
- Probar en Android e iPhone reales, y en Firefox de celular el camino de Chrome (`REL-3` 👤).
- Otra sesión trabajó en la misma carpeta y creó `feat/logo-inicio` (FE-26) desde esta rama: al mergear la segunda va a haber un conflicto chico en las entradas de arriba de esta bitácora y del plan.

## 2026-12-17 · `SEC-3` — Revisión de seguridad de la lectura del admin

**Autor:** Claude Opus 5.5 · **Estado:** hecho en `feat/admin-y-cache`.

- `/security-review` sobre el diff de la rama: reglas nuevas (`list` del admin en `users` y collection group de `exercises`/`entries`), `AthletesRepository`, copia local, sesión optimista, `initializeAuth` y marca de redirect. **Sin hallazgos explotables:** el admin solo lista (ni `get` ni escritura), las consultas cruzadas de un atleta siguen negadas, los perfiles solo tienen alias y el `isAdmin` de la copia local solo cambia la UI (las reglas preguntan por `admins/{uid}`).
- `aikido:scan` (27 archivos): un aviso de secreto genérico en `TEST_PASSWORD` de `scripts/seed-emulator.mjs`. Falso positivo: es la contraseña de prueba del emulador de Auth (`127.0.0.1:9099`, `demo-rm-calculator`), sin forma de apuntar a producción. El escaneo de IaC no corrió (falta Checkov localmente).

**Desvíos:** se corrigió el comentario de `match /users/{uid}` en `firestore.rules`, que seguía diciendo que `list` estaba negado. Sin cambio de comportamiento.

**Deuda:** `REL-3` (deploy de reglas y hosting con pedido explícito, verificación en celulares).

## 2026-12-17 · `FE-20`..`FE-24`, `DATA-12`..`DATA-14`, `DOM-13` — Profe visible, ícono, barras, arranque instantáneo y estadísticas de atletas

**Autor:** Claude Opus 5.5 · **Estado:** hecho en `feat/admin-y-cache` salvo `FE-21` en celulares, `SEC-3` y `REL-3`. Gate con emuladores: 1421 tests en verde.

- **Arranque:** la demora era de Auth (ver la decisión de abajo). `initializeAuth` sin resolver saca el iframe y la búsqueda de redirect; la copia local (`localStorage`) hace que la Home salga al instante y se renueve sola. En el navegador, al recargar, la lista está completa a los 300 ms.
- **Estadísticas de atletas:** el profe elige «Mías» o «Atletas»; los datos salen de una tanda de consultas (`AthletesRepository.load`) y no se escuchan en vivo: es consulta.

**Desvíos:**
- El selector de atleta usa «▾» como sufijo del `Field` en lugar de un ícono: agregar `chevron-down` obligaba a sumar un ícono al set del design system por un solo uso.
- `scripts/seed-emulator.mjs` (nuevo) carga cuentas de prueba en los emuladores para verificar a mano; las contraseñas son de prueba y solo existen ahí.

**Deuda:**
- `FE-21`/`REL-3`: ver instalada en Android e iPhone que el ícono cambió (en iPhone hay que reinstalar) y que las barras siguen al tema. En iPhone el estilo de la barra se lee al abrir la app: alternar el tema se ve en la próxima apertura.
- `SEC-3`: `/security-review` y Aikido sobre reglas, `AthletesRepository` y copia local.
- `REL-3`: deploy de reglas y hosting (pedido explícito del autor). Si producción pidiera un índice para los collection group, el error trae el link.

---

## 2026-12-17 · Decisión — Profe visible, ícono, barras del sistema y arranque instantáneo (spec 012)

**Autor:** Claude Opus 5.5, a pedido del autor · **Estado:** spec y plan listos; implementación en la rama `feat/admin-y-cache` (bloque H del plan).

El autor pidió siete cambios: tag «ADMINISTRADOR» en la Home, ícono blanco con la mancuerna negra, casilla «público» al crear el admin un ejercicio, «Recomendado» en lugar de «Del profe», barras del sistema con el tema, entrar más rápido y estadísticas de los atletas para el admin. Se escribe la spec 012 y se enmiendan CAT-A3, CAT-A11 (009).

**Diagnóstico de la demora:** es Auth, no los datos. En celulares `getAuth()` espera a cargar el iframe de Google y a buscar un redirect antes de emitir el usuario, y después valida la cuenta contra la red; Firestore no sirve su caché hasta conocer el usuario. Detalle en `specs/012-profe-y-arranque/plan.md`.

**Decisiones** (respuestas del autor del 2026-12-17):
- **Usuario activo** = atleta con al menos una marca, sin importar la fecha.
- **Ejercicio privado del admin** = ejercicio propio con primera marca, como el de un atleta. La casilla «Ejercicio público» arranca marcada.
- **Tag y acento:** el tag usa el look del chip de carga elegido (borde `accent`, fondo `accent-soft`, texto `ink`), igual que la variante `soft` del botón. Es un uso más del acento fuera de la selección, aprobado por el autor.
- **El profe lee (solo lee) los datos de todos los atletas.** Cambia R2 de 000 tech §6: `users`, `collectionGroup('exercises')` y `collectionGroup('entries')` pasan a tener `list` para el admin. Los atletas siguen sin ver nada ajeno.
- **Copia local en `localStorage`** de la sesión y de lo último que se vio, para entrar sin esperar a Auth. Se borra en logout, baja y cambio de cuenta (001 tech §7 sigue valiendo).

---

## 2026-12-16 · `DEC-2`, `FE-18`, `DOM-12`, `FE-19` — La app pasa a llamarse RM-DQ, muestra su versión y suma estadísticas

**Autor:** Claude Opus 5.5 (implementación en línea con TDD), más un revisor Opus aparte para la revisión final de la rama · **Estado:** completado en la rama `feat/rm-dq-estadisticas`; falta verificar el tema claro con datos (`FE-19`).

«RM-DQ» es el nombre en el manifest, el `<title>`, el header y los íconos. «Tu cuenta» muestra «Versión 0.1.0» y tiene un botón «Estadísticas» que lleva a `/estadisticas`. Esa pantalla muestra el % de evolución por período (3 meses, 6 meses, 1 año o Todo), el promedio y el RM de cada ejercicio.

**Decisiones:**
- **Marca del modo actual en todas las estadísticas.** Un gimnástico que solo tiene marcas en kg no aparece en ninguna de las dos secciones. Es la misma regla de la fila de la Home (`hasShownMark`). La revisión final lo marcó como menor y se subió a importante, porque la sección mostraba «Sin marca» bajo el título «RM por ejercicio» (STA-A8).
- **El estado («Una sola marca», «Sin marcas en el período») ocupa como máximo el 45 % de la fila y se parte en dos líneas.** En una línea, a 320 px, el nombre quedaba en tres letras.
- **Selector de período sin cortes a 320 px.** Las opciones van en una línea, con menos padding que el `Segmented` de serie, solo dentro de esta pantalla. El design system no cambia.
- **Las filas de evolución llevan el chevron**, como las de la Home: toda la fila es un link.
- **«+10 %» y no «+10,0 %».** «Un decimal» es el máximo, igual que el resto de los números de la app en es-AR.

**Desvíos:** el plan sacaba los criterios de `PENDING_CRITERIA` al final; se fueron sacando a medida que cada uno tuvo su primer test, porque el gate lo exige.

**Tests:** 50 nuevos, todos vistos fallar primero (dominio 29, hook 5, página 11, cuenta 2, ruta 2, guarda de CSS 1). Gate verde con emuladores y trazabilidad con 155 criterios y 0 pendientes. No se corrieron mutaciones.

**Deuda:**
- 👤 Verificar `/estadisticas` en tema claro con datos, a 320 y 360 px (`FE-19`). El emulador es compartido y otra sesión lo vació a mitad de la prueba.
- Menores de la revisión, sin arreglar: el redondeo de ±x,x5 no es simétrico (+2,25 → +2,3; −2,25 → −2,2); el lector de pantalla lee «→» tal cual; `useStats` recalcula el resumen en cada render.
- 👤 Las instalaciones que ya existen toman el nombre nuevo cuando el navegador actualiza el manifest; en iPhone hay que reinstalar.

---

## 2026-12-16 · Decisión — Nombre «RM-DQ», versión visible y spec 011 de estadísticas

**Autor:** Claude Opus 5.5, a pedido del autor · **Estado:** spec y plan listos; implementación en la rama `feat/rm-dq-estadisticas` (bloque G del plan).

El autor pidió tres cosas: que la app se llame «RM-DQ» (también instalada), que el menú del usuario muestre la versión y que tenga estadísticas con el % de evolución en el tiempo y el RM de cada ejercicio. Se escribe la spec 011 y se enmiendan APA-A10 (007) y la spec 002 con CTA-A11 (versión) y CTA-A12 (link a estadísticas).

**Decisiones** (propuestas al autor y aprobadas):
- **Nombre:** `BRAND.name = 'RM-DQ'` (manifest `name` y `short_name`, `<title>`, header, `<title>` de los SVG). El ícono gráfico no cambia. Cierra el nombre de `DEC-2`. Las instalaciones existentes pueden tardar en tomar el nombre nuevo; en iPhone hay que reinstalar.
- **Versión:** la de `package.json`, que arranca en `0.1.0`, inyectada en el build; se lee en un solo módulo (`src/app/version.ts`).
- **"Menú del usuario" = pantalla «Tu cuenta»** (ícono de persona del header). Las estadísticas van en una pantalla propia, `/estadisticas`, con un link desde ahí.
- **% de evolución:** por ejercicio, entre la marca vigente al inicio del período y la vigente hoy; períodos 3 meses, 6 meses, 1 año y Todo (por defecto). Promedio simple arriba. Gimnásticos en reps.
- **Sin método nuevo en el puerto:** `useStats` compone `watchList` con un `watchDetail` por ejercicio con marca. No cambian reglas ni modelo, y anda offline con la caché. Un `collectionGroup` pediría un campo `uid` en cada registro, reglas e índice nuevos.
- **El % no lleva color:** el signo dice la dirección; el acento sigue reservado a la selección.

---

## 2026-12-16 · Decisión — «Registrar nuevo RM» con acento suave (variante `soft`)

**Autor:** Claude Opus 5.5, a pedido del autor · **Estado:** completado en la rama `feat/detalle-registro-plegables`.

El botón de registro del detalle («Registrar RM» / «Registrar nuevo RM» / sus versiones de marca) deja de ser `secondary` y toma el look del chip de carga elegido: borde `accent`, fondo `accent-soft`, texto `ink`. Se agrega la variante `soft` a `Button` en `design-system/components/bundle.css` (copiada con `pnpm sync:ds`), su README y preview, y se enmienda el paso 7 del detalle en `design-system/01-paginas.md`.

**Decisiones:**
- **Variante nueva y no `primary`**: el pedido es el mismo color y estilo que la selección de carga, que es acento suave, no relleno. Así sigue valiendo «un solo primario por pantalla» y el acento como relleno se sigue gastando poco (regla 7).
- **Texto en `ink`, no en `accent`**: igual que el chip, y como texto el acento solo va por `accent-ink`.
- **Sin cambio en hover**, como el chip elegido. Un test de `styles.test.ts` fija que las dos reglas compartan borde y fondo.

**Desvíos:** `specs/design-system.md` sigue listando cuatro variantes; manda `design-system/` (decisión 2026-12-12).

## 2026-12-16 · Decisión — Detalle: registro antes de la estimación, estimación y observación plegadas

**Autor:** Claude Opus 5.5, a pedido del autor · **Estado:** completado en la rama `feat/detalle-registro-plegables`.

En el detalle del ejercicio, el botón o formulario de registro ("Registrar RM" / "Registrar marca") sube por encima de la "Estimación de RM", y los dos quedan antes del historial. La estimación arranca siempre cerrada y la observación pasa a ser plegable, también cerrada. Se enmiendan EST-A1 y EST-A4 (spec 010), EJE-A19 (spec 003) y el orden del detalle en `design-system/01-paginas.md`.

**Decisiones:**
- **El reorden vale para todos los ejercicios**, con o sin marcas y también gimnásticos: registrar es la acción principal y queda más cerca del pulgar que el historial. «Guardar como RM» abre el formulario arriba de la estimación; el formulario ya enfoca su primer campo, así que el navegador lo lleva a la vista.
- **Observación con el mismo patrón que la estimación**: botón con `aria-expanded`/`aria-controls`, chevron que rota y texto con `hidden` (no `<details>`), para que los dos plegables se comporten y se testeen igual. El encabezado mide 44 px. "Observación" es el término de la spec (el autor la llamó descripción).
- **`hasRm` sigue en `RmEstimate`** solo para cerrarla si estaba abierta al registrar el primer RM.

**Desvíos:** ninguno pendiente; las specs quedan enmendadas.

## 2026-12-16 · Decisión — Paleta de acento v3

**Autor:** Claude Opus 5.5, a pedido del autor · **Estado:** completado en la rama `feat/paleta-acento-v3`.

Los cinco acentos neón (cian, verde, magenta, rojo, lima) se reemplazan por la paleta que eligió el autor: azul `#33658a`, celeste `#86bbd8`, oliva `#758e4f`, ámbar `#f6ae2d` y naranja `#f26419`. Cambian `design-system/` (tokens, `02-acento.md`, `AccentPicker`), APA-A4 y la tabla de `bv-accent` de la spec 007, el catálogo de `src/domain/accent.ts` y el script anti-parpadeo.

**Decisiones:**
- **Azul por defecto**, el primero de la lista del autor, como antes cian. Es lo que pinta el primer paint sin preferencia guardada.
- **Ids nuevos** (`blue`, `sky`, `olive`, `amber`, `orange`) y nombres Azul, Celeste, Oliva, Ámbar, Naranja. Un id v2 guardado en un dispositivo cae en el default por `parseAccentId`, sin migración: es una preferencia visual.
- **La derivación no cambia.** Los cinco pasan la checklist de «Agregar un acento»: `accent-ink` ≥ 4,5:1 sobre `base`, `surface` y `raised` en los dos temas, y `on-accent` ≥ 4,5:1 sobre el relleno. Los márgenes más finos son el oliva en claro (4,51:1 sobre `raised`) y el azul en oscuro (4,54:1).
- **`on-accent` deja de ser siempre tinta oscura.** El azul es el primer acento oscuro y pide tinta blanca (6,23:1 en claro, 4,99:1 en oscuro). El cálculo ya elegía la tinta de más contraste. El test que fijaba `#0a0a0a` para los cinco ahora compara contra la tabla.

**Desvíos:** ninguno respecto de la regla de derivación. La tabla de `02-acento.md` sigue siendo la salida exacta de `deriveAccent` (lo verifica `accent.test.ts`).

## 2026-12-14 · `TEST-3` — E2E y trazabilidad de la v2

**Autor:** Claude Opus 5.5 (specs E2E y verificación) · **Estado:** completado en la rama `chore/fundaciones` (PR #5, borrador).

La E2E cubre lo nuevo de la v2 contra el build de producción y los emuladores. Cubre buscar y ordenar la Home, y estimar el RM y guardarlo. También que el profe borre un ejercicio con marcas y el atleta lo conserve. La precarga del catálogo y el aviso de instalación en iPhone ya habían entrado antes.

**Decisiones:**
- **El huérfano corre en un proyecto propio (`catalog-changes`), después de Pixel 7 e iPhone.** Escribe en el catálogo compartido: un ítem de más, aunque viva segundos, rompería el «11 sin RM» de los specs que corren en paralelo. Corre en un solo dispositivo; el comportamiento no depende del viewport.
- **El profe se simula con `Bearer owner` del emulador** (alta y borrado lógico por REST), igual que el setup marca `admins/{uid}`. Las pantallas del profe ya tienen tests de componente (`FE-13`). El borrado real está cubierto por reglas e integración. Al final, el spec deja el ítem borrado aunque falle antes.
- **`registerRm` pasa a helpers**: buscar/ordenar y el huérfano cargan marcas igual que el camino crítico.

**Desvíos:** los comentarios del arreglo de `FE-16` decían «WebKit». El proyecto `iphone` es Chromium con UA de iPhone (decisión 5 de `TEST-1`): se corrigieron.

**Tests:** 5 E2E nuevos por dispositivo. Son 2 de Home (EJE-A23–A25), 1 de estimación (EST-A1, A3–A6) y 1 de instalación (APA-A12, solo iPhone), más 1 de huérfano (CAT-A12, A14, A15). Con eso: 17 pasan y 1 se saltea, dos corridas seguidas sin fallas. El primer intento falló por un locator ambiguo del test (el comentario aparece en la base y en el historial), no por la app.

**Deuda:**
- «Eliminar» del huérfano (CAT-A16) y el modo avión del huérfano siguen solo con tests de componente e integración.

---

## 2026-12-14 · `FE-17` — Aviso de versión nueva con progreso

**Autor:** Claude Opus 5.5 (implementación, tests y verificación con `vite preview`) · **Estado:** completado en la rama `chore/fundaciones` (PR #5, borrador).

La app ya no se actualiza sola. Cuando hay una versión nueva, sale una barra abajo con «Ahora no» y «Actualizar». «Actualizar» llena una barra de progreso, recarga y, al volver, confirma «App actualizada.» si la versión cambió de verdad. Es un port de bv-bahia-archers-league.

**Decisiones:**
- **`workbox-window` 7.4.1 como dependencia.** El módulo virtual `virtual:pwa-register/react` la importa, y pnpm no la resuelve desde la raíz aunque venga con `vite-plugin-pwa`. Es la misma versión del lockfile, justificada en el plan 007.
- **`injectRegister: false`.** Registra la app con `useRegisterSW`, así que el script aparte sobraba. El SW de la build sigue trayendo `skipWaiting`, pero solo dentro del manejador del mensaje `SKIP_WAITING`, que manda «Actualizar».
- **La barra va montada en `App`, fuera del router.** La versión nueva se ofrece en cualquier pantalla, también en el login.
- **El CTA de la Home sube lo que mide la barra.** `UpdateNotice` publica su alto en `--bv-update-bar`, en la raíz, con un ResizeObserver. El CTA y el `padding-bottom` del body lo suman. Se eligió sobre un z-index porque así no se tapa nada, ni el CTA ni el final de las pantallas.
- **«Ahora no» y «Actualizar» del mismo ancho, con el primario en «Actualizar».** Es lo que hacía la referencia.
- **Se sacó `setProgress(0)` al actualizar.** Una vez pedida, la actualización no vuelve a la oferta: era código muerto, y lo delató una mutación.

**Desvíos:**
- Plan 007: la decisión 3 queda enmendada (`prompt`, sin `skipWaiting` ni `clientsClaim`, recarga solo con «Actualizar») y suma la dependencia.
- La barra no tiene componente en `design-system/`: se armó en `app.css` con tokens (`surface`, `line-strong`, `raised`, relleno en `accent`).

**Hallazgo durante la tarea:** la E2E de iPhone fallaba desde FE-16. Con UA de iPhone (el proyecto corre en Chromium), «Instalá la app» se abre al entrar (es lo que pide APA-A12) y deja la página inerte. Se arregló en un commit aparte (`a2f3db2`), ya pusheado:
- Un fixture de E2E arranca el aviso silenciado.
- `install.spec.ts` lo prueba en iPhone: sale con los pasos, sin «Instalar», y «Ahora no» lo silencia tras recargar.

En la verificación de FE-16 había faltado correr la E2E.

**Tests:** 29 nuevos, 1307 en el gate:
- 12 de `updateProgress`: curva en 0, 100, 1250, 2499 y 2500 ms; monotonía; huella; marca que se consume; sin almacenamiento.
- 7 de `UpdateNotice`: texto literal por fase, orden de botones, sin robar el foco, progressbar, porcentaje `aria-hidden`, `scaleX` y offset del CTA.
- 9 de `UpdateRegistration`: oferta; nunca sola; «Ahora no» que aguanta un aviso nuevo del SW; recarga pedida una sola vez aunque se pasen los 2,5 s; fallo a los 8 s y «Reintentar»; confirmación de 5 s solo con otra huella.
- 1 de `App`: cableado.
- `pwaOptions` enmendado.

Se vieron fallar contra stubs, salvo los de «no muestra nada» (el stub ya no mostraba nada) y el del offset, escrito después. A esos los validan las mutaciones.

Mutaciones: 27 de 28 detectadas. La sobreviviente (`>=` por `>` a los 2500 ms) es equivalente. Al principio sobrevivían tres más: el `clearInterval`, el `dismissed` y el `setProgress(0)` muerto.

**Verificación:** `vite preview` contra emuladores, a 360 px en oscuro. Build 1 controlando la página; build 2, `reg.update()`, oferta sin robar el foco, «Actualizar», progreso, recarga y «App actualizada.» con la huella nueva. La marca se consumió y la barra se fue a los 5 s. Con la build 3 se repitió el ciclo y se capturó el progreso al 85 %. En dev, con sesión, el CTA y el body siguen a `--bv-update-bar`.

**Deuda:**
- Probar la actualización en un celular con la app instalada (standalone) 👤: `REL-2`.

---

## 2026-12-14 · `FE-16` — Aviso para instalar la app al entrar

**Autor:** Claude Opus 5.5 (implementación, tests y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones` (PR #5, borrador). Falta probarlo en celulares reales 👤.

Al entrar con sesión, si la app se puede instalar y no se silenció, se abre «Instalá la app». Con prompt nativo ofrece «Ahora no» e «Instalar». En iPhone/iPad muestra los pasos de APA-A8. Cualquier cierre lo silencia 7 días, y sale como mucho una vez por carga de la app.

**Decisiones:**
- **La sesión es la carga de la página, en memoria.** Salir y volver a entrar sin recargar no lo reabre. El flag cubre el caso en que el almacenamiento falla y el silencio no se guarda.
- **Un instante inválido o en el futuro no silencia.** 007 tech dice «inválido → no silenciado». Un valor futuro (reloj que volvió atrás) también cuenta como inválido: si no, apagaría el aviso hasta que el reloj lo alcance. Solo se acepta un entero en texto: decimales o espacios cuentan como inválidos.
- **«Instalar» silencia antes de abrir el diálogo nativo.** Así, si el usuario lo descarta ahí, el aviso no vuelve en 7 días; el botón del header (APA-A7) sigue para cuando quiera.
- **Descartar el aviso no gasta el prompt.** El botón del header sigue sirviendo. Si el prompt desaparece con el aviso abierto (se instaló por otro lado), el aviso se cierra sin silenciar.
- **En iPhone el aviso no lleva botón «Instalar»:** los pasos y «Ahora no». Los pasos pasaron a `IosInstallSteps`, compartido con la ayuda del header, para que el texto literal viva en un solo lugar.

**Desvíos:** la tabla de preferencias de 007 tech suma `bv-install-dismissed`.

**Tests:** 30 nuevos. En lib, la tabla de 4 estados y el silencio (6 días sí, 7 justos no, 8 no, inválido, futuro, decimales). En componente: prompt que llega tarde, «Instalar», «Ahora no», Cerrar y Escape, foco inicial, iOS, instalada, sin instalación, silencio, una vez por sesión, y prompt que se va con el aviso abierto. El tracer se vio fallar contra un stub. El resto de los tests de componente se escribió con la implementación ya hecha: su valor lo prueban las mutaciones, 19 detectadas. Una sobrevivía al principio: cambiar el regex por `Number.isNaN`. La cerraron los casos de decimales y espacios. Verificado en navegador a 360 claro y 320 oscuro con un `beforeinstallprompt` sintético: abre, «Instalar» llama al prompt y oculta el botón del header, y al recargar queda silenciado.

**Deuda:**
- Prueba en Android (prompt real) e iOS (pasos) en celulares 👤: `REL-2`.

---

## 2026-12-14 · `FE-15` — Gráfico de progreso en el detalle

**Autor:** Claude Opus 5.5 (implementación, tests y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones` (PR #5, borrador).

Con 2 marcas o más, el historial muestra un gráfico de línea valor contra fecha en tiempo real. Tocar o mover ← / → elige un punto y muestra su valor, fecha y comentario. Es SVG propio con la geometría en el dominio; sin librerías.

**Decisiones:**
- **Accesibilidad: `figure` con el resumen y `slider` para elegir punto.** El plan decía `role="group"` con `tabIndex`, que Biome rechaza con razón: no es un patrón interactivo. Un `slider` (posición 1..n, `aria-valuetext` con valor y fecha) es lo que hacen las flechas, y el resumen de GRA-A8 va en un `figure` porque un `img` o un slider esconden lo que contienen. Se enmendó la decisión 5 del plan 008.
- **Marcas según la skill `dataviz`.** Línea de 2 px con uniones redondas, puntos de 8 px con anillo de la superficie, guías hairline sólidas, una serie sin leyenda. El acento solo en el punto elegido, más una guía vertical. Los rótulos llevan un halo del color de la superficie para leerse si cruzan la línea.
- **El margen Y es `max(10 % del rango, mínimo / 2)`**, tal como dice 008 tech. Con 80–100 kg manda el mínimo (2,5 por lado), no el 10 %.
- **El mouse elige punto al pasar por encima** (`pointermove` sin botón). Es la capa de hover de `dataviz`; en táctil solo cuenta mientras el dedo está apoyado.

**Desvíos:** `design-system/01-paginas.md` suma el gráfico al ítem 7 del detalle.

**Tests:** 31 nuevos (13 de dominio, 15 de componente, 3 de detalle). El componente se escribió antes de correr su primer test: el rojo inicial fue por import faltante, no por comportamiento, y lo suplieron las mutaciones. 26 mutaciones detectadas; dos sobrevivían (pasarse del borde con →, y la conversión del toque a la escala del SVG) y sumaron su caso. Pasarse del borde rompía el handler sin cambiar nada visible: se detecta escuchando `error` en `window`, porque React lo reporta ahí y no al test. E2E 9/9.

**Verificación en navegador:** 360 px claro y 320 px oscuro con 4 marcas: eje X proporcional, rótulos sin cortes, toque y flechas, anillo de foco, sin scroll horizontal. El scroll vertical con el dedo encima del gráfico (`touch-action: pan-y`) no se pudo probar con toque real en el panel: queda para el teléfono (`REL-2`).

**Deuda:**
- Probar en un teléfono que arrastrar en vertical sobre el gráfico hace scroll (`REL-2`).

---

## 2026-12-14 · `FE-14` — Estimación de RM en el detalle

**Autor:** Claude Opus 5.5 (implementación, tests y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones` (PR #5, borrador).

Card «Estimación de RM» debajo de la calculadora (o del aviso sin RM) y antes del historial, en los ejercicios comunes. «Guardar como RM» abre el formulario de registro de siempre con RM, fecha de hoy y comentario precargados.

**Decisiones:**
- **El panel cerrado se oculta con `hidden`, no se desmonta.** Cerrar y volver a abrir conserva lo tipeado.
- **`.bv-estimate__panel[hidden] { display: none }`.** En el navegador, `.bv-stack` (display: flex) le ganaba al atributo y la sección no se cerraba. jsdom no carga el CSS, así que los tests no lo veían. Lo encontró la verificación en navegador y quedó una guarda en `styles.test.ts`. Se descartó un `[hidden] { display: none !important }` global porque Biome prohíbe `!important`.
- **Chevron: `chevron-right` girado 90° al abrir.** El set no tiene `chevron-down` y no se sumó un ícono al design system por esto. Con movimiento reducido, sin transición.
- **«RM vigente» es el registro más nuevo con kg.** Pasar de no tenerlo a tenerlo cierra la sección; perderlo no la cierra ni la reabre.
- **«Guardar como RM» con el formulario ya abierto lo vuelve a armar** con los valores nuevos (`key` del formulario).
- **El resultado va en `title-lg` mono, sin cortes de línea.** En `title-xl`, «1.320,35 kg» partía en dos a 320 px.

**Desvíos:** `design-system/01-paginas.md` suma la card al detalle (ítem 6), como decidió `DEC-5`.

**Tests:** 20 nuevos (12 de componente, 8 de detalle) más una guarda de CSS, todos vistos fallar primero. EST-A1, A4 y A7 salen de los pendientes (quedan 9). 18 mutaciones detectadas: cuatro sobrevivían al principio y cada una sumó su caso (perder el RM con la sección abierta, el error de repeticiones antes de salir del campo, el aviso de > 1000 sin datos, y «Guardar como RM» con el formulario ya abierto).

**Verificación en navegador:** 360 px claro y 320 px oscuro, contra emuladores. Estimación en vivo, error al salir del campo, aviso de > 1000 con el botón deshabilitado, formulario precargado, guardado con la sección cerrada después, y estado cerrado entre la calculadora y el historial. La sesión del navegador venía de una corrida anterior del emulador (token vencido), así que el guardado quedó «sin sincronizar»: sirvió de prueba sin conexión (EST-A7), pero la sincronización en sí la cubren los tests de emulador.

---

## 2026-12-14 · `DOM-11` — Estimación de RM en el dominio

**Autor:** Claude Opus 5.5 (implementación y tests) · **Estado:** completado en la rama `chore/fundaciones`.

Brzycki puro con validación de los dos campos, estado listo para la UI (resultado, errores y si se puede guardar) y el comentario de "Guardar como RM".

**Decisiones:**
- **`estimateRm` valida y tira `AppError` VALIDATION.** Así "nunca divide por ≤ 0" no depende de quien llama. El denominador se arma en diezmilésimos enteros para que 1 rep dé exactamente el peso.
- **Repeticiones: solo dígitos.** `5.0` y `2,5` dan error aunque valgan un entero: la spec pide entero estricto.
- **Peso > 1000 usa el mismo texto que ≤ 0** ("Ingresá un número mayor a 0"), como fija EST-A3. No se reusa `rmKgSchema` porque ese dice "Valor fuera de rango".
- **Vacío no es error.** Solo da `result: null`; el error aparece con un valor inválido (la UI decide mostrarlo al salir del campo).

**Desvíos:** 010 tech nombraba `formatKg`, que no existe; se usa `formatNumber` (es-AR, hasta 2 decimales) y se corrigió el tech.

**Tests:** 13 de dominio, vistos fallar primero en cada ciclo. Citan EST-A2, A3, A5 y A6, que salieron de los pendientes de trazabilidad (quedan 12). 18 mutaciones detectadas; dos sobrevivían al principio (`Math.floor` y una regex laxa) y se agregaron 100 × 2 = 102,86 y `5.0` inválido.

**Deuda:**
- EST-A2, A3 y A5 ya no figuran como pendientes, pero su parte de UI (placeholders, error al salir del campo, "—", formulario precargado) la cubren los tests de componente de `FE-14`.

---

## 2026-12-14 · `SEC-2` — Revisión de seguridad del catálogo

**Autor:** Claude Opus 5.5 (coordinación) y un subagente revisor nuevo · **Estado:** completado en la rama `chore/fundaciones`.

Revisión de seguridad de todo lo del catálogo (`DATA-8` a `FE-13`, `8f26d82^..HEAD`). Sin hallazgos altos ni medios. No hubo que cambiar código.

**Qué se revisó:**
- **`admins/{uid}`:** solo `get` del propio; `list` y toda escritura negadas. Nadie se hace admin desde el cliente ni enumera admins; ser admin no da acceso a `users/{otro}`.
- **`catalog/{id}`:** lee solo quien tiene sesión; crea y edita solo el admin; `exactly(...)` con los límites de `limits.ts`, `request.time` en las fechas, `deleted: false` al crear y sin `delete` (reglas separadas, no `allow write`).
- **`users/{uid}/exercises`:** todo atado a `signedInAs(uid)`; el vínculo exige `exists()` del ítem; vínculo → propio sí, propio → vínculo no; un `set` sobre uno existente cuenta como update y no saltea la validación.
- **Cliente:** sin `dangerouslySetInnerHTML`, `innerHTML` ni `eval`; ninguna URL armada con datos del catálogo; `isAdmin` y `roleKnown` solo deciden qué se muestra.
- **Aikido** (`aikido_scan_paths`): 0 hallazgos SAST y de secretos en 18 archivos (reglas, adaptadores, sesión, pantallas y dominio del catálogo).

**Decisiones:**
- **Se acepta crear un vínculo a un ítem ya borrado por el profe.** `exists()` no mira `deleted`; solo afecta los datos del propio atleta (aparece como huérfano) y no expone nada que no sea legible. Chequear `deleted` costaría un `get()` en vez de `exists()` sin ganar seguridad.

**Deuda:**
- El análisis IaC de Aikido no corrió: falta el binario de Checkov en la instalación local del MCP. Las reglas de Firestore no son IaC que Checkov analice, así que no cambia el resultado; reinstalar si se quiere el análisis completo.

---

## 2026-12-14 · `FE-13` — Las pantallas del profe

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, commit `fb6817c`.

El profe crea ejercicios en el catálogo, los renombra, cambia modo y observación, y los borra para todos desde el detalle o desde editar. Sus marcas las registra como cualquier atleta.

**Decisiones:**
- **«Nuevo ejercicio» del profe es otra pantalla dentro de la misma ruta**, con campos compartidos (nombre, gimnástico, observación) extraídos; elegirla es `isAdmin`. El repositorio recorta y valida, como en el alta propia.
- **Editar del profe reusa las cards con el guardado inyectado**: nombre y metadatos van a `catalog.update`; la card de metadatos se titula «Observación» porque no tiene «Genera dolor». No muestra el historial: sus marcas se manejan desde el detalle, como las de cualquier atleta en uno del catálogo (`FE-12`).
- **La zona de peligro y la confirmación del profe usan el mismo texto de CAT-A5**; el título suma «para todos».
- **Un huérfano del profe se trata como el de cualquiera**: aviso, Conservar/Eliminar y sin editar. Ya no está en el catálogo, así que no hay nada que editar para todos.
- **La sesión suma `roleKnown`.** En el navegador, el profe que entraba directo a `/exercises/:id/edit` rebotaba al detalle: el rol llegaba después que el ejercicio y la página decidía con el `false` provisorio. Ahora `/edit` de uno del catálogo muestra el esqueleto hasta saber el rol. Un rol que falla cuenta como sabido (atleta), así que sin señal no queda esperando. Se descartó que `isAdmin` fuera `boolean | null`: cambiaba todas las pantallas que solo quieren el `false` provisorio.

**Tests:** alta del profe (variante, guardado en el catálogo, sin señal, error de nombre) y CAT-A1 (el atleta no la ve); editar del profe (nombre, metadatos sin dolor, sin historial, borrar para todos, entrada directa por URL esperando el rol, huérfano propio → detalle); detalle del profe (editar y borrar para todos, marcas propias, huérfano); sesión (`roleKnown` falso hasta saber, verdadero aunque falle). Se vieron fallar todos antes de implementar. Mutaciones: 14 detectadas; dejar de chequear `roleKnown` al corregir la sesión es equivalente (`isAdmin` provisorio nunca es `true` sin rol sabido).

**Verificación:** profe y atleta en dos orígenes contra emuladores: alta de Muscle-up gimnástico con observación, el atleta lo ve; renombrar desde `/edit` entrando por URL llega en vivo al atleta; borrar desde la zona de peligro lo saca de las dos listas; el atleta en `/exercises/new` ve el alta propia y en `/edit` de uno del catálogo termina en el detalle. 320 y 360 px, claro y oscuro.

**Deuda:**
- `/exercises/new` no espera el rol: el profe que recarga justo ahí ve un instante el alta de atleta y cambia al llegar el rol (si tipeó algo, se pierde). No se bloquea porque sin señal el rol puede tardar y el atleta no tiene que esperar. En el navegador pasó una vez con una recarga inmediata después del login. Revisar en `SEC-2`/`TEST-3` si molesta.

---

## 2026-12-14 · `FE-12` — El atleta usa los ejercicios del profe

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, commit `1b49b55`.

La Home y el detalle muestran los ejercicios del catálogo como propios del atleta, salvo que no se editan ni se eliminan. Uno sin marcas invita a registrar el RM; uno que el profe borró avisa y deja conservarlo o eliminarlo.

**Decisiones:**
- **Las marcas de un ejercicio del catálogo se editan y borran desde el historial del detalle.** CAT-A9 pide editarlas como en la spec 004, pero eso vive en `/edit`, que CAT-A11 manda al detalle. Cada fila del historial de uno del catálogo suma lápiz y tacho al costado (sin anidar botones), con los textos de REG-A11..A13 y sin el bloqueo del único registro (CAT-A10). Los propios quedan como estaban. Se descartó abrir `/edit` solo con el historial: contradice CAT-A11 y el plan no agrega rutas. Anotado en `009 spec` (CAT-A9) y en `design-system/01-paginas.md`.
- **El redirect de `/edit` aplica a cualquier cuenta por ahora.** El plan 009 lo pide «sin `isAdmin`»; las pantallas del profe llegan en `FE-13`, que abre la condición.
- **La lógica de editar y borrar registros sale a `useEntryEditor`**, compartida por «Editar ejercicio» y el detalle; `protectLast` decide si rige REG-A14.
- **Tras borrar la última marca de uno del catálogo, el foco va a «Registrar RM»**: el historial desaparece y su encabezado ya no existe.
- **Sin marcas, el botón dice «Registrar RM»** («Registrar marca») como pide CAT-A8; con marcas vuelve a «Registrar nuevo RM».
- **El aviso del huérfano va en una card con «Conservar» (secundario) y «Eliminar» (danger)** mitad y mitad; la confirmación de «Eliminar» reusa la de EJE-A18 con el texto de CAT-A16.

**Tests:** fila (huérfano, catálogo sin marcas), Home (CAT-A7 con buscador, A13, A14 con el cambio en vivo), detalle (CAT-A8 común y gimnástico, A9 primera marca y edición en el lugar, A10 con foco, A11, base elegible en filas con acciones, A14, A15, A16 y cancelar) y editar (CAT-A11 para catálogo y huérfano). Se vieron fallar los 10 del detalle, el de la fila y los 2 del redirect. Mutaciones: 11, todas detectadas.

**Verificación:** profe y atleta en dos orígenes contra emuladores; el profe precargó los 11 al entrar; renombrar, observación y borrado (hechos por REST como dueño, hasta `FE-13`) llegaron en vivo al atleta; Thruster sin marcas desapareció; Snatch con marcas quedó huérfano, «Conservar» lo hizo propio; Clean huérfano se eliminó y volvió a la Home. 320 y 360 px, claro y oscuro, sin errores de consola.

**Deuda:**
- La sección de estimación abierta que CAT-A8 menciona para el detalle sin marcas es de la spec 010 (`DOM-11`/`FE-14`).
- Borrar la última marca de un huérfano lo saca de la lista; el detalle abierto muestra «No encontramos ese ejercicio» en vez de volver a la Home. Caso raro; queda para `TEST-3` si molesta.

---

## 2026-12-14 · `DATA-11` — Cuenta nueva sin ejercicios; el profe precarga el catálogo

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, commit `3a5a5d6`.

Una cuenta nueva crea solo su perfil y ve el catálogo. La sesión sabe si la cuenta es del profe y, la primera vez que entra, carga los 11 ejercicios base en el catálogo (CAT-A2).

**Decisiones:**
- **`ensureSeeded(uid, alias, today)` conserva la firma** que fija `009 tech` §2, aunque `today` ya no se usa: cambiarla tocaba cuatro specs sin ganar nada. Queda como `_today`.
- **`defaultSeed` y `DEFAULT_RM_KG` se borran.** El catálogo se precarga desde `DEFAULT_EXERCISES` (sin marcas); el plan decía que `defaultSeed` «alimentaba» al catálogo, pero sus registros de 20 kg ya no tienen destino.
- **El rol se pregunta una vez por login y se guarda por uid** (en un ref de la sesión); al salir se olvida. Así un refresh no repite la consulta ni la precarga, y el profe que entró sin señal la completa en el próximo login (`009 tasks` edge 1).
- **Si `isAdmin` llega tarde, la sesión entra con `false` y se corrige al llegar**, igual que el alias provisorio. No espera al rol para entrar: con señal mala, el profe usa la app como atleta un momento.

**Tests:** contrato: EJE-A1 v2 (perfil sin ejercicios; una cuenta nueva ve el catálogo), EJE-A2 v2 (un solo perfil con dos llamadas en paralelo), `deleteAllData` con propios, vínculos y registros (el catálogo queda). Integración de la cuenta reescrita sin la precarga de 11. Sesión: 8 casos (atleta, profe con CAT-A2 contra el fake, una sola precarga por login, rol lento, precarga que falla, rol que rechaza, cambio de cuenta, profe sin señal que reloguea). Se vieron fallar los 4 del contrato y los 7 de la sesión. Mutaciones de la sesión: 6 detectadas; no olvidar el rol al salir sobrevivió al principio y sumó el caso del relogin.

**Deuda:**
- Con DATA-11 un profe que entra carga el catálogo y todos lo ven en la Home, pero el detalle de un ejercicio del catálogo sin marcas todavía no está preparado (`FE-12`). No llega a producción hasta `REL-2`.

---

## 2026-12-14 · `DATA-10` — La lista del atleta suma el catálogo del profe

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, commit `1d80910`.

`ExercisesRepository` ya devuelve los ejercicios del catálogo junto con los propios, con `source` y `orphaned`, y sabe registrar marcas en uno del catálogo (creando el vínculo), borrar la última, conservar un huérfano y negarse a renombrar o editar uno del profe. La UI todavía no lo aprovecha (`FE-12`).

**Decisiones:**
- **La fusión es una función pura de dominio, `mergeExercises`.** La usan el adaptador y el fake: las reglas de huérfanos (CAT-A13, A14) quedan en un solo lugar y se prueban sin emulador.
- **Las lecturas previas a escribir son consultas por `documentId()`, no `getDoc`.** Para saber si un id es propio o del catálogo hay que leer el vínculo, que puede no existir; sin señal `getDoc` rechaza un documento que nunca estuvo en la caché, y la consulta responde vacía desde la caché. Una mutación lo confirmó: con `getDoc`, registrar sin red en uno del catálogo falla.
- **`keepOrphan` solo sobre un huérfano de verdad** (vínculo existente y ítem borrado); si no, `ERROR`. Convertir uno del catálogo vigente dejaría dos filas con el mismo id.
- **`toExerciseListItem` del adaptador desaparece:** la lista la arma `mergeExercises`.

**Desvíos:**
- **`rename`/`updateMeta` ahora leen antes de escribir** (para decidir `CATALOG_READ_ONLY`). Siguen andando sin señal por la consulta a la caché. Efecto: renombrar un id inexistente rechaza con `ERROR` antes de escribir en vez de fallar en `synced`; el test de `SYNC_FAILED` pasa a escribir en la cuenta de otro.

**Tests:** 13 casos nuevos en el contrato compartido (fusión, cambio del profe, detalle sin marcas, registrar/editar/borrar, borrar el único, gimnástico, borrado sin y con marcas, huérfano que pierde su última marca, `keepOrphan` y su rechazo, `CATALOG_READ_ONLY`, `remove` sin tocar el catálogo) + 5 de `mergeExercises` + `toCatalogDetail`; integración: primer registro sin red (CAT-A9), Conservar sin red y lista abierta que ve el cambio del profe (CAT-A12). Se vieron fallar 11 contra el adaptador viejo. Mutaciones: 3 en dominio, 5 en el fake y 6 en el adaptador, todas detectadas; la de no borrar el vínculo sin marcas sobrevivió al principio y agregó el caso del huérfano.

**Infra de tests:**
- **Los tests de reglas vacían el emulador al terminar.** Sembraban `catalog/back-sq` en el mismo proyecto demo y, según el orden de archivos, ese ítem aparecía en la lista de los tests de integración (fallos intermitentes a los 4 s).
- **`clearFirestore` (helper compartido `tests/integration/emulatorAdmin.ts`) cierra el cliente antes de vaciar.** En el orden inverso, el borrado le llegaba con los streams abiertos y el SDK fallaba con `INTERNAL ASSERTION c050`, colgando el resto del archivo. `waitForPendingWrites` antes de cerrar lo empeoraba (c050 siempre).
- **`nextEmission` dice cuántas emisiones vio y cuál fue la última** cuando vence: así se encontró la fuga del catálogo.

**Deuda:**
- La precarga concurrente del catálogo entre **dos dispositivos** se prueba solo con dos llamadas del mismo cliente; un test con dos instancias de Firebase queda para `TEST-3`.

---

## 2026-12-13 · `DATA-9` — Repositorio del catálogo y rol de admin

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, commit `c94618b`.

Existe el puerto del catálogo del profe con su adaptador Firebase y su fake, y la sesión puede preguntar si la cuenta es admin. Todavía nadie lo usa desde la UI (`FE-12`, `FE-13`).

**Decisiones:**
- **Nombres del puerto cortos: `watch`, `create`, `update`, `remove`, `ensureSeeded`.** El plan decía `watchCatalog`, `softDelete`, `ensureCatalogSeeded`; dentro de `CatalogRepository` el prefijo sobra y `remove` sigue la convención de `ExercisesRepository`. El borrado es lógico igual (`deleted: true`).
- **`watch` devuelve también los borrados.** Lo dice la tech 009 y hace falta para resolver huérfanos; filtrar es trabajo de `DATA-10`, que fusiona catálogo y vínculos.
- **Ids de la precarga = `slugify(nombre)`** (`back-sq`…). Son estables y permiten que la precarga sea idempotente mirando un solo documento marcador.
- **`isAdmin` lee `admins/{uid}` con `getDoc` y devuelve `false` ante cualquier error.** Offline, Firestore responde desde la caché si ya lo leyó; si no, `false`: el peor caso es que el profe no vea la pantalla de catálogo sin red, nunca que un atleta la vea.
- **`written` y `mapped` salen a `src/data/firebase/writes.ts`.** Los usan los dos repositorios; duplicarlos era invitar a que diverjan.

**Desvíos:**
- **La precarga concurrente no reintenta: falla y se resuelve releyendo.** La tech decía que la segunda transacción «reintenta y ve el documento». En el emulador, la que pierde escribe sobre documentos que ya existen, la regla lo evalúa como `update` (con `createdAt` distinto) y lo niega con `permission-denied`, que el SDK no reintenta. El adaptador, ante error, relee el marcador y devuelve `existing` si está. Tech 009 actualizada.

**Tests:** contrato compartido `runCatalogContract` (precarga 11 con ids slug, idempotente, concurrente → `created` + `existing`, alta ordenada, alta inválida → `VALIDATION` sin escribir, `update` parcial, borrado lógico, `isAdmin`) contra fake y emulador; en el emulador además atleta no admin, escritura de atleta rechazada (`SYNC_FAILED`, CAT-A17) y alta del admin offline con `value` inmediato y `synced` al volver. Se vio fallar primero la precarga concurrente (`permission-denied`). Mutaciones: 4 en el fake y 2 en el adaptador detectadas; sacar el chequeo del marcador **dentro** de la transacción sobrevive y es equivalente (la segunda precarga cae al camino de error y devuelve `existing` igual), se deja porque evita una escritura rechazada.

**Deuda:**
- Ningún test cita CAT-A2 todavía: la precarga del catálogo al entrar el admin se engancha en `DATA-11`/`FE-13`.

---

## 2026-12-13 · `DATA-8` — Reglas del catálogo del profe

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, commit `8f26d82`.

Las Security Rules ya conocen al admin (`admins/{uid}`), el catálogo (`catalog/{id}`) y los dos tipos de ejercicio del atleta: propio (`source: 'own'`) y vínculo al catálogo (`source: 'catalog'`, mismo id, solo `current` y fechas). El perfil nuevo lleva `schemaVersion: 2`.

**Decisiones:**
- **El adaptador cambia ya, no en DATA-10.** Con R4' y R3', lo que escribía la app (sin `source`, `schemaVersion: 1`) quedaba rechazado y los tests de integración se rompían. Para mantener el gate, alta y precarga escriben ahora `source: 'own'` y `schemaVersion: 2`. La precarga sigue en la cuenta del atleta hasta `DATA-11`.
- **`exists()` solo en dos lugares:** la creación de un vínculo y las escrituras del catálogo (`isAdmin()`). Las lecturas de la Home no pagan lecturas extra.
- **`update` permite vínculo → propio (Conservar) y niega propio → vínculo.** El destino propio se valida con la forma completa del propio, así que «Conservar» tiene que mandar nombre, modo, observación y dolor en la misma escritura.
- **Un solo `validName` para propios y catálogo.** Sigue con 60 literal, porque las reglas no importan `limits.ts`. Los tests sí importan `LIMITS`, así que si un número cambia de un solo lado, el gate falla.
- **Sin campo de autor en el catálogo.** Hay un solo rol con escritura (009 tech §4).

**Desvíos:** el plan nombraba `src/domain/limits.ts` y `models.ts`, pero no hizo falta tocarlos: los límites del catálogo son los mismos del ejercicio, y los modelos nuevos llegan con los puertos (`DATA-9`).

**Tests:** 40 de reglas nuevos o actualizados (1074 en verde). 28 fallaron primero contra las reglas viejas. Se probaron 6 mutaciones y todas se detectaron: sacar `exists()` del vínculo, permitir `delete` en el catálogo, `isAdmin()` siempre verdadero, permitir propio → vínculo, permitir alta con `deleted: true` y dejar `admins` legible para cualquiera. El test de integración de la precarga ahora verifica `schemaVersion: 2` y `source: 'own'`.

**Deuda:**
- Los datos de producción de la v1 no tienen `source` y no pasarían R4' al modificarse. Se resuelve con el borrado de `REL-2`, que es del autor.

---

## 2026-12-13 · `FE-11` — Buscar y ordenar en la Home

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

La Home tiene un buscador que filtra al tipear y un botón «Ordenar: {criterio}». El botón abre «Ordenar por» con Nombre, Carga y Última actualización, y la elección se recuerda.

**Decisiones:**
- **El menú es el `Modal` del design system, no un popover de menú.** La guía de menús (modern-web-guidance `menu`) pide `focusgroup` y `commandfor`, que todavía no tienen soporte amplio y exigen fallbacks de teclado. El `<dialog>` ya está probado, cierra con Escape y con un toque afuera, devuelve el foco y en el teléfono abre como hoja inferior, al alcance del pulgar. Cumple EJE-A24 sin código nuevo de foco.
- **Las opciones reusan `.bv-hrow`.** La elegida tiene borde de acento y fondo `accent-soft`, igual que el historial y los % (UI-6). Son botones con `aria-pressed`, no radios: con radios las flechas cambiarían el orden y cerrarían la hoja al navegar.
- **El estado sin coincidencias reusa `.bv-empty`**, sin ícono.
- **El botón dentro del campo se llama «Borrar búsqueda».** «Limpiar búsqueda» queda para el estado vacío, como dice la spec, así un lector de pantalla no oye dos controles con el mismo nombre.
- **Sin ícono de lupa.** No está en el set del design system, y sumarlo sería un cambio del canónico. La X nativa de `type="search"` se oculta para que no aparezca junto a la propia.
- **Sin buscador cuando no hay ejercicios.** Ahí manda el estado vacío de EJE-A7.
- **Fila con wrap, igual que UI-5.** El campo no baja de 7,5rem y el botón no crece. A 320 px, «Ordenar: Nombre» entra junto al campo (126 + 154 px). «Ordenar: Última actualización» baja a otra línea con su ancho propio.

**Corrección de paso:** la tabla de preferencias de 007 tech §1 todavía decía `bv-round` = `exact | 1.25 | 2.5 | 5`, algo que DOM-9 tendría que haber actualizado. Ahora dice `exact | approx` y suma `bv-sort`.

**Tests:** 11 de componente nuevos (1034 en verde). Los 10 de búsqueda y orden fallaron primero porque no había campo ni botón. El de «sin ejercicios no hay buscador» es una guarda. Escape y la devolución del foco son del `<dialog>` nativo, que jsdom simula a medias: se probaron con `pressEscape` en el test y con el teclado real en el navegador. También se verificó a 320 y 360 px, en claro y oscuro: botón de borrar de 44×44, opciones de 49 px de alto, sin scroll horizontal.

---

## 2026-12-13 · `DOM-10` — Buscar y ordenar la lista, en el dominio

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

Funciones puras para la Home: buscar por parte del nombre y ordenar por nombre, carga o última actualización. La preferencia de orden se lee con fallback a nombre. La UI llega en `FE-11`.

**Decisiones:**
- **Se ordena por la marca que muestra la fila.** Un gimnástico se ordena por reps aunque tenga kg de antes, y uno común por kg. Es la misma regla de `ExerciseRow`: el orden coincide con lo que se ve. La spec no cubría el caso de un ejercicio que cambió de modo (el modo solo cambia la vista).
- **La ñ cuenta como n en la búsqueda.** `normalize('NFD')` quita la virgulilla, así que «nandu» encuentra «Ñandú». Se acepta: es lo que se espera de «sin acentos», y en nombres de ejercicios no genera ambigüedad.
- **Los tests de dominio no citan EJE-A23/A24.** Siguen pendientes de `FE-11` en `PENDING_CRITERIA`, y el gate de trazabilidad rechaza un pendiente que ya se cita. Se cierran con los tests de componente, que son los que prueban el criterio entero (campo, menú, preferencia recordada).

**Tests:** 18 nuevos (1023 en verde). Todos fallaron primero porque las funciones no existían. Se probaron 5 mutaciones y todas se detectaron: sacar el grupo kg/reps, invertir la fecha, mandar los «sin marca» adelante, no partir del orden por nombre e ignorar el modo gimnástico. La primera mutación sobrevivía con los datos iniciales: se agregó un ejercicio de 15 kg contra uno de 20 reps para detectarla.

---

## 2026-12-13 · `FE-10` — Sin imágenes de técnica

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

El detalle ya no muestra «Ver técnica del ejercicio». Se fueron el modal, el mapa de nombres a imágenes y las diez WebP.

**Decisiones:**
- **EJE-A21 queda tachado en la spec, no borrado.** El número no se reusa. La línea ya no tiene el formato `**EJE-An**`, así que el gate de trazabilidad no la cuenta.
- **`webp` sale del precache.** No quedó ninguna imagen de ese tipo. Si vuelve alguna, hay que volver a sumarla al patrón (006 tech §4).
- **El ícono `image` y `Modal` se quedan.** `image` es parte del set del design system, y `Icons.test` compara el set contra los SVG de referencia. `Modal` lo siguen usando la confirmación, la cuenta y la instalación.
- **Las WebP del design system (`design-system/assets/Exercises/`) no se tocan.** Son material del canónico, no del bundle. En `01-paginas.md` el modal de técnica quedó marcado como retirado.

**Números:** el precache baja de 26 a 16 entradas y de 1315,18 a 1252,76 KiB (−62,4 KiB). El JS principal baja de 1147,53 a 1145,96 kB.

**Tests:** 1005 en verde. Antes eran 1031: se fueron los del mapa de imágenes y los del modal de técnica. Hay uno nuevo: un ejercicio que tenía imagen en la v1 (Back SQ) ya no ofrece botón ni imagen. Falló primero, cuando el botón todavía estaba. El test del precache también cambió: ahora el patrón va sin `webp`. Se revisó en el navegador: en el detalle solo quedan Editar y Eliminar.

---

## 2026-12-13 · `UI-7` — Dial de 200 px

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

El disco de carga pasa de 240 a 200 px. Así entra más grilla de porcentajes en la primera pantalla.

**Decisiones:**
- **Cambia un token, no la geometría.** Solo cambia `--size-dial`. El SVG sigue con `viewBox` de 240, así que radios y arco escalan solos. Las letras del centro no cambian de tamaño: la cifra sigue en 48 px.
- **El skeleton queda igual.** El del detalle muestra título y card de base, no el dial, así que no había nada que achicar. El plan lo nombraba de más.

**Cambio del design system:** `tokens.css` (`--size-dial: 200px`), README y api de `LoadDial`, y api de tokens. Además, 005 tech §4 dice ahora «mostrado a 200 px». Se corrió `pnpm sync:ds`.

**Tests:** 1031 en verde (+1). El test del token falló primero, con 240 px, y pasó con 200 px. La verificación de legibilidad fue en el navegador a 320 px con el peor texto posible: «200 % de 999,75 kg», «1999,5» y «exacto: 1999,25 kg» entran enteros dentro del disco, en claro y oscuro.

---

## 2026-12-13 · `UI-6` — Botones de porcentaje sin marca de nivel

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

Las celdas de porcentaje ya no llevan la línea de color de abajo. La celda elegida se ve como el registro elegido del historial: borde de acento y fondo `accent-soft`.

**Decisiones:**
- **El nivel queda solo en el dial y en `LoadScale`.** La línea de abajo usaba la escala `load-*` junto a la celda con relleno de acento, y se mezclaban. Sin la línea, la celda tampoco necesita `position: relative` ni `overflow: hidden`.
- **El texto de la celda activa no cambia de color.** Antes el relleno de acento obligaba a pasar el texto a `on-accent`. Ahora queda en `ink` y los kg en `ink-muted`, igual que en `.bv-hrow`.
- **El contraste se prueba contra los tokens canónicos.** El test lee `design-system/tokens.css` y mezcla el fondo del tema con el acento al alfa de `accent-soft`, para los 5 acentos y los 2 temas. Así, si alguien sube el alfa, el test falla.

**Desvíos:** `design-system/api/components/PercentGrid.md` dice «@generated, no editar», pero se editó a mano para que coincida con el README. Lo genera el tipo Design System al guardar, fuera del repo. Cuando se vuelva a guardar desde ahí, va a salir del README, que ya está actualizado.

**Cambio del design system:** `bundle.css`, el README y el preview de `PercentGrid`. También se marcaron como retiradas (v2) las menciones a la marca de nivel en `01-paginas.md` y `03-carga.md`. Después se corrió `pnpm sync:ds`.

**Tests:** 1030 en verde (+11). Fallaron primero, por la razón correcta: «sin marca de nivel» (la marca existía) y «regla del bundle» (el relleno era de acento). Los 10 de contraste pasaron de entrada: son una guarda. Se verificó en el navegador a 320 y 360 px, en claro y oscuro. Las celdas miden 91×54 a 320 px y no hay scroll horizontal.

---

## 2026-12-13 · `UI-5` — Redondeo junto al porcentaje personalizado

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

El % personalizado y el redondeo comparten una fila cuando entran. Cuando no, el redondeo baja y ocupa todo el ancho.

**Decisiones:**
- **En celulares chicos no conviene la misma fila, y lo decide la medición.** Con «Exacto» y «Aproximado» literales, el selector mide unos 200 px. A 360 px entraba solo con un input de 83 px: el placeholder «Ej: 72,5» se pisaba con el «%» y el rótulo ocupaba dos líneas. Por eso el campo tiene un mínimo de 7,5rem. Medido: a 320, 360 y 390 px el selector baja; a 412 px (Pixel 7) y con la columna de 448 entran juntos.
- **Alineados abajo cuando comparten fila.** «Porcentaje personalizado» ocupa dos líneas y el input quedaba más bajo que el selector. Con un error visible bajo el campo, el selector se alinea con el error: se acepta porque es un estado de paso.
- **Sin test de componente.** Es solo layout y jsdom no mide anchos. La prueba fue la medición en el navegador a 320, 360, 390 y 412 px, en claro y oscuro.

**Observación** (no es de esta tarea): si los emuladores se reinician con una sesión cacheada, la app sigue «con sesión» y Firestore queda offline con `auth/invalid-refresh-token`. Solo pasa en desarrollo. Habría que ver si en producción pasa algo parecido cuando se revoca un token (`SEC-2`).

**Tests:** 1019 en verde, sin tests nuevos (ver arriba).

---

## 2026-12-13 · `DOM-9` — Redondeo Exacto / Aproximado

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit. Falta la verificación visual, que va con `UI-5`.

El redondeo pasa a tener dos opciones: Exacto y Aproximado (al 0,5 kg más cercano). Aproximado es la opción por defecto. Una preferencia guardada por la v1 (1,25 / 2,5 / 5) se lee como Aproximado.

**Decisiones:**
- **Los rótulos del selector se cambiaron acá y no en `UI-5`.** Sin eso no compila. `UI-5` solo mueve el control junto al % personalizado. La etiqueta pasa de «Redondeo (kg)» a «Redondeo».
- **Se borró la guarda `step != null` de `showExact`.** Una mutación que la sacaba sobrevivió porque era equivalente: en Exacto, el resultado y el exacto son el mismo número. Se actualizó `005 tech` §2.

**Desvíos:** varios tests de la v1 daban por hecho el paso 2,5. Por ejemplo, 80 % de 80 kg daba 65 y ahora da 64; 80 % de 72,5 daba 57,5 y ahora da 58. Se corrigieron al comportamiento nuevo. La E2E del camino crítico pasa de esperar 17,5 a 17 kg: 85 % de 20 kg = 17, que ya es múltiplo de 0,5.

**Tests:** 1019 en verde (+6). Las constantes y los tests de `Calculator` y `useRounding` fallaron primero. Los casos CAL-A9 no se vieron en rojo, porque los dejó en verde el mismo cambio de las constantes. Los cubren las mutaciones, todas detectadas: paso 1, paso 2,5, `floor` en vez de `round` y Exacto por defecto.

**Deuda:** verificación en el navegador a 320 y 360 px → `UI-5`.

---

## 2026-12-13 · `DEC-5` — Specs y enmiendas de la v2

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, sin commit.

Se escribió todo el *qué* y el *cómo* de la Fase 6 antes de codear. Specs nuevas: 009 (catálogo del profe) y 010 (estimación de RM). La 008 (gráfico) sale del backlog con sus dos clarificaciones resueltas. Llevan `plan` y `tasks` la 008 y la 009. Se enmendaron 003, 005, 006 tech, 007, 000 tech y la constitución (v3, Art. IV.2).

**Decisiones** (puntos que `DEC-4` dejó abiertos; si el autor no está de acuerdo, se cambian en la spec antes de la tarea que los implementa):
- **Estimación: peso > 0 y ≤ 1000, repeticiones 1–20.** Más allá de ~10–12 la fórmula de Brzycki pierde precisión y diverge en 37. «Guardar como RM» precarga el comentario «Estimado con {peso} kg × {reps} reps», editable. Si el estimado pasa de 1000 kg, el botón se deshabilita.
- **En un ejercicio del catálogo se puede borrar el único registro** (CAT-A10). El ejercicio sigue existiendo por el catálogo, así que REG-A14 no tiene sentido ahí. Borrar el último registro borra también el vínculo.
- **El aviso de instalación se silencia 7 días** con «Ahora no» y sale como mucho una vez por sesión (APA-A12). El botón «Instalar app» del header queda.
- **Orden «por carga»:** primero los de kg, de mayor a menor; después los gimnásticos por reps; al final los que no tienen marca. «Última actualización» toma la fecha de la marca vigente y no el `updatedAt` del documento, porque renombrar no es progresar.
- **Ids del catálogo base deterministas** (`slugify`), así su precarga es idempotente sin un documento marcador.
- **`Repositories.catalog` es uno solo para toda la app, y `SessionUser` suma `isAdmin`.** `isAdmin` solo decide qué se muestra: autorizan las reglas.
- **Gráfico:** el área táctil es todo el trazado y se elige el punto más cercano, porque los círculos chicos no se aciertan con el pulgar. El acento solo marca el punto seleccionado.
- **El design system no se tocó acá.** Lo cambian `UI-6` y `UI-7` junto con su CSS, para que el canónico nunca diga una cosa y el CSS otra.

**Desvíos:**
- **Trazabilidad con criterios pendientes.** El gate rechazaba cualquier criterio de una spec que no tuviera test, así que las specs nuevas no se podían escribir antes del código. Se sumó `PENDING_CRITERIA` (criterio → tarea). Un pendiente vale solo mientras su tarea siga `[ ]` o `[~]` en este plan y ningún test lo cite. Así, cerrar la tarea sin escribir los tests rompe el gate, y escribirlos obliga a sacar el pendiente. `docs/TRAZABILIDAD.md` los muestra como «pendiente: ID».
- **Criterios enmendados con tests viejos.** EJE-A1, A2, A21, CAL-A3, A5, A9 y APA-A11 ya cambiaron de texto, pero sus tests siguen probando la v1 hasta `DATA-11`, `FE-10`, `UI-6`, `DOM-9`, `UI-5` y `FE-17`. Cada criterio lo marca con «implementa `ID`».

**Tests:** 1013 en verde (+3). `openTasks` y los prefijos `GRA`, `CAT` y `EST` se vieron fallar primero. Dos mutaciones del control de pendientes, las dos detectadas: un pendiente con la tarea cerrada (`DEC-4`) y un pendiente que un test ya cita (`CAL-A1`).

**Deuda:**
- Que el autor confirme las decisiones de arriba antes de `DOM-10`, `DOM-11`, `FE-12` y `FE-16`.
- `README` y CSS de `PercentGrid` y `LoadDial` → `UI-6` y `UI-7`.

---

## 2026-12-13 · `DEC-4` — Decisiones de la v2 (catálogo del profe y mejoras de uso)

**Autor:** Claude Opus 5.5 con el autor · **Estado:** hecho. Plan en `ACTION_PLAN.md`, Fase 6.

El autor pidió: admin que carga ejercicios para todos, quitar imágenes, redondeo Exacto/Aproximado, avisos de instalación y de versión (reutilizando bv-bahia-archers-league), dial de 200 px, gráfico de progreso, buscador y orden en la Home, botones de % sin marca de nivel y seleccionados como el historial, y una estimación de RM.

**Decisiones (con el autor):**
- **Datos de producción: se borran y se empieza limpio.** Los 11 precargados de cada usuario (con 20 kg) chocan con el catálogo; la app recién se lanzó y migrar no compensa.
- **El admin crea siempre en el catálogo.** No tiene ejercicios privados.
- **Estimación de RM con «Guardar como RM»**, que abre el formulario precargado.
- **Gráfico con eje X en tiempo real**; al tocar un punto, valor, fecha y comentario. Resuelve las dos clarificaciones de la spec 008.

**Decisiones (propuestas por Claude, a confirmar en `DEC-5`):**
- **Admin por documento `admins/{uid}`**, creado a mano en la consola. Custom claims pedirían Admin SDK y una credencial de servicio en la máquina (Art. IV.6); el `exists()` cuesta una lectura solo en las escrituras del catálogo.
- **Borrado lógico en el catálogo** (`deleted: true`): con borrado físico, el usuario que tiene datos no tendría de dónde sacar el nombre para «Conservar».
- **El vínculo usuario ↔ ejercicio del catálogo usa el mismo id**, así registrar sin red no necesita leer nada antes.
- **«Aproximado» = 0,5 kg más cercano.** Es la única regla que da los tres ejemplos del autor (19,2 → 19; 21,5 → 21,5; 15,8 → 16).
- **El aviso de versión es la barra inferior de la referencia, no un modal.** Allá se eligió así para no interrumpir a mitad de un recorrido; acá vale lo mismo entre series.

**Desvíos que vienen (se formalizan en `DEC-5`):**
- **APA-A11** («una versión nueva se aplica sola») deja de valer: `registerType` pasa de `autoUpdate` a `prompt`.
- **Constitución Art. IV.2:** el catálogo no tiene dueño por usuario; lo escribe solo el admin y lo lee cualquier cuenta autenticada. Requiere enmienda v3.
- **Design system:** `PercentGrid` pierde la marca de nivel `.bv-pct__tick` y cambia el seleccionado; `LoadDial` pasa de 240 a 200 px.
- **EJE-A21** (imágenes de técnica) se retira.

---

## 2026-12-13 · `REL-1` — Verificación de producción (parte automática)

**Autor:** Claude Opus 5.5 · **Estado:** en curso. Faltan las pruebas en celulares 👤. Fix desplegado en el PR #4 (run 49155735647): Lighthouse 100 · 77 · 100 y el iframe de Auth carga desde `web.app`.

Producción revisada con curl, Lighthouse (chrome-devtools) y una carga con throttling. Resultados y checklist en `specs/000-fundaciones/rel-1.md`.

**Hallazgos:**
- **La CSP bloqueaba el iframe de Auth** (`frame-src`). `authDomain` era `rm-calculator-bv.firebaseapp.com`: lo cargué de `apps:sdkconfig` en INF-3 sin mirar que `inf-5.md` pedía el dominio de la app. Corregido en la variable de repo a `rm-calculator-bv.web.app`. Así, `frame-src 'self'` alcanza y el redirect de Google no depende de almacenamiento de terceros. **Antes del próximo deploy** hay que agregar `https://rm-calculator-bv.web.app/__/auth/handler` al cliente OAuth web 👤; si no, el login con Google falla.
- **`robots.txt` era `index.html`**, por el rewrite de la SPA. Ahora es un archivo estático en `public/`.
- Faltaba `meta description`: sale de `BRAND.tagline`.

**Decisiones:**
- **Presupuesto del bundle: 360 kB gzip** (medido: 341). `bundle-size.mjs` falla en CI si se pasa; verificado bajando el tope a 300 kB, y el script sale con 1.
- **Sin code splitting.** Un chunk diferido que falte offline es peor que la carga inicial. FCP en frío con Slow 4G y CPU 4×: 3,3 s; con service worker, LCP 0,9 s.
- **Source maps públicos**, como se aceptó en SEC-1.
- **`vite.config.ts` sin avisos del loader nativo:** imports con `.ts` y JSON con `with { type: 'json' }`.

**Tests:** 1010, 3 nuevos (`brandHtml.test.ts`), los dos de meta description y `robots.txt` vistos fallar primero.

**Deuda:**
- `FE-9` (nueva): reautenticación con Google por redirect en la PWA instalada. Venía de FE-6, que pedía sumarla antes de REL-1.
- `audit-website` necesita la CLI `squirrel`. No la instalo sin pedido: es un binario externo.
- Lighthouse de las pantallas con sesión: necesita una cuenta de prueba en producción 👤.

---

## 2026-12-13 · `SEC-1` — Revisión contra producción

**Autor:** Claude Opus 5.5 · **Estado:** en curso. Falta el enforcement de App Check.

Reglas y acceso anónimo revisados contra `rm-calculator-bv`, en solo lectura.

**Resultado:**
- **Reglas publicadas = repo.** Las leí con el MCP `firebase`: R1–R5 con 8 `allow` y ninguna regla sobre `{path=**}`. El deploy las publicó desde `firestore.rules` del commit mergeado, sin diferencias con `main`.
- **Acceso sin credenciales, por la API REST de Firestore:** `users/x`, `users/x/exercises`, `users` y `runQuery` sobre el collection group `entries` devuelven `PERMISSION_DENIED`.

**Hallazgo y corrección:**
- **Los scripts de emuladores no fijaban el proyecto.** Para leer las reglas, el MCP tuvo que cambiar el proyecto activo de la CLI a `rm-calculator-bv`. En ese lapso, `pnpm test`, `pnpm test:e2e` o `pnpm emulators` habrían levantado los emuladores con el id real. No llega a tocar producción, porque el cliente fuerza `demo-rm-calculator` y no conecta. Pero contradice el Art. V y deja la protección en un solo lugar.
  - Ahora los tres scripts y el paso de Hosting en CI pasan `--project demo-rm-calculator`.
  - Un test nuevo en `config.test.ts` lo exige; se vio fallar antes de la corrección.
- `firebase use --clear` devolvió el proyecto activo a `demo-rm-calculator`. El MCP no acepta `default` como alias para volver.

**Tests:** 1007, uno nuevo.

**Deuda:**
- ~~Condición de WIF~~: verificada por el autor en Cloud Shell. Es `repository == 'BraianVaylet/rm-calculator' && repository_id == '1493965399' && ref == 'refs/heads/main'`.
- App Check en enforcement (Firestore y luego Authentication) después de una semana de uso. Antes, en la consola de App Check, mirar las solicitudes «verificadas» contra «no verificadas» y las evaluaciones del mes contra el cupo de 10.000.

---

## 2026-12-13 · `INF-4` — Primer deploy a producción

**Autor:** el autor (Cloud Shell y consola); Claude Opus 5.5 cargó el environment y las variables con `gh`, mergeó con confirmación explícita y verificó · **Estado:** completado.

El PR #3 mergeado a `main` corrió gate, E2E y deploy en verde (run 49153678355). Subieron las reglas, compiladas y publicadas en `cloud.firestore`, los índices y 36 archivos de Hosting.

**Verificación en producción** (`rm-calculator-bv.web.app`):
- Las cabeceras de INF-5 están tal cual: CSP, COOP `same-origin-allow-popups`, HSTS, `nosniff` y `no-cache` en el HTML.
- Sin violaciones de CSP en consola. Carga reCAPTCHA Enterprise con la clave del sitio, así que App Check se inicializa.
- Service worker registrado y controlando la página en Chromium (Playwright). En el navegador integrado de la app de escritorio falla con «unknown error when fetching the script», aunque `/sw.js` responde 200: es una limitación de ese navegador, no del deploy.
- El bundle se armó con la config real. Quedan referencias a `127.0.0.1` y `demo-rm-calculator` en código muerto de la rama de emuladores, que no se ejecuta.

**Decisiones:**
- **Cuenta de servicio con 4 roles**: `firebasehosting.admin`, `firebaserules.admin`, `datastore.indexAdmin` y `serviceusage.serviceUsageConsumer`. Alcanzaron para el deploy; no hizo falta `firebase.admin` ni `editor`.
- **Merge sin esperar el CI del PR #3.** Solo cambiaba docs y `.firebaserc`, y el job `deploy` depende del gate y la E2E que corren en `main`. Si algo fallaba, no se desplegaba.

**Deuda:**
- Enforcement de App Check en Firestore y Auth, después de ver las métricas de evaluaciones del uso real: `SEC-1`.
- Revisión de las reglas publicadas con el MCP `firebase`: el MCP tiene como proyecto activo `demo-rm-calculator`, hay que apuntarlo a `prod` en solo lectura. `SEC-1`.
- Aviso del build: `vite.config.ts` importa `./src/build/hostingHeaders` sin extensión. Es cosmético; va en `REL-1`.

---

## 2026-12-13 · `INF-3` — Proyecto Firebase real

**Autor:** el autor en la consola; Claude Opus 5.5 guió y verificó en solo lectura · **Estado:** completado. Falta el enforcement de App Check (`SEC-1`) y el pool de WIF (`INF-4` T4).

Proyecto `rm-calculator-bv` (número 147492511113) creado y configurado. La CLI lo ve en `firebase projects:list`.

**Checklist (sin valores):**
- Firestore `(default)`: modo nativo, edición Standard, `southamerica-east1`. Se creó en modo producción, que niega todo; las reglas del repo llegan con el deploy.
- Authentication: Google y correo/contraseña habilitados, una cuenta por correo, plantillas en español.
- Protección contra enumeración: verificada. `accounts:createAuthUri` con un correo inexistente no devuelve `registered`.
- Dominios autorizados: solo `rm-calculator-bv.firebaseapp.com` y `rm-calculator-bv.web.app`, sin `localhost`. Verificado con `GET /v1/projects`.
- Web app `RM Calculator` registrada y vinculada al sitio de Hosting. La config pública está en `.env.local`, que git ignora.
- App Check: reCAPTCHA Enterprise en **monitoreo**. No se puede verificar por CLI; se confirma en el primer deploy.
- `.firebaserc`: alias `prod` → `rm-calculator-bv`. `default` sigue siendo `demo-rm-calculator`, así que ningún comando sin `--project` toca producción.
- GitHub: environment `production` limitado a la rama `main`. Variables de repo: `FIREBASE_PROJECT_ID`, `VITE_FIREBASE_*`, el proveedor de WIF y la cuenta de servicio. Son públicas, no secretos.

**Decisiones:**
- **Plan Spark en vez de Blaze.** Sin cuenta de facturación no hay cargos posibles. El riesgo pasa de costo a cuota agotada, que es un corte de servicio y no una factura. App Check con reCAPTCHA Enterprise anda en Spark con 4 umbrales fijos. Si se pasa a Blaze, la alerta de presupuesto va antes que nada.
- **Variables a nivel repo, no de environment.** El `if` del job `deploy` lee `vars.FIREBASE_PROJECT_ID` antes de entrar al environment, y ahí las variables de environment no existen.
- **La condición de WIF suma `repository_id`** a `repository` y `ref`. Si el repo se borra y otro toma el nombre, el id cambia y el token ya no sirve.

**Desvíos:** constitución Art. IV.5 («alertas de presupuesto»): no aplica en Spark. El objetivo, no tener costos sorpresa, se cumple igual. No se cambia el texto, porque vuelve a aplicar si se pasa a Blaze.

**Deuda:**
- Pool y proveedor de WIF y cuenta de servicio, por Cloud Shell: `INF-4` T4.
- `VITE_APP_CHECK_SITE_KEY` como variable de repo. La carga el autor: el valor solo está en su `.env.local`. **Sin ella la app de producción no arranca** (`parseFirebaseEnv` la exige), así que va antes de mergear a `main`.
- Protección contra borrado de Firestore desactivada: activarla en la consola.
- App Check en enforcement en Firestore y Auth después de validar las métricas del primer deploy: `SEC-1`.

---

## 2026-12-13 · `SEC-1` — Auditoría de seguridad de la rama (parte de código)

**Autor:** Claude Opus 5.5 (auditoría y corrección; la revisión de la rama la hizo un subagente con contexto limpio) · **Estado:** en curso: falta lo que depende de `INF-3` 👤.

Revisión de seguridad de toda la rama, escaneo de Aikido (SAST, secretos y dependencias) y un hallazgo corregido.

**Resultado:**
- **`/security-review` de la rama: sin hallazgos altos ni medios.** Revisado: reglas R1–R5 (dueño, campos exactos, límites, `request.time`, `createdAt` inmutable, sin consultas entre usuarios), rutas de Firestore, anti-enumeración en login y recuperación, borrado de cuenta y limpieza local, `safeRedirect`, `theme-init.js`, ausencia de sumideros XSS, CSP y cabeceras, denylist `/__/` del service worker, workflows y archivos de config.
- **Aikido SAST: un hallazgo real, corregido.** El deploy se disparaba con `workflow_run`. Estaba acotado (solo push del mismo repo), pero ahora es un job de `ci.yml` con `needs: [gate, e2e]`, solo en push a `main`. Los otros dos avisos (lectura de archivos en `scripts/bundle-size.mjs` y `scripts/traceability.mjs`) son falsos positivos: scripts locales que leen carpetas propias. El escaneo de IaC no corrió (Checkov no está instalado en el MCP).
- **Aikido dependencias: 22 avisos, ninguno en el bundle.** `@grpc/grpc-js` y `websocket-driver` entran por las builds de Node del SDK de Firebase (Firestore del navegador usa WebChannel; Realtime Database no se importa); verificado buscando en `dist/assets`. El resto (`cross-spawn`, `undici`, `uuid`, `nanoid`…) es de `firebase-tools`, Vite o Vitest. Las actualiza Dependabot.

**Decisiones:**
- **Deploy dentro de `ci.yml` en vez de `workflow_run`.** Se va el disparador y la confusión con forks que tengan una rama `main`. Costo: un PR puede editar `ci.yml`, mientras que `workflow_run` siempre usaba la versión de `main`. Por eso la barrera real pasa a ser la condición de atributos del proveedor de WIF (`repository` y `ref == refs/heads/main`; los claims los firma GitHub) más el environment `production` limitado a `main`. Queda como requisito de `INF-4` T4 (`inf-4.md` decisión 4).
- **Riesgos aceptados.** El registro dice «ese email ya tiene cuenta» (`EMAIL_TAKEN`): es inherente al alta y la spec lo pide; la protección contra enumeración de `INF-3` cubre el resto. Los source maps se publican: el repo es público, no exponen nada nuevo. `style-src 'unsafe-inline'` ya estaba decidido en `000 tech §8`.

**Tests:** `src/build/workflows.repo.test.ts` (4): sin `pull_request_target` ni `workflow_run`, sin `secrets.*`, deploy después del gate y la E2E solo en push a `main`, `id-token: write` solo en el job de deploy. Visto fallar con el `deploy.yml` viejo; 3 mutaciones detectadas (quitar la E2E de `needs`, quitar la condición de `main`, `id-token` a nivel de workflow).

**Deuda:**
- Con `INF-3` 👤: revisar las reglas desplegadas con el MCP `firebase`, App Check en enforcement en Firestore y Auth, alertas de presupuesto confirmadas, protección contra enumeración activada, condición de atributos de WIF. Ahí se cierra `SEC-1`.
- Reautenticación con Google para borrar la cuenta: solo por popup, falla en la PWA instalada (sin tarea; no es de seguridad, es de uso).

---

## 2026-12-13 · `TEST-2` — Cada criterio apunta a su test o a su verificación manual

**Autor:** Claude Opus 5.5 (implementación) · **Estado:** completado en la rama `chore/fundaciones`.

Matriz criterio → test generada desde las specs y los tests, y un test del gate que no deja criterios huérfanos.

**Decisiones:**
- **El test cita el id; no hay tabla a mano.** Una tabla en cada `plan.md` se desincroniza al primer cambio. Los ids se leen de las specs y de los títulos o comentarios de los tests; listas y rangos (`IDN-A9 y A10`, `EJE-A3..A5`) se expanden.
- **Lo manual se declara en código** (`traceability.manual.ts`, con qué y cuándo), así el gate lo ve. Criterios solo manuales: FUN-A9 (teclado y foco), IDN-A16 y APA-A3.
- **`docs/TRAZABILIDAD.md` se genera** con `pnpm trace`. El gate no compara el archivo con lo generado: lo que se hace cumplir es la cobertura, no el documento.
- **El autotest del parser queda fuera del escaneo.** Sus ejemplos usan ids reales y tapaban `FUN-A1`, que no tenía ningún test que lo citara.

**Tests:** 9 nuevos (5 del parser, vistos fallar sobre stubs; 4 de repo). El test de repo se vio fallar quitando una declaración manual y una etiqueta. Había 17 huecos: 16 eran tests que ya cubrían el criterio sin nombrarlo; el de OFF-A6 en registro no existía y se agregó (pasó de entrada, queda como regresión). Gate: 1002 tests.

**Deuda:**
- `docs/TRAZABILIDAD.md` puede quedar viejo si no se corre `pnpm trace`; si molesta, un check en CI que lo regenere y compare.
- Las verificaciones manuales (FUN-A8, FUN-A9, IDN-A16, OFF-A9, APA-A3, APA-A10) quedan para cada pantalla y `REL-1`.

---

## 2026-12-13 · `INF-5` — Hosting endurecido

**Autor:** Claude Opus 5.5 (plan, tests y verificación) · **Estado:** completado en la rama `chore/fundaciones`. Queda una verificación en producción (`REL-1`).

`firebase.json` ahora sirve:
- una CSP estricta con los orígenes que el SDK usa de verdad;
- las cabeceras de seguridad;
- una caché por tipo de archivo.

La E2E corre bajo esa misma CSP y falla ante cualquier violación.

**Decisiones:**
- **Los orígenes se leyeron del SDK instalado**, no de la memoria: `@firebase/auth` carga `apis.google.com/js/api.js` y usa `identitytoolkit` y `securetoken`. App Check usa `content-firebaseappcheck` y reCAPTCHA Enterprise. Enmienda `tech §8`, que pedía `script-src 'self'` a secas: con eso no andan ni Google ni App Check.
- **URLs exactas para lo que encontró la E2E**, no dominios enteros:
  - `https://www.google.com/images/cleardot.gif`: sin red, el WebChannel de Firestore prueba la conectividad cargando esa imagen. Pasaría igual en producción;
  - `https://apis.google.com/js/gen_204`: el ping de uso del script de Google que carga Auth.
- **`frame-src 'self'` para el iframe de Auth**: exige que `authDomain` sea el mismo dominio que sirve la app. Ya era la decisión para el redirect de Google (`INF-3`); ahora también la impone la CSP.
- **`Cross-Origin-Opener-Policy: same-origin-allow-popups`**: `same-origin` cortaría el canal con el popup de Google.
- **Caché: `no-cache` por defecto y excepciones después.** Las rutas reescritas a `index.html` matchean por su path original: sin el default se quedarían con la caché de una hora de Hosting. Para la misma cabecera gana la regla posterior: se verificó en el emulador, y un test fija el orden.
- **`vite preview` sirve las cabeceras de `firebase.json`**, con los emuladores sumados a `connect-src` y `frame-src`. Así toda la E2E corre bajo la CSP de producción.
- **`/__/` queda en el rewrite `**`.** Hosting reserva ese espacio y lo atiende antes que los `rewrites`. Excluirlo con un `regex` pediría lookahead, que RE2 no tiene. El emulador no implementa `/__/auth`.

**Desvíos:**
- El DoD pedía probar el login con Google «en el emulador de Hosting». Se probó con `vite preview` sirviendo las mismas cabeceras, porque en Windows el emulador de Hosting no aplica `headers`: `glob-slasher` convierte `**` en `\**` y ningún `source` matchea. Las cabeceras se chequean en CI, que corre en Linux, con `check-hosting.mjs` contra el emulador. En local se verificó parcheando ese módulo solo para la prueba.
- `/__/auth/handler` reservado no se puede verificar fuera de producción.

**Tests:** 992 en verde (+15). `hostingHeaders.test` se vio fallar primero con stubs y después por el contenido de `firebase.json`. La E2E pasa de 6 a 8: se sumó el login con Google por el popup del emulador de Auth. Con la guarda de CSP, la E2E falló por tres causas reales:
- el iframe del emulador de Auth;
- `cleardot.gif`;
- `gen_204`.

`check-hosting.mjs` atrapó el orden de reglas invertido.

**Deuda:**
- En producción (`REL-1`):
  - que `/__/auth/handler` lo atienda Hosting;
  - que Google por redirect ande en la PWA instalada bajo la CSP;
  - que App Check con reCAPTCHA no reporte violaciones (en local App Check está apagado).
- `style-src 'unsafe-inline'` sigue, como pide la spec. Sacarlo requiere revisar los estilos inline de React.

---

## 2026-12-13 · `INF-4` — CI en GitHub Actions (deploy pendiente de INF-3)

**Autor:** Claude Opus 5.5 (plan, workflows y verificación) · **Estado:** en curso. CI en verde en el PR #1 (gate y E2E); el deploy espera a `INF-3` 👤.

Cada PR y cada push a `main` corren el gate con emuladores, el build con el tamaño del bundle y la E2E. Dependabot actualiza npm y Actions. El deploy de `main` quedó escrito y apagado.

**Decisiones:**
- **Actions fijadas por SHA**, con el tag en un comentario y al menos dos semanas publicadas, la misma regla que las dependencias. Dependabot las mantiene con el mismo cooldown de 14 días.
- **Deploy por Workload Identity Federation, sin clave JSON.** Corre por `workflow_run` después de un CI verde en `main`, en el environment `production`. Solo arranca si el run vino de un push a este repo: el filtro `branches: [main]` también matchea un PR de un fork con una rama `main`.
- **La config del cliente y los ids de WIF son variables de repo, no secretos.** La config pública va al bundle igual, y los ids no dan acceso sin la confianza del lado de GCP. El repo no tiene ningún secreto.
- **El build de CI apunta a los emuladores** (`VITE_USE_EMULATORS=true`): los PR nunca ven la config real.
- **El tamaño del bundle se informa sin umbral.** Primera medición: un chunk de 1120 kB (335 kB gzip), casi todo Firebase. El presupuesto y el code splitting se deciden en `REL-1`.

**Desvíos:** el DoD pide «deploy de `main` publicado», pero sin proyecto real (`INF-3` 👤) no hay a dónde deployar. La tarea queda `[~]`.

**Tests:** sin tests unitarios nuevos: son workflows y un script de medición. El script se probó en local contra el build y el YAML se validó con un parser. En el PR #1 el primer run falló por formato: Biome también formatea YAML y nadie corrió `pnpm lint` después de escribir los workflows. Arreglado eso, el gate (1:28) y la E2E (1:15) quedaron en verde.

**Deuda:**
- 👤 Al cerrar `INF-3`:
  - crear el pool y el proveedor de WIF, limitado a este repo y a `refs/heads/main`;
  - crear la cuenta de servicio con los roles de deploy de Firebase;
  - crear el environment `production` (con revisor, si se quiere);
  - cargar las variables que lista `deploy.yml`.

  El primer deploy cierra `INF-4`.
- Proteger `main` en GitHub, exigiendo los checks «Lint, tipos y tests» y «E2E» antes de mergear (👤, configuración del repo).

---

## 2026-12-13 · `TEST-1` — E2E del camino crítico

**Autor:** Claude Opus 5.5 (plan, tests y verificación) · **Estado:** completado en la rama `chore/fundaciones`.

Playwright prueba en un navegador real, contra el build de producción y los emuladores, el criterio de éxito de 000:
- registro → 11 ejercicios → carga del 85 % en dos toques desde la Home;
- sin scroll horizontal a 320 y 360 px;
- modo avión: alta sin red → sincroniza al volver → la app abre sin red con los datos.

**Decisiones:**
- **Contra `vite build` + `vite preview`**, no contra `vite dev`: así entran el service worker y el precache. El build lleva `VITE_USE_EMULATORS=true` y el `webServer` nunca reusa un preview levantado a mano.
- **`pnpm test:e2e` queda fuera del gate**: necesita bajar Chromium y hacer un build completo. Se corre antes de mergear y en `REL-1`.
- **Los dos proyectos en Chromium**: Pixel 7, y el viewport y táctil del iPhone 15. WebKit en Windows no es Safari; la instalación en iPhone sigue siendo manual.
- **Lo que llegó al servidor se lee con la REST del emulador** (dueño), no por la app. Así «sincronizó» no depende de la caché local.
- **`navigateFallback` explícito y comentado**: vite-plugin-pwa ya pone `index.html` por defecto, y borrarlo de la config no cambia nada.

**Desvíos:** ninguno respecto del DoD.

**Tests:** 6 E2E (3 por proyecto), dos corridas limpias seguidas. Pasaron al primer intento, así que se vieron fallar con mutaciones en la app. Las 5 quedaron atrapadas:
- la precarga crea 10 ejercicios;
- el cálculo del porcentaje está mal;
- el guardado espera al servidor: sobrevivió al principio, porque el snapshot local cambia el dial igual. Se sumó afirmar que el formulario se cierra;
- el aviso de pendientes no aparece;
- `navigateFallback: null`: sobrevivió borrando la línea, por el default del plugin.

Gate: 977 tests.

**Deuda:**
- Sin CI en GitHub (`000 tech §10`): ni el gate ni la E2E corren en el PR. Lo resuelve `INF-4`.
- La reautenticación con Google en la PWA instalada sigue sin tarea (ver `FE-8`).

---

## 2026-12-13 · `FE-8` — App instalable y que abre sin red

**Autor:** Claude Opus 5.5 (plan, implementación y verificación) · **Estado:** completado en la rama `chore/fundaciones`.

La app se instala (manifest, íconos, service worker con precache) y abre sin conexión. Botón «Instalar app» en el header: prompt nativo donde existe, pasos de iOS en iPhone/iPad, oculto si ya corre instalada.

**Decisiones:**
- **`skipWaiting` y `clientsClaim` explícitos.** Con `injectRegister: 'script-defer'` el plugin no los activa (solo con `'auto'`): la versión nueva esperaba a que se cerraran todas las pestañas y rompía APA-A11. Sin recarga forzada: se ve en la próxima navegación.
- **Colores del manifest `#ffffff`**, el `base` claro de `design-system/`, no el `#F7F8F3` de la spec (gana `design-system/`). Enmienda en `007 spec` APA-A10 y `tech §5`.
- **Íconos PNG rasterizados una vez y versionados**, sin dependencia de build para rasterizar. Maskable: fondo oscuro de marca a sangre y logo al 80 %. Se regeneran cuando cierre `DEC-2`. Enmienda en `007 tech §4`.
- **Sin caché de runtime de fuentes**: son del propio origen y entran al precache. Enmienda en `006 tech §4`.
- **Sin caché de runtime en general**: Cache Storage solo tiene assets estáticos, nunca datos del usuario; el logout no tiene nada que limpiar ahí.
- **`isStandaloneDisplay` pasa a `src/lib/pwaInstall.ts`** y tolera la falta de `matchMedia` (jsdom y webviews viejos). La comparten el botón y el adaptador de Auth.
- **El store del prompt se crea al importar el módulo**, antes de montar React: `beforeinstallprompt` llega una sola vez y puede adelantarse al botón.
- **El build de verificación usa `VITE_USE_EMULATORS=true`.** Sin esa variable un build apunta al proyecto real.

**Desvíos:** el DoD pedía «Lighthouse PWA verde», pero Lighthouse 12 eliminó esa categoría. Se verificaron a mano los criterios de instalabilidad: manifest con nombre, íconos 192/512 y maskable, `start_url`, `display: standalone`, y SW con handler de fetch que controla la página.

**Tests:** 977 en verde (+19). Se vieron fallar primero `pwaInstall` (12), `InstallButton` (5), `pwaOptions` (4) y el cableado en `AppLayout` (1). 18 mutaciones; sobrevivió una (frontera `maxTouchPoints > 1`), que sumó el caso Mac con un punto táctil. Verificado con `vite preview` y emuladores:
- el SW queda activo y controla desde la primera carga, con 26 entradas en el precache;
- sin servidor, un link directo a `/cuenta` abre la app;
- una navegación a `/__/auth/handler` va a la red y no al shell;
- un `sw.js` nuevo se activa sin quedar en espera, con la página abierta y sin recargarla;
- con un `beforeinstallprompt` simulado aparece el botón, el clic llama al prompt y el evento queda consumido;
- el modal de iOS sale con los pasos literales, a 360 px oscuro y 320 px claro, sin overflow.

**Deuda:**
- La reautenticación con Google para borrar la cuenta sigue siendo solo por popup (deuda de `FE-6`, que apuntaba acá): en la PWA instalada falla con el error genérico. No entró en FE-8. Queda sin tarea; hay que sumarla al plan antes de `REL-1`.
- El prompt real de Chrome y la instalación en un iPhone no se pudieron probar en el panel. Quedan para la verificación manual de `REL-1`.
- Nombre y logo siguen siendo provisorios (`DEC-2`). Al cambiar se toca `BRAND` y se regeneran los íconos.

---

## 2026-12-13 · `FE-7` — Estado de sincronización

**Autor:** Claude Opus 5.5 (plan, implementación con TDD y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones`.

Arriba del contenido de toda pantalla con sesión: «Cambios sin sincronizar» con un punto pulsante mientras haya escrituras sin confirmar, y el banner de rechazo con «Entendido».

**Decisiones:**
- **Los dos en `AppLayout`**, arriba del `<Outlet />`: ninguna pantalla tiene que acordarse. El rechazo va primero porque pide acción.
- **La región `role="status"` está siempre montada** y vacía sin pendientes: un live region que se monta con el texto adentro no siempre se anuncia. Vacía no ocupa lugar.
- **El punto usa `--accent` como relleno** (OFF-A4 lo pide; regla 7 lo permite como relleno), `aria-hidden`, y queda quieto con `prefers-reduced-motion`.
- **«Entendido» en tamaño `md`**, no `sm`: el `sm` mide 36 px, debajo del mínimo táctil.
- **El banner no mueve el foco**: `role="alert"` ya lo anuncia y robar el foco en medio de otra carga desorienta.

**Desvíos:** no hay diseño de estos dos elementos en `design-system/`; se compusieron con `Alert`, `Button` y tokens.

**Tests:** 958 en verde (+7). Se vieron fallar primero: `SyncStatus` (2), `SyncErrorBanner` (2) y `AppLayout` (2); el de «no roba el foco» es guarda de regresión. 13 mutaciones, todas atrapadas. Verificado contra emuladores: escritura sin red → aviso arriba del contenido (360 px claro y 320 px oscuro, sin overflow, punto latiendo); al volver la red el aviso se va. Rechazo real: renombrar sin red un ejercicio borrado desde «otro dispositivo» (REST del emulador) → al reconectar aparece el banner con el texto literal, el aviso se va y «Entendido» (44 px) lo cierra. Reduced-motion verificado por la regla cargada; el panel del navegador no emula la preferencia.

**Deuda:**
- El banner dice qué pasó pero no qué cambio fue: el tracker no guarda a qué ejercicio o registro correspondía la escritura. Sin tarea (la spec no lo pide).

---

## 2026-12-13 · `FE-6` — Tu cuenta: cerrar sesión y eliminar cuenta

**Autor:** Claude Opus 5.5 (plan, implementación con TDD, verificación en navegador y revisión de seguridad) · **Estado:** completado en la rama `chore/fundaciones`; falta verificar a mano la baja con Google en un navegador con popups.

Pantalla «Tu cuenta»: alias y email, cerrar sesión (con confirmación si hay cambios sin sincronizar) y eliminar la cuenta con reautenticación.

**Decisiones:**
- **`AuthUser.provider` (`'google' | 'password'`)**, derivado de `providerData`; con los dos vinculados gana Google. La pantalla tiene que saber qué reautenticación pedir. Se descartó «probar Google y si falla pedir contraseña»: le abriría un popup de Google a quien entró con email. Cambia `000 tech §2`.
- **Con email, el modal de contraseña aparece siempre**, no solo ante `requires-recent-login`: tech §2 reautentica antes de borrar para que nunca queden los datos borrados y la identidad viva.
- **Errores con el modal abierto, dentro del modal**: contraseña mala en el campo (vacío y con foco para reintentar), el resto en un `Alert` interno; el banner de la pantalla queda inerte detrás del `<dialog>`. `REAUTH_REQUIRED` después de reautenticar reabre el modal con email y va al banner con Google, sin bucle de popups.
- **Sin señal, ni se intenta** (`navigator.onLine` falso → mensaje `NETWORK`).
- **`PendingTracker.reset()`** como «reset equivalente» de tech §1.4, llamado por la raíz de composición tras cada `clearLocalData`. Las escrituras de la instancia de Firestore terminada pueden no resolver nunca: sin esto la cuenta siguiente vería «Cambios sin sincronizar» y la baja bloqueada sin motivo. Sin recarga completa: offline y sin service worker (FE-8) mostraría la página de error del navegador. Cambia `006 tech §3 y §5`.
- **Layout compuesto**, porque `01-paginas.md` no tiene esta pantalla: identidad en card (alias `title-lg`, email en `ink-muted`), «Cerrar sesión» secundario a lo ancho y zona de peligro como en «Editar ejercicio».
- **La contraseña no queda en memoria** al cerrar el modal (revisión de seguridad).

**Desvíos:** la skill `/security-review` no corre sin `origin/HEAD`; la revisión se hizo a mano sobre el diff. Sin hallazgos explotables; una mejora de higiene aplicada (la contraseña de arriba).

**Tests:** 951 en verde (+28). Se vieron fallar primero: `provider` (4), `reset` (2), la composición (1), la pantalla (19), la ruta real y la limpieza de la contraseña. 24 mutaciones: 22 atrapadas de entrada; de las dos sobrevivientes, una era código muerto (se borró) y la otra sumó el test de dos envíos en el mismo tick. Verificado contra emuladores: 360 px oscuro y 320 px claro, sin overflow y botones de 44 px; con una escritura pendiente real el botón de baja queda bloqueado con el texto de espera; logout sin red pide confirmación, vuelve al login, borra la IndexedDB de Firestore y la sesión de Auth, y atrás no muestra datos; al volver a entrar la baja está habilitada (el tracker quedó en 0); contraseña mala en el emulador → error en el campo; la buena borra perfil, ejercicios y la cuenta de Auth.

**Deuda:**
- La reautenticación con Google es solo por popup: en la PWA instalada o con popups bloqueados falla con el error genérico. Resolver con redirect y retomar la baja al volver (`FE-8`).
- Si la señal se corta entre la reautenticación y el borrado, `deleteAllData` puede quedar esperando (lee de la caché y el lote no confirma). Aceptado; sin tarea.
- Tras cerrar sesión, el próximo login vuelve a `/cuenta` (o a la última ruta) por el `from` de la guarda. Menor; sin tarea.
- El error de contraseña mala dice «Email o contraseña incorrectos.» también en el modal, donde no hay email: es el mensaje único del catálogo (anti-enumeración).

---

## 2026-12-12 · `FE-5` — Editar ejercicio

**Autor:** Claude Opus 5.5 (plan, implementación con TDD y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones`.

Pantalla «Editar ejercicio»: nombre, modo, observación y dolor; historial editable en el lugar con agregar y borrar; zona de peligro para eliminar el ejercicio. Todo anda sin señal.

**Decisiones:**
- **Textos de la spec sobre los de `01-paginas.md`:** «Guardar observación» y «Agregar RM» / «Agregar marca». La card conserva el título del design system, «Observación y dolor», aunque también tiene la casilla «Ejercicio gimnástico» (EJE-A14).
- **EJE-A15 por montaje:** cada formulario toma sus valores al montarse con el primer snapshot; los siguientes no lo tocan. Sin comparar valores ni marcar campos «sucios».
- **«✓ Guardado» dentro del botón**, en un `aria-live` para que se anuncie con el foco ahí. El timer se reinicia si se guarda otra vez y se limpia al salir.
- **La precarga del RM no usa `formatNumber`:** 1000 se mostraría «1.000» y volvería como 1. `entryToFormValues` escribe la coma a mano.
- **Un formulario de registro abierto a la vez.** Al cerrar, el foco vuelve al lápiz o a «Agregar»; tras borrar, al título del historial.
- **Tacho del único registro tocable:** `aria-disabled` y atenuado, pero avisa con el mensaje de `LAST_ENTRY` sin llamar al repositorio (REG-A14).
- **`EntryForm`, `useRemoveExercise`, `RemoveExerciseDialog` y `ExerciseNotFound` compartidos** con el detalle: la confirmación, la salida a la Home y el «no mostrar No encontramos al borrar» son uno solo.
- **Botones de guardar a ancho completo** en las cards, por el uso con una mano. Cifra y unidad con espacio duro en el historial.

**Desvíos:** se corrigió `specs/004-registros/tech.md` §5, que todavía pedía tests de `parseRm`/`parseReps` (salieron en FE-4).

**Tests:** 923 en verde (+28). Se vieron fallar primero: `entryToFormValues` (2), `useSavedFlash` (3), la pantalla (20) y la ruta real. 16 mutaciones: 14 atrapadas de entrada; las dos sobrevivientes sumaron su test (el aviso del único registro se va al abrir un formulario; «No encontramos» no aparece al borrar desde editar). Verificado contra emuladores: 360 px claro y 320 px oscuro, sin overflow horizontal; editar el registro de 1000 kg precarga «1000» y guarda 95,5 **sin red**; renombrar sin red muestra «✓ Guardado» 2 s y vuelve; ambos sincronizan al volver la señal; único registro con aviso y sin diálogo; borrar registro con valor y fecha, foco al título; eliminar vuelve a la Home.

**Deuda:**
- Sigue sin aviso al salir con cambios sin guardar (decisión de producto, sin tarea).
- El aviso de `LAST_ENTRY` queda hasta abrir un formulario o salir; no se descarta solo.

---

## 2026-12-12 · `FE-4` — Detalle del ejercicio: calculadora e historial

**Autor:** Claude Opus 5.5 (plan, implementación con TDD y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones`.

La pantalla donde vive el producto: abrís el ejercicio, tocás un porcentaje y ves el peso. Se elige otra marca del historial como base, se registra una marca nueva, se ve la técnica y se borra el ejercicio. Todo funciona sin señal.

**Decisiones:**
- **Base sin RM en un ejercicio común → «— kg» y sin calculadora.** Pasa con un registro cargado en modo gimnástico y el ejercicio pasado a común (EJE-A16). Calcular sobre 0 kg mostraría «0 kg», que es falso. Al revés también: un común pasado a gimnástico conserva su RM, pero la calculadora no se muestra (CAL-A1).
- **La base es estado local con caída a la vigente.** `entries.find(baseId) ?? entries[0]`: si la base elegida se borra, vuelve sola a la vigente. No va en la URL: es una consulta de momento, no un lugar al que se vuelve.
- **La marca recién registrada pasa a ser la base aunque tenga fecha vieja** (REG-A10 lo pide así). La card dice «Histórico», que es la verdad.
- **`entryFormToInput` reemplaza a `buildEntryPayload`, `parseRm` y `parseReps`.** Es el mismo criterio de FE-3 (`NaN` para lo ilegible): todos los errores en una pasada y el repositorio como único validador. **Se corrigió `specs/004-registros/tech.md` §1**, que describía el parseo viejo.
- **`useKeyedSubscription`**: `useExercises` y `useExercise` comparten el estado atado a su clave (uid, o uid + id), así nunca se ve un cuadro de otra cuenta u otro ejercicio.
- **Tras borrar no se muestra «No encontramos».** El snapshot `null` llega antes de navegar a la Home; la pantalla lo ignora mientras sale.
- **Las imágenes de técnica se copian a `src/assets/exercises/`** y se sirven con hash (`import.meta.glob`), con `width`/`height` 900×491 para que el modal no salte.
- **BackLink de 44 px.** El bundle lo dejaba en ~20 px de alto; `app.css` le da el mínimo táctil (regla 9). Corrige también «Nuevo ejercicio».
- **Enter en la fecha guarda.** La fecha no lleva «Siguiente»: Enter ahí envía, y el comentario queda opcional. Es el camino corto con una mano; en el celular el selector de fecha no tiene Enter.

**Desvíos:** se sacó una guarda «ya guardado» del formulario de registro que no protegía nada. Al terminar, `busy` vuelve a `null` en el mismo render que cierra el formulario, y mientras tanto el botón en carga no envía; la mutación lo mostró y se probó a mano que el segundo toque nunca llega al submit. EJE-A18 queda hecho desde el detalle; el borrado desde editar es de FE-5.

**Tests:** 895 en verde (+42). Se vieron fallar primero: `entryFormToInput`, `lastHint`, `useExercise` (6), `useRounding` (3), `Calculator` (12), `techniqueImageUrl` (8), la ruta real; el detalle se escribió antes que la pantalla. 20 mutaciones: 17 atrapadas de entrada; dos sobrevivientes sumaron su test (común pasado a gimnástico; «No encontramos» entre el borrado y la navegación) y la tercera llevó a borrar la guarda muerta. Verificado contra emuladores: 360 px oscuro y 320 px claro y oscuro, sin overflow horizontal; cambiar la base recalcula (57,5, exacto 58); modal de técnica; registro **sin red** con teclado real que cierra al instante y sincroniza al volver (77,5 kg en el emulador); gimnástico sin calculadora con error y foco en la fecha; borrar vuelve a la Home y el id borrado muestra el estado vacío.

**Deuda:**
- Escribir un % personalizado actualiza el disco pero el lector de pantalla no lo anuncia (los chips sí dicen su peso). Un `aria-live` por tecla sería ruidoso: diseñarlo en `REL-1`.
- Los skeletons del detalle tampoco se anuncian (igual que en la Home): `REL-1`.
- Sigue sin aviso al salir con cambios sin guardar (decisión de producto, sin tarea).

---

## 2026-12-12 · `FE-3` — Alta de ejercicio con su primera marca

**Autor:** Claude Opus 5.5 (plan, implementación con TDD y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones`.

Pantalla «Nuevo ejercicio»: nombre, modo gimnástico, campos del registro (`EntryFields`, reutilizable en FE-4), observación y dolor. Guarda y aterriza en el detalle al instante, con o sin señal. Cierra también las tres deudas de formularios de FE-1.

**Decisiones:**
- **El repositorio es el validador.** `create` ya corre `prepareCreate`; la pantalla solo traduce el texto (`exerciseFormToInput`) y muestra los `VALIDATION` que vuelven, con su prefijo `entry.`.
- **Todos los errores en una sola pasada.** El RM vacío en modo común y el número ilegible viajan como `NaN`, que el esquema rechaza con el mensaje del campo. Con `null`, el «RM obligatorio» de `buildEntry` solo aparecía después de corregir el nombre.
- **Bloqueo después de crear.** La navegación de React Router es una transición: un toque que cae entre el `create` y el cambio de pantalla creaba un segundo ejercicio. La pantalla queda bloqueada hasta desmontarse, además del ref de envío único.
- **`useAction<K>` genérico.** `useAuthAction` pasa a ser un alias; el alta usa el mismo envío único.
- **Enter con «Siguiente» pasa al próximo campo de texto** (`advanceOnEnter`), salteando casillas y botones como el teclado nativo. Aplica al alta, Login y Registro.
- **«Revisá tu correo» recibe el foco** (`AuthLayout focusTitle`). El divisor de auth usa `var(--text-caption)`.
- **Casilla sin borde de 44 px** («Genera dolor»). El bundle la dejaba en 41 px, el alto del texto; `app.css` le da el mínimo táctil (regla 9).

**Desvíos:** ninguno respecto de la spec. El placeholder «Ej: 100» queda sin «…» porque es literal de REG-A1.

**Tests:** 853 en verde (+30). Se vieron fallar primero: `exerciseFormToInput` (8), `EntryFields` (5), `advanceOnEnter` (2), `NewExercise` (11) y los de Login, Registro y Recover. El de Registro pasaba por casualidad (el foco al primer error caía justo en el campo siguiente) y se endureció exigiendo que no quede ningún campo marcado. 13 mutaciones atrapadas; la única que sobrevivió (el alta sin `advanceOnEnter`) sumó su test, y ese test mostró que «Siguiente» caía en la casilla. Verificado contra emuladores: 360 px claro y 320 px oscuro, errores juntos con foco al nombre, Enter con teclado real (nombre → RM → fecha), alta **sin red** que navega en 59 ms y sincroniza al volver (92,5 kg en el emulador). También se cerró la deuda de FE-2: una fila tapada por el CTA sube al enfocarla.

**Deuda:**
- No avisa al salir con cambios sin guardar. Es decisión de producto y no hay tarea: anotarla si se quiere.
- `EntryFields` fija `enterKeyHint="next"` en el comentario. En FE-4, si es el último campo, necesita `go`/`done`: agregar la prop ahí.

---

## 2026-12-12 · `FE-2` — Home: la lista de ejercicios

**Autor:** Claude Opus 5.5 (plan, implementación con TDD y verificación en navegador) · **Estado:** completado en la rama `chore/fundaciones`.

La Home real reemplaza la provisoria: saludo con el alias, lista en orden, skeletons, banner de error, estado vacío y CTA flotante «Nuevo ejercicio».

**Decisiones:**
- **`useExercises(uid)` ata el estado al uid.** Al cambiar de cuenta sin desmontar vuelve a `undefined` en el mismo render: nunca se ve un cuadro con los ejercicios de la cuenta anterior, ni su error.
- **Un error no borra la lista.** El banner va arriba y la lista que ya estaba sigue. Si el error llega antes de cualquier dato, solo se ve el banner, sin skeletons que laten para siempre. El texto sale del catálogo de errores.
- **CTA `fixed`, no `sticky`.** `.bv-cta-bar` del bundle es `sticky`: con dos ejercicios quedaba a mitad de pantalla, y EJE-A8 pide «fijo abajo». `app.css` suma `bv-cta-bar--fixed`: al pie de la columna, `safe-area`, `shadow-pop`, y el degradado no captura toques, así no le roba la última fila. `scroll-padding-bottom` evita que tape una fila enfocada con Tab.
- **El CTA solo aparece con datos.** Con la lista vacía, la salida es el botón del `EmptyState`: nunca hay dos «Nuevo ejercicio».
- **Lista semántica** (`<ul>`/`<li>`): el lector anuncia cuántos ejercicios hay.

**Desvíos:**
- **Skeletons de 81 px, no 76.** La fila del design-system mide 81 (1 + 16 + 25,5 + 19,5 + 16 + 1). Con 76 la lista saltaba 15 px al llegar los datos, y `Skeleton` pide el alto exacto de lo que reemplaza. Se corrigieron tech §6 de la spec 003 y `design-system/01-paginas.md`.
- **Sin pedir aprobación del plan.** FE-2 era chico y sin decisiones de producto abiertas: se escribió `specs/003-ejercicios/plan.md` y `tasks.md` y se siguió.

**Tests:** 823 en verde (+15). `useExercises` (5) y `Home` (9) se vieron fallar primero; el test del cambio de uid falló contra la primera implementación, que mostraba la lista vieja. 8 mutaciones atrapadas: el filtro por uid en el retorno y en la actualización, skeletons con error, sin CTA, CTA duplicado en el vacío, sin banner, dos skeletons y saludo sin alias. Verificado contra emuladores: 360 px claro y 320 px oscuro con 11 ejercicios, con 2 (CTA al pie) y vacío, sin overflow horizontal, botones de 44 y 48 px, última fila tocable con el scroll al fondo.

**Deuda:**
- Los skeletons no le dicen nada al lector de pantalla (falta una clase de texto solo para lectores en el bundle). Lo marcaría la auditoría de `REL-1` (Lighthouse y `audit-website`); se resuelve agregando esa clase cuando se sincronice el design-system.
- `scroll-padding-bottom` no se verificó con teclado en el navegador. Se verifica con la pasada de `web-design-guidelines` de FE-3.

---

## 2026-12-12 · `FE-1` — Pantallas de login, registro y recuperación

**Autor:** Claude Opus 5.5 (implementación inline + verificación en navegador) y un revisor Opus nuevo (revisión final de toda la rama) · **Estado:** completado en la rama `chore/fundaciones`.

Login, registro y recuperación con Google arriba, divisor y formulario; la sesión muestra «Hola, {alias}» y procesa la vuelta del redirect de Google.

**Decisiones:**
- **El puerto `AuthService` suma `completeGoogleRedirect()`.** Sin esto el error de un redirect se perdía y nadie precargaba la cuenta (deuda de DATA-4).
- **Todo acceso exitoso precarga la cuenta** (idempotente), no solo el primero. Y si la precarga falló (señal mala), **la sesión la completa sola** la próxima vez que lee el perfil y confirma que no existe, con el alias tipeado si lo hay. Además el registro guarda el alias como `displayName` en Auth, de respaldo. Salió de la revisión final: antes, una precarga fallida dejaba la cuenta vacía y el alias tipeado perdido para siempre.
- **El perfil se lee del caché primero** y se refresca en segundo plano. `getDoc` va al servidor y con señal mala tarda ~10 s en caer al caché: el arranque en el box quedaba en el spinner.
- **Tope de 1,5 s para el perfil** (primer acceso, sin caché): pasado eso se entra con el alias provisorio y se corrige cuando llega.
- **La «G» de Google va a color**, única excepción a la regla 6 (solo tokens). Documentado en `design-system/README.md`; las pautas de Google no permiten recolorearla.
- **El divisor «o con tu email» es un `<p>`** y no `role="separator"`: los hijos de un separator son presentacionales y el lector no lo leería.
- **Foco al primer campo con error** al enviar, y links sueltos de auth a 44 px (medían 15–16 px).
- **Vite en `127.0.0.1` y no `localhost`.** Con `localhost` el iframe del emulador de Auth es de otro sitio, el navegador le particiona el almacenamiento y el resultado del redirect de Google nunca llega (verificado: sin `signInWithIdp` al volver). `localhost:5173` ya no abre la app.

**Desvíos:**
- 001 tech §2 pedía esperar el perfil antes de entrar; se espera como máximo 1,5 s (requisito duro: señal mala).
- 001 tech §3–§4 precargaba solo en el primer acceso; ahora en todos y con autocompletado desde la sesión.
- El esquema de recuperación se llama `resetSchema` (como en tech), no `recoverSchema` (plan).
- Texto «Olvidé mi contraseña» de la spec; el preview del design-system dice «¿Olvidaste tu contraseña?».

**Tests:** 808 en verde (+79). Todos se vieron fallar antes de implementar. En el navegador apareció un bug que ningún test cubría: bajo StrictMode la primera llamada a `completeGoogleRedirect` consumía el resultado y una guarda de desmontaje lo descartaba. Test de StrictMode RED→GREEN. Mutaciones: 24 de 24 atrapadas. Dos sobrevivieron primero (bandera anti-bucle y `rememberAlias`, que el fake ocultaba porque ponía `displayName` antes de `onChange`); se sumaron tests. Navegador contra emuladores a 320 y 360 px, claro y oscuro: registro con precarga de 11 ejercicios, credenciales malas, email repetido con links, Google por redirect y recuperación sin enumeración.

**Deuda:**
- **Producción: redirect de Google con `authDomain` ≠ dominio de hosting** pierde el resultado por la misma partición de almacenamiento (y es el flujo de la PWA instalada). Usar el dominio de hosting como `authDomain` → `INF-3`.
- `refresh(user)` tardío puede revivir una sesión ya cerrada (latente hasta que haya logout) → `FE-6`.
- Enter en un campo no final envía el formulario; debería pasar al siguiente. Es el patrón de todos los formularios → `FE-3` (primer formulario de la app).
- Al pasar a «Revisá tu correo» el foco queda en el body → `FE-3`, junto con el anterior.
- `13px` literal en el divisor; usar `--text-caption` → `FE-3`.
- Sin toggle «Mostrar contraseña» (lo sugiere la guía de autofill, la spec no lo pide) → decisión de producto, sin tarea.

---

## 2026-12-12 · Revisión de seguridad de la fase de datos (DATA-1..7)

**Autor:** Claude Opus 5.5 (revisión manual; el comando `/security-review` pide `origin/HEAD` y el repo no lo tiene) · **Estado:** sin vulnerabilidades encontradas. Alcance: `firestore.rules`, `src/data/**`, configuración, `index.html`, `public/theme-init.js`, `.env.example`, `.gitignore`, contra `main`.

**Qué se revisó y quedó bien:**
- **Reglas:** dueño por `request.auth.uid` en las tres colecciones, campos exactos, tipos y límites, `request.time`, `createdAt` inmutable, sin `{path=**}`. Un id de ejercicio con `/` no puede salir de `users/{uid}`: la ruta arranca fija en el uid de la sesión y las reglas lo comprueban.
- **Auth:** login con mensaje único para email inexistente y clave mala; reset que no revela si el email existe; errores de Firebase siempre como `AppError`.
- **Secretos:** ninguno en el repo; `.env*`, `service-account*.json` y `*-firebase-adminsdk-*.json` ignorados. La config `VITE_FIREBASE_*` es pública por diseño.
- **Script anti-parpadeo:** solo acepta valores de una lista cerrada; nada de `innerHTML` ni `eval`.
- **Logout con dos pestañas abiertas** (probado en el navegador contra emuladores): la caché de Firestore en IndexedDB se borra igual, la otra pestaña queda sin sesión en `/login` y no la recrea.

**Observaciones (no son vulnerabilidades):**
- **El registro revela si un email ya tiene cuenta** (`EMAIL_TAKEN`, `USE_ORIGINAL_METHOD`). Lo pide la spec 001 y es propio del alta; el login y el reset no lo revelan.
- **Sin límite de cantidad de documentos por usuario.** Una cuenta puede escribir muchos registros propios (costo, no acceso). Lo mitigan App Check y la alerta de presupuesto de `INF-3`.
- **Redirect de Google y `authDomain`:** los navegadores que bloquean almacenamiento de terceros pueden romper `signInWithRedirect` si `authDomain` no es el mismo sitio que la app. Confirmar con la guía de Firebase al configurar `INF-3` (p. ej. usar como `authDomain` el dominio de Hosting).
- **Mapas de fuente en producción** (`build.sourcemap: true`): exponen el código del cliente, que igual es público. Decidir en `REL-*`.

---

## 2026-12-12 · `DATA-7` — Contador de cambios sin sincronizar

**Autor:** Claude Opus 5.5 (tracker, decorador, hook y tests) · **Estado:** completado en la rama `chore/fundaciones`. Con esto cierra la fase de datos (DATA-1..7).

Un único contador de escrituras sin confirmar para toda la app, listo para el aviso «Cambios sin sincronizar», el banner de rechazo, la confirmación de logout y el bloqueo de eliminar cuenta.

**Decisiones:**
- **El registro lo hace un decorador (`trackWrites`), no las pantallas.** Envuelve el repositorio de ejercicios en la raíz de composición; ninguna pantalla puede olvidarse de llamar a `track`. Lo que falla antes de escribir (validación, `LAST_ENTRY`) no se registra.
- **El tracker vive en `Repositories.pending`.** Uno por app, inyectado como los puertos; los fakes usan el mismo decorador, así los tests de pantalla ven el mismo comportamiento.
- **`usePendingWrites` devuelve `{ count, error, dismissError }`.** La spec nombraba el hook sin forma; `error` + `dismissError` cubren el banner con «Entendido» (OFF-A5). `count` usa `useSyncExternalStore`.
- **Un rechazo que no es `AppError` se avisa como `SYNC_FAILED`**, por si algún adaptador futuro deja pasar un error crudo.

**Tests:** 6 unit del tracker (tabla de 006 tech §6), 3 del decorador sobre el backend en memoria (las 7 escrituras sin red suman 7 y vuelven a 0; validación no registra; lecturas intactas), 2 del hook y 1 de integración con `createFirebaseRepositories`: sin red `count() === 2` y `pending`, con red `count() === 0`, y una segunda app de Firebase (otro «dispositivo») lee el dato sincronizado. Los unit se vieron fallar primero; la integración, escrita después, se validó con mutaciones: 8, todas detectadas.

**Deuda:**
- Aviso OFF-A4 y banner OFF-A5 en pantalla (con rol de estado): `FE-*`.
- Confirmación de logout con pendientes y bloqueo de eliminar cuenta (spec 002): `FE-6`.
- `/security-review` de toda la fase (auth, reglas, datos) antes de mergear a `main`.

---

## 2026-12-12 · `DATA-6` — Ejercicios y registros sobre Firestore, sin red

**Autor:** Claude Opus 5.5 (repositorio, conversores, tests y mutaciones) · **Estado:** completado en la rama `chore/fundaciones`; falta `/security-review` antes de mergear a `main`.

`ExercisesRepository` ya escribe y observa Firestore y cumple el mismo contrato que el fake en memoria. La app usa los tres adaptadores reales; el provisorio `pending.ts` se borró.

**Decisiones:**
- **Ninguna escritura espera al servidor.** Cada operación arma un lote, llama a `commit()` sin esperarlo y devuelve `value`; `synced` es esa confirmación y, si el servidor la rechaza, falla con `SYNC_FAILED`. Un `catch` vacío en `synced` evita el aviso de promesa rechazada sin manejar; quien lo espere recibe el rechazo igual.
- **Las lecturas previas (modo y registros) usan `getDoc`/`getDocs`**, que sin red responden desde la caché. Nada de transacciones fuera de la precarga.
- **`serverTimestamps: 'estimate'` descartado.** El SDK redondea la estimación al segundo, así que un registro recién cargado (pendiente) quedaba debajo de uno confirmado del mismo segundo. Apareció como un test del contrato que fallaba de a ratos. En su lugar, `pendingClock`: el `createdAt` pendiente es la hora con que esta app lo escribió (o la primera vez que lo ve, si viene de antes de una recarga). Fija entre emisiones, con milisegundos, y se olvida al confirmarse.
- **El orden de los registros se calcula en el cliente** (`sortEntries`). Ordenar en la consulta por fecha y `createdAt` pediría un índice compuesto, sin ganancia para pocas decenas de registros.
- **`watchDetail` combina dos observadores** (ejercicio y registros) y recién emite cuando tiene los dos; `pending` es el OR de ambos.
- **En `remove`, el ejercicio va en el último lote.** Con menos de 500 registros es un solo lote atómico; si se corta, el ejercicio sigue visible y se puede reintentar.
- **El contrato compara el `createdAt` confirmado** en «updateEntry conserva el createdAt». Mientras el alta está pendiente, el valor local no es el del servidor; comparar uno contra otro no prueba lo que dice el test. Cambio en `src/test/contracts/dataContract.ts`, no en la spec.

**Tests:** el contrato de DATA-1 (19 casos) contra los emuladores con las reglas reales, más 3 de integración propios (sin huérfanos tras `remove`, rechazo del servidor → `SYNC_FAILED`, errores como `AppError`) y 2 sin red con `disableNetwork` (alta y registro sin señal, `pending`, `synced` recién al volver, `createdAt` fijo mientras está pendiente). Unit: 4 de conversores, 4 del reloj de pendientes, 2 del tamaño de lote de `remove`. Todos se vieron fallar primero. 14 mutaciones detectadas. Las que sobrevivieron en el camino (tamaño de lote, `estimate`, la rama de reserva del reloj) llevaron a los tests unit y al test de `createdAt` fijo.

**Deuda:**
- Un `remove` sin red borra los registros que haya en la caché. Si el detalle nunca se abrió en ese dispositivo, pueden quedar registros huérfanos en el servidor (invisibles, pero ocupan). Por eso borrar se ofrece desde el detalle, que mantiene los registros en caché (`FE-4`). Una limpieza de huérfanos quedaría para el backlog.
- Dos dispositivos cargando registros del mismo ejercicio sin red: gana el último en llegar (004 tech §2), y `current` puede no reflejar el registro más nuevo hasta la próxima edición. Aceptado por spec.
- Registrar cada `synced` en el rastreador de pendientes: `DATA-7`.
- `/security-review` antes de mergear a `main`.

---

## 2026-12-12 · `DATA-5` — Cuenta sobre Firestore: precarga y borrado

**Autor:** Claude Opus 5.5 (repositorio, tests y mutaciones) · **Estado:** completado en la rama `chore/fundaciones`; falta `/security-review` antes de mergear a `main`.

`AccountRepository` ya escribe en Firestore: precarga de la cuenta nueva, lectura del perfil y borrado de todos los datos. La app lo usa; ejercicios sigue provisorio hasta DATA-6.

**Decisiones:**
- **`deleteAllData` no borra la identidad.** El DoD decía «luego `user.delete()` con `REAUTH_REQUIRED`», pero eso ya es `AuthService.deleteAccount` (DATA-4) y 002 tech §2 lo orquesta en la pantalla: reautenticar → borrar datos → borrar identidad. Así cada puerto hace una cosa.
- **Se borra hijos → padres** (registros, ejercicios, perfil). Si se corta a mitad no quedan registros colgando de un ejercicio borrado, y reintentar termina el trabajo.
- **Lotes de ≤ 500 aunque Firestore ya no lo exija.** El límite de 500 escrituras por lote se levantó en la plataforma y el emulador acepta más; se mantiene por spec y para no depender de eso. Como el emulador no lo deja ver, el tamaño y el orden se prueban con Firestore simulado.
- **Errores de Firestore → `AppError`**: `unavailable`/`deadline-exceeded` son `NETWORK`; el resto (reglas incluidas) es `ERROR`.
- **El alias se valida antes de la transacción** y el error sale en `fields.alias`.

**Tests:** 7 de integración contra el emulador con las reglas reales: precarga completa, dos llamadas en paralelo → una sola precarga, alias inválido sin escrituras, borrado de 521 registros, otra persona intacta, error mapeado. Más 3 unit del borrado (tamaño de lote y orden) y 8 del mapeo. La integración y el mapeo se vieron fallar primero. 6 mutaciones: el primer intento dejó vivas dos (tamaño de lote y orden, invisibles en el emulador); con los tests unit, las 6 detectadas. En el navegador, con caché persistente multi-pestaña: precarga 454 ms, «ya existe» 55 ms.

**Desvíos:** el contrato de datos (`runDataContract`) no corre todavía contra Firebase: sus casos de cuenta verifican con `watchList`, que llega en DATA-6. Hasta entonces la integración lee Firestore directo.

**Deuda:**
- Dos precargas en paralelo tardan ~4,7 s (la segunda transacción choca, 409, y reintenta con espera). Correcto, pero lento: la guarda contra el doble toque de `useAuthAction` (FE-1) evita ese caso.
- Correr el contrato completo contra Firebase: `DATA-6`.
- `/security-review` antes de mergear a `main`.

---

## 2026-12-12 · `DATA-4` — Login sobre Firebase Auth

**Autor:** Claude Opus 5.5 (servicio, mapeo de errores, tests y mutaciones) · **Estado:** completado en la rama `chore/fundaciones`; falta `/security-review` antes de mergear a `main`.

El puerto `AuthService` ya habla con Firebase Auth: email y contraseña, Google, recuperación, reautenticación, cierre de sesión y baja. `main.tsx` usa el servicio real; cuenta y ejercicios siguen provisorios hasta DATA-5/6.

**Decisiones:**
- **Cancelar Google devuelve `null`, no `CANCELLED`.** Lo dice el puerto y el DoD; 001 tech §4 hablaba de `CANCELLED` que «la UI ignora». Mismo efecto, menos casos en la UI. En la reautenticación (que no devuelve nada) sí sale `CANCELLED`.
- **«Usuario no encontrado» y «contraseña mala» se mapean al mismo `BAD_CREDENTIALS`**, también los códigos viejos (`auth/wrong-password`, `auth/user-not-found`) que el emulador sigue usando cuando la protección contra enumeración está apagada.
- **`auth/weak-password` y `auth/invalid-email` son `VALIDATION` con error de campo**, con los mismos textos de los esquemas Zod (`VALIDATION_MESSAGES` ahora se exporta).
- **El logout borra los datos locales aunque falle el cierre remoto** (`finally`). La baja, en cambio, borra lo local solo si la cuenta se borró: con `REAUTH_REQUIRED` la persona sigue adentro.
- **`db` es un getter en `FirebaseServices`.** `clearLocalData()` hace `terminate` + `clearIndexedDbPersistence` y crea una instancia nueva para el próximo login sin recargar. Consecuencia para DATA-5/6: los adaptadores leen `services.db` en cada operación, nunca lo guardan.
- **La detección de «app instalada» vive en la raíz de composición** (`display-mode: standalone` o `navigator.standalone` de iOS) y se inyecta; el servicio no toca `window`.
- **El alias no se guarda en Auth** (`updateProfile`): va al perfil de Firestore con `ensureSeeded`, que orquesta la sesión (FE-1).

**Tests:** 42 unit (tabla de códigos → `AppError`; flujos de Google con `firebase/auth` simulado: popup, redirect en standalone, popup bloqueado, tres códigos de cancelación; orden logout → borrado) y 8 de integración contra el emulador (verificación y reset vía el endpoint `oobCodes`, mismo mensaje para clave mala y email inexistente, `onChange`, reautenticación, baja, instancia de Firestore nueva tras el logout). Los unit se vieron fallar primero por el módulo inexistente; la integración se escribió junto con `clearLocalData`, así que se validó con mutaciones: 9, todas detectadas. En el navegador: registro real contra el emulador, email de verificación emitido, y tras el logout desaparece `firestore/[DEFAULT]/demo-rm-calculator/main` de IndexedDB.

**Deuda:**
- Errores del resultado del redirect de Google (p. ej. `USE_ORIGINAL_METHOD` al volver): nadie llama `getRedirectResult` todavía. Lo resuelve el contexto de sesión en `FE-1`.
- `ensureSeeded` tras registro y primer login con Google: orquestación en `FE-1`, repositorio en `DATA-5`.
- Activar «una cuenta por email» y la protección contra enumeración en el proyecto real, y plantillas de email en español: consola de Firebase, `INF-3` 👤.
- `/security-review` antes de mergear a `main`.

---

## 2026-12-12 · `DATA-3` — Security Rules de Firestore

**Autor:** Claude Opus 5.5 (reglas, tests y mutaciones) · **Estado:** completado en la rama `chore/fundaciones`; falta `/security-review` antes de mergear a `main` (CLAUDE.md).

Reemplaza el deny-all de INF-2 por R1–R5: cada usuario lee y escribe solo lo suyo, con forma, tipos y límites verificados en el servidor.

**Decisiones:**
- **La fecha se valida completa en las reglas.** Regex de formato más días por mes y años bisiestos (regla del siglo incluida) calculados en la regla. 004 tech §3 preveía caer a rangos 01–12/01–31 si no se podía; no hizo falta.
- **Una sola función de forma por documento para alta y modificación.** La modificación valida el documento resultante completo y agrega «`createdAt` igual al anterior». Así no se pueden agregar ni borrar campos (`deleteField`) al editar.
- **Toda modificación de ejercicio lleva `updatedAt = request.time`.** Una escritura que no lo toca se rechaza. Los adaptadores (DATA-6) tienen que incluir `serverTimestamp()` en cada update, también en el lote de `addEntry`.
- **El perfil no se puede listar ni editar**: `get` y `delete` de la dueña, `create` con forma exacta. Editar el alias queda fuera de alcance (R3).
- **Sin reglas sobre `{path=**}`**: las consultas collection group quedan negadas por defecto (R2), con test.
- **Los límites están literales en las reglas** (Rules no importa módulos) y los tests los leen de `src/domain/limits.ts`. Si un límite cambia en un solo lado, el gate falla.
- **Un `setDoc` sobre un documento existente es una modificación**, y la regla de `createdAt` inmutable lo rechaza. Los adaptadores crean con id nuevo; nunca «crean» encima.

**Desvíos:**
- **El test de integración de DATA-2 leía el perfil propio esperando `permission-denied`**, que solo valía con deny-all. Ahora lee el perfil de otro usuario.

**Tests:** 121 de reglas (más 1 de entorno). Matriz dueña / otro usuario / anónimo × get / list / create / update / delete para users, exercises y entries. Tablas de límites con máximo que pasa y máximo + 1 que falla. Campos extra y faltantes, tipos, `request.time`, `createdAt` inmutable, 15 fechas (bisiestos, 31 de abril, mes 13, formatos cortos) y collection group. Contra el deny-all fallaron primero los 34 casos que esperan éxito. 14 mutaciones de las reglas, todas detectadas: cualquier usuario como dueño, `createdAt` mutable en ejercicio y registro, sin días por mes, bisiesto sin regla del siglo, solo `hasOnly`, perfil editable, collection group abierto, rmKg 0, nombre de espacios, alias sin patrón, `updatedAt` libre, reps con decimales y comentario sin tope.

**Deuda:**
- `/security-review` antes de mergear a `main`.
- Desplegar las reglas al proyecto real → INF-3 / REL (requiere pedido explícito).


## 2026-12-12 · `DATA-2` — Inicialización de Firebase

**Autor:** Claude Opus 5.5 (implementación, tests y verificación en el navegador) · **Estado:** completado en la rama `chore/fundaciones`.

La app ya sabe inicializar Firebase: contra los emuladores en desarrollo y tests, contra el proyecto real con App Check en producción, con la caché offline persistente de la spec 006.

**Decisiones:**
- **Con emuladores, el proyecto es siempre `demo-rm-calculator`**, aunque `.env.local` traiga el id real. Así un `.env.local` de producción con `VITE_USE_EMULATORS=true` no puede mezclar entornos (Art. V).
- **Sin `VITE_USE_EMULATORS`, decide el modo de Vite:** emuladores en dev y tests, producción en el build. Un clon nuevo arranca sin crear `.env.local`. Un valor que no sea `true`/`false` falla en lugar de adivinar.
- **En producción la clave de App Check es obligatoria**, igual que las cinco variables del SDK. El error nombra todas las que faltan y apunta a `.env.example`.
- **Configuración pura separada de la inicialización.** `parseFirebaseEnv` se testea sin SDK; `initFirebase` recibe su resultado. `getFirebase()` lee `import.meta.env` una sola vez.
- **Puertos de los emuladores en `config.ts` con test de paridad contra `firebase.json`.** Si alguien cambia un puerto en un solo lugar, falla el gate.
- **Caché `memory` solo para los tests en Node.** La app usa `persistentLocalCache` con `persistentMultipleTabManager`.

**Desvíos:**
- **`main.tsx` todavía no inicializa Firebase.** Sin adaptadores no hay quién use los servicios, y cargarlos sumaría el SDK al bundle sin función. El «la app arranca contra emuladores» del DoD se verificó con un enganche temporal (no commiteado). El enganche real llega con DATA-4, junto con el primer adaptador.

**Tests:** 10 nuevos. 8 de configuración (paridad con `.firebaserc` y `firebase.json`, default por modo, emuladores ignoran el proyecto real, opciones de producción, variables faltantes nombradas, valor inválido) y 2 de integración contra emuladores (proyecto demo; alta en el emulador de Auth y `permission-denied` de las reglas locales). Se vieron fallar primero. Mutaciones: quitar `connectFirestoreEmulator` o `connectAuthEmulator` hace fallar la integración.

**Verificación en el navegador:** con los emuladores levantados, alta de usuario y lectura negada; IndexedDB `firestore/[DEFAULT]/demo-rm-calculator/main` creada; dos pestañas usando la caché a la vez sin error; todo el tráfico a 127.0.0.1.

**Deuda:**
- Enganchar `getFirebase()` en `main.tsx` cuando exista el primer adaptador → DATA-4.
- El impacto del SDK en el bundle se mide cuando entre al bundle → INF-4 / REL.


## 2026-12-12 · `INF-2` — Emuladores de Firebase y tests contra ellos

**Autor:** Claude Opus 5.5 (configuración y tests); el autor instaló Java 21 · **Estado:** completado en la rama `chore/fundaciones`.

Firebase corre local con el proyecto `demo-rm-calculator`, reglas deny-all, y `pnpm test` corre la suite entera dentro de los emuladores.

**Decisiones:**
- **Java 21 LTS (Temurin).** Es el mínimo de los emuladores y la versión que nombra su documentación. Queda primero en el PATH del sistema, por delante del Java 8 que sigue instalado.
- **Scripts de instalación de terceros denegados** (`allowBuilds` en `pnpm-workspace.yaml`): `@firebase/util` (autoinit de App Hosting, no se usa), `protobufjs` (chequeo de versiones) y `re2` (binding nativo opcional). Los emuladores y los tests andan sin ellos. pnpm 11 exige decidirlo explícitamente.
- **`@firebase/rules-unit-testing` entra en INF-2, no en DATA-3.** El DoD de INF-2 pide un test de reglas.
- **Proyecto `emulator` sin paralelismo entre archivos.** Todos comparten un emulador; `clearFirestore` antes de cada test.
- **El test de reglas también verifica que el proyecto sea `demo-`.** Si alguien cambia `.firebaserc` a un proyecto real, el gate falla (Art. V).
- **Reglas y `.firebaserc` se importan con `?raw`.** El proyecto no tiene `@types/node` y no hace falta sumarlo para leer dos archivos.

**Desvíos:**
- **Versiones más viejas que las del plan:** firebase-tools 15.37.0 (no 15.39.0) y firebase 13.4.0 (no 13.5.0). Las del plan tenían menos de dos semanas; `minimumReleaseAge` las rechaza. Actualizado `specs/000-fundaciones/plan.md`.
- **Corrección a la entrada de DATA-1:** la deuda del adaptador de ejercicios es de DATA-6 y la de la precarga de DATA-5. Decía DATA-4, que es AuthService.

**Tests:** 4 nuevos en el proyecto `emulator`: proyecto `demo-`, lectura anónima negada, lectura y escritura del dueño negadas. 487 en total. Se vio fallar el de lectura del dueño con una regla que la permite.

**Deuda:**
- La app de Claude heredó el PATH viejo: hasta reiniciarla, su shell y la config `emulators` de `.claude/launch.json` encuentran Java 8. En una terminal nueva anda.
- Cabeceras de hosting (CSP, caché, `no-cache` de `theme-init.js`) → INF-3.
- Reglas reales R1–R5 → DATA-3.


## 2026-12-12 · `DATA-1` — Contratos de datos, fake en memoria y test de contrato

**Autor:** Claude Opus 5.5 (diseño, implementación y tests) · **Estado:** completado en la rama `chore/fundaciones`.

Quedan definidos los puertos de cuenta y ejercicios, un backend en memoria que los cumple y un test de contrato que va a correr igual contra los adaptadores de Firebase.

**Decisiones:**
- **Las escrituras devuelven `Promise<WriteResult>`, no `WriteResult` directo.** `addEntry` y compañía leen el ejercicio antes de escribir (004 tech §2). La promesa resuelve cuando la escritura quedó aplicada en el dispositivo, también sin señal (de la caché). La espera del servidor es `synced`. Errores de validación y `LAST_ENTRY` rechazan la promesa externa, antes de escribir.
- **`exercises` se inyecta como fábrica por uid** (`exercises(uid)`). El puerto no recibe uid en cada método (000 §2); el repositorio se arma para el usuario con sesión.
- **La validación de las escrituras vive en el dominio** (`prepareCreate`, `prepareEntry`, `prepareName`, `prepareMeta`). El fake y el adaptador real normalizan y validan con el mismo código. Sin esto, el fake podría aceptar lo que Firestore rechaza.
- **Errores del primer registro con prefijo `entry.`** en `create` (`entry.rmKg`, `entry.date`), vengan de Zod o de `buildEntry`. En `addEntry`/`updateEntry` van sin prefijo. El formulario de alta tiene que mapearlos así (FE-3).
- **El fake simula la red** (`setOnline`). Sin señal aplica la escritura, emite `pending: true` y deja `synced` esperando; al volver la señal confirma y re-emite. `ensureSeeded` y `deleteAllData` rechazan con `NETWORK` sin señal.
- **`createExerciseSchema` agregado al dominio.** 003 tech §4 lo nombra y no existía.
- **`pendingAuth` pasa a `pending.ts` con los tres repositorios provisorios.** La sesión nunca se abre, así que los de datos no se usan.

**Desvíos:**
- **`updateMeta` exige los tres campos.** 003 tech §4 describe defaults para campos omitidos (gimnástico omitido mantiene el actual). `exerciseMetaSchema` (DOM) ya los pedía obligatorios, y EJE-A14 guarda los tres juntos siempre. Se mantiene el esquema; si aparece un caso de actualización parcial, se agrega ahí.

**Tests:** 33 nuevos (483 en total). El contrato tiene 19 casos. Cuenta: perfil vacío, precarga de 11 con 20 kg de hoy, idempotencia también en paralelo, borrado total. Ejercicios: alta, orden por nombre con acentos, validaciones sin escritura, modo gimnástico, renombrar, meta sin tocar registros, `current` en alta/edición/borrado de registros, desempate por `createdAt`, `LAST_ENTRY`, borrado, detalle inexistente, confirmación vista por un observador ya suscripto. Más 7 casos propios del fake (sin señal, pendiente por ejercicio, aislamiento por usuario, copias defensivas) y 7 de dominio (`createExerciseSchema` y `commands`). Mutaciones del fake: `createdAt` perdido al editar, sin `LAST_ENTRY`, `updateMeta` tocando `current`, lista sin ordenar, precarga no idempotente, `synced` que nunca confirma, `addEntry` sin recalcular, sin prefijo `entry.`, y confirmación sin re-emitir. Esa última sobrevivió al principio: los tests se suscribían de nuevo después de confirmar. Se reforzó el contrato suscribiendo antes de escribir.

**Deuda:**
- El adaptador de Firestore tiene que escuchar con `includeMetadataChanges: true`; si no, no pasa el caso del observador suscripto → DATA-6.
- `ensureSeeded` en paralelo con Firestore: el contrato exige exactamente un `created` → transacción en DATA-5.
- El fake no simula un rechazo del servidor (`synced` → `SYNC_FAILED` y reversión local). Se agrega si lo necesita el indicador de pendientes → DATA-6/FE-7.


## 2026-12-12 · `UI-4` — Componentes de dominio: filas, grilla de porcentajes y disco de carga

**Autor:** Claude Opus 5.5 (implementación, tests y verificación visual) · **Estado:** completado en la rama `chore/fundaciones`.

Las cinco piezas que usan las pantallas de Home, detalle y calculadora: fila de ejercicio, fila de historial, grilla de presets, disco de carga y escala de cinco pasos. Todavía no las monta ninguna página (FE-2 y FE-4).

**Decisiones:**
- **El modo del ejercicio decide qué valor se muestra, en las dos filas.** Un gimnástico con RM en kg muestra «Sin marca» o «— reps»; nunca cae al otro valor. Es EJE-A16 llevado a la vista. Se descartó «mostrar lo que haya», que mezclaría kg y reps en la misma lista.
- **Los componentes no calculan.** PercentGrid recibe los `chips` de `calculate` y LoadDial recibe el exacto solo cuando hay que mostrarlo (`showExact`). La regla de 0,004 kg vive en un solo lugar, el dominio.
- **`Icon` acepta `label`.** Los flags de dolor y observación son la única información de su tipo en la fila, así que son imagen con nombre («Genera dolor», «Tiene observación») en lugar de decorativos.
- **`loadLabel(level)` en el dominio.** LoadScale recibe un nivel, no un porcentaje (README del componente). La palabra sale de la misma tabla que `loadLevel`, no de una copia.
- **El chip del dial dice «Nivel N · carga palabra»** en minúscula, como el preview del design-system. El `aria-label` del disco sigue el preview («85 % de 165 kg: 140 kg, carga nivel 3»). Sin resultado dice «sin resultado».

**Desvíos:**
- **«85 % de 165 kg» con espacio antes del %.** CAL-A6 escribe «{pct}% de {RM} kg» y el design-system, que es canónico en lo visual, escribe «85 %» en el dial y en la grilla. Se sigue al design-system, que además es la norma del español. Si se prefiere sin espacio, cambian los dos previews y estos componentes juntos.
- **Reglas propias en `app.css`** para lo que `bundle.css` no define: color de los flags, «Sin RM» en caption `ink-dim`, comentario del historial truncado a una línea (lo pide el README y el bundle no lo hacía) y el bloque que centra el chip bajo el disco.

**Tests:** 42 nuevos (450 en total). Cubren el link de toda la fila, «Sin RM»/«Sin marca», fechas y cifras es-AR, aria-pressed, badge «Vigente», «— reps», presets 65–95 con su peso y tick, aria-label del disco, arco a 0/85/100/150 %, nivel 5 por encima de 100 %, CAL-A9 (57,5 con exacto 58; 56,25 sin ruido binario), escala encendida hasta el nivel, y que bundle.css apague la transición del arco con movimiento reducido. Todos se vieron fallar primero. Mutaciones detectadas: sacar el tope de 100 %, invertir el arco, elegir el valor por dato en vez de por modo (en las dos filas) y borrar la regla de movimiento reducido.

**Verificación visual:** a 320 y 360 px, claro y oscuro, con un showcase temporal que no se commitea. Sin desborde horizontal, celdas de porcentaje de 54 px, filas de 60–81 px, sin errores de consola. Elegir 95 % y otro registro del historial recalcula disco, chip y escala.

**Deuda:**
- La fila de ejercicio desborda dentro de un `display: grid` con pista `auto` (el nombre `nowrap` ensancha la pista). La lista de la Home tiene que ser columna flex o `minmax(0, 1fr)` → FE-2.
- Las pantallas que montan estos componentes → FE-2 (Home) y FE-4 (detalle y calculadora).


## 2026-12-12 · Decisión — Pastillas del selector de acento a 44 px

**Autor:** Braian (decisión) · Claude Opus 5.5 (cambio) · **Estado:** aplicado en la rama `chore/fundaciones`.

`.bv-swatch` pasa de 32 px a `size-control-md` (44 px), el mínimo táctil, igual que la opción de Segmented. Cambio en `design-system/components/bundle.css` y regla nueva en el README de AccentPicker; copia resincronizada, con test que exige el token.

**Consecuencia:** el panel «Color de la app» pasa a ~286 px. Anclado al botón de paleta se salía por la izquierda a 320–360 px, así que ahora se ancla al grupo de acciones del header (`.bv-header__actions` con `position: relative` en `app.css`) y queda alineado al borde derecho de la columna.

**Verificado:** a 320 px el panel va de 18 a 304 px, sin scroll horizontal, y las cinco pastillas miden 44 px.

---

## 2026-12-12 · `UI-3` — Shells, router y guardas

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`.

Router con el mapa de pantallas de la spec 000, guardas de sesión, `SessionProvider`, `ThemeProvider` (spec 007 §3), header con selector de acento, alternador de tema y acceso a «Tu cuenta», `AuthLayout`, `ButtonLink` y la 404. Las pantallas todavía son provisorias («Pantalla en construcción (FE-n)»).

**Decisiones:**
- **Se adelanta parte de `DATA-1`:** el puerto `AuthService` (firmas exactas de 000 tech §2), `FakeAuthService` y `RepositoriesContext` con `auth`, porque el DoD pide tests con el fake. El resto de los puertos sigue en `DATA-1`.
- **`pendingAuth` provisorio en `main.tsx`:** un `AuthService` sin backend, siempre sin sesión, para que la app arranque hasta `DATA-3`. No tiene cuentas ni guarda nada; sus métodos rechazan con `AppError` `ERROR`.
- **El destino recordado se valida** (`safeRedirect`): solo rutas internas; se rechazan URLs absolutas, `//host` y `/\host` (open redirect) y volver a `/login`, `/register` o `/recover` (bucle). Se conserva query y hash.
- **La vuelta tras el login la hace la guarda de invitado**, no la pantalla: al cambiar la sesión, `RequireGuest` navega al destino. `FE-1` no tiene que acordarse.
- **El tema y el acento se guardan solo cuando la persona los cambia.** La spec 007 §3 persiste en un efecto, lo que fijaría la preferencia del sistema en la primera visita y dejaría de seguirla; APA-A1 pide recordar «la elección».
- **AccentPicker: conflicto spec ↔ design system.** La spec pide un menú de filas con nombre y check; el design system (canónico en lo visual) pide la grilla de pastillas. Va el panel «Color de la app» con la grilla, cada pastilla con su nombre como etiqueta accesible y `aria-pressed`. Es un panel con posición absoluta dentro del header, con cierre al elegir, con Escape (el foco vuelve al botón) y con mousedown afuera. No usa `popover` + anchor positioning: anchor positioning no tiene soporte en Firefox y habría que sumar polyfills. Siguiendo la guía de modern-web-guidance, **sin `aria-haspopup`** (la spec lo pedía): promete un `role="menu"` con navegación por flechas que no existe. Grupo nativo con `<fieldset>` + `<legend>`.
- **Etiquetas con el texto literal de la spec** («Cambiar color de la app», «Usar tema oscuro/claro»), no las del preview del design system.
- **Ícono `user` agregado al set** (`design-system/assets/Icons/user.svg`, de Feather, como permite su README) para el acceso a «Tu cuenta» que pide la spec 002 CTA-A1. El README del set pasa a 18 íconos.
- **Una sola suscripción a `AuthService`** para toda la app (test: se suscribe una vez y se desuscribe al desmontar).

**Tests:** 406 en total (55 nuevos). Mutaciones detectadas: destino sin recordar, `//` permitido, auth como destino, guarda sin estado de carga, acento sin re-derivar al cambiar tema, clic adentro del selector que lo cierra.

**Verificado en el navegador integrado (360 px):** `/exercises/abc` sin sesión → `/login` con `from` recordado; 404 con su texto; con sesión simulada: `/login` → `/`, panel de acento dentro del viewport con foco en la opción actual, elegir/Escape/afuera cierran y el foco vuelve, el cambio de tema re-deriva el acento (magenta claro `#cc00b4`) y sobrevive la recarga, «Tu cuenta» lleva a `/cuenta`. Sin errores de consola.

**Bundle:** 104,3 KB gz de JS (antes 68,6). React Router pesa más que los ~15 KB que estimó el plan de 000; queda para revisar con code splitting en `REL`.

**Deuda:**
- ~~Pastillas del selector de acento de 32 px~~ → subidas a 44 px (entrada siguiente arriba).
- Páginas provisorias → `FE-1`..`FE-6`.
- `pendingAuth` → reemplazar por el adaptador de Firebase en `DATA-3`.
- Botón de instalar del header (slot `install`) → `FE-8`.
- Peso del router → `REL`.

---

## 2026-12-12 · Decisión — Arreglos de Field y Spinner al design system

**Autor:** Braian (decisión) · Claude Opus 5.5 (cambio) · **Estado:** aplicado en la rama `chore/fundaciones`.

Los dos huecos de `bundle.css` detectados en `UI-2` pasan de `src/styles/app.css` al original en `design-system/components/bundle.css`:
- `.bv-field__error` y `.bv-field__help` con `margin: 0`: el espacio con el control lo da el `gap` de `.bv-field` (6 px), no el margen del `<p>`.
- `.bv-button .bv-spinner { color: inherit; }`: dentro de un botón el spinner toma su color (`on-accent` en el primario), como ya decía el README de Spinner.

**Tests:** los de `bundle.css` exigen las dos reglas en la copia (y la igualdad de copias, en el original); uno nuevo prohíbe que `app.css` las repita. `app.css` queda solo con la capa del `<dialog>`.

**Sin verificación visual nueva:** las reglas son las mismas que se vieron en el navegador en `UI-2`; solo cambiaron de archivo.

---

## 2026-12-12 · Decisión — Segmented a 44 px

**Autor:** Braian (decisión) · Claude Opus 5.5 (cambio) · **Estado:** aplicado en la rama `chore/fundaciones`.

La opción de `Segmented` pasa de 32 px a `size-control-md` (44 px), el mínimo táctil de la regla 9 de `CLAUDE.md`: es el selector de redondeo de la calculadora y se toca con una mano entre series. La pista queda en 50 px.

**Cambios:** `design-system/components/bundle.css` (`.bv-segmented label`) y la regla nueva en `design-system/components/Segmented/README.md`; copia resincronizada con `pnpm sync:ds`. Un test en `src/styles/styles.test.ts` exige el token en la copia, y el de igualdad de copias obliga a que el original diga lo mismo.

**Verificado:** en el navegador integrado a 360 px, las cuatro opciones miden 44 px.

**Sin cambio:** IconButton y Button `sm` (36 px) siguen como los fija su README. Los dos arreglos de `app.css` se subieron después (entrada siguiente arriba).

---

## 2026-12-12 · `UI-2` — Componentes base

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`.

Button, IconButton, Spinner, Field y Check, Card, Alert, Badge, Skeleton, EmptyState, BackLink, Segmented, Modal, ConfirmDialog, Icons y Logo, todos sobre las clases de `bundle.css`. Los que tienen comportamiento se escribieron test primero; las guardas críticas se probaron con mutaciones.

**Decisiones:**
- **Modal sobre `<dialog>` nativo con `showModal()`** (guía `dialog` de modern-web-guidance): el navegador pone la página inerte, atrapa el foco, maneja Escape y devuelve el foco al disparador; sin `role`, `aria-modal` ni trampa de foco a mano. El `<dialog>` es una capa transparente a pantalla completa que envuelve el `.bv-modal` de `bundle.css`, así el velo y la hoja (abajo en teléfono, centrada desde 640 px) salen del design system sin tocarlo, y el toque en el velo cierra también en Safari, que no soporta `closedby`. Un arrastre que empieza en el panel y termina en el velo no cierra.
- **Sin bloqueo de scroll en `html`/`body`.** La guía lo prohíbe (salto de layout, rompe `sticky`); se contiene con `overscroll-behavior` en el diálogo y su `::backdrop`. Es mejora progresiva: en Safari el scroll sobre el velo todavía puede mover la página de atrás, aunque esté inerte.
- **El modal es controlado por el padre** (`open` / `onClose`): Escape, el velo y «Cerrar» piden cierre, el padre decide. Con `dismissible={false}` (un ConfirmDialog en carga) se ignoran los tres.
- **La acción segura recibe el foco con `data-autofocus`**: React no escribe el atributo `autofocus` en el DOM, así que `showModal()` enfocaba «Cerrar». Visto en el navegador: el foco cae en «Cancelar».
- **Button en carga queda `aria-disabled`, no `disabled`**: sigue enfocable y anuncia su etiqueta («Guardando…»). El componente frena el clic además del CSS, porque `pointer-events: none` no detiene el teclado ni el Enter de un campo, que dispara un clic sintético en el submit. La mutación que quita ese `preventDefault` hace fallar el test del formulario.
- **Field con render-prop** (`{(control) => <input {...control} />}`) en vez de `cloneElement`: se ve qué recibe el control y sirve igual para input, textarea y select. Con error, la ayuda desaparece y el error describe al control.
- **Íconos inline con test de paridad** contra `design-system/assets/Icons/*.svg`: un ícono que se desvía del set falla.
- **`src/styles/app.css` para adaptaciones propias**: solo tokens, con test que prohíbe hex y funciones de color.

**Desvíos (huecos de `bundle.css`, corregidos en `app.css`, pendientes de subir a `design-system/`):**
- `.bv-field__error` y `.bv-field__help` son `<p>` sin `margin: 0`: el mensaje quedaba a 19 px del control en vez de los 6 px del `gap` de `.bv-field`. El preview del design system tiene el mismo hueco.
- `.bv-spinner` fija `color: var(--ink-muted)`, pero su README pide heredar el color del padre (`on-accent` dentro de un primario). Dentro de un botón ahora hereda.

**Para decidir (👤):** la opción de **Segmented mide 32 px** de alto (38 con la pista), por debajo del mínimo táctil de 44 px de la regla 9 de `CLAUDE.md`. Es el selector de redondeo de la calculadora, que se usa con una mano entre series. IconButton (36 px) y Button `sm` (36 px) también quedan abajo, pero sus README lo fijan a propósito. No se tocó el design system sin decisión.

**Tests:** 351 en total (72 de componentes). jsdom no implementa `showModal`: shim mínimo en `src/test/dialog.ts`; el foco atrapado, Escape, la devolución del foco y el velo se verificaron en el navegador integrado. Mutaciones detectadas: submit en carga, nombres compartidos entre dos Segmented, velo sin la guarda de arrastre, `dismissible` ignorado, foco inicial, coordenada de un ícono.

**Deuda:**
- ~~Subir los dos arreglos de `app.css` al design system~~ → hecho, ver «Arreglos de Field y Spinner al design system».
- ~~Altura de Segmented~~ → resuelta (44 px), ver entrada siguiente.
- `ButtonLink` (un `<a>` con las clases de Button) → `UI-3`, cuando haya router.

---

## 2026-12-12 · `UI-1` — Tokens, fuentes y anti-parpadeo

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`.

La app ya pinta con el design system: `tokens.css` y `bundle.css` copiados desde `design-system/`, Archivo e IBM Plex Mono servidas desde el propio origen, y `public/theme-init.js` aplicando tema, `theme-color` y acento guardados antes del primer pintado.

**Decisiones:**
- **Se actualizó `design-system/` con los `accent-ink` de `DOM-8`** (aprobado por el autor): `tokens.css`, `tokens.json`, la tabla y la regla de `02-acento.md` («contra `raised` en los dos temas»), `04-implementacion.md` y la fila de accesibilidad del README. Un test compara la tabla del markdown con `deriveAccent`, así que la documentación no puede volver a desviarse del runtime.
- **Copias con `pnpm sync:ds`, nunca a mano.** Un test exige que `src/styles/tokens.css` y `bundle.css` sean idénticos a su original, que el acento por defecto de los bloques claro y oscuro sea `deriveAccent('cyan', tema)` y que `bundle.css` no tenga hex crudos. Se probó editando la copia a mano: el test falla.
- **Fuentes con Fontsource** (`@fontsource/archivo` y `@fontsource/ibm-plex-mono` 5.3.0, solo el subset latin de los pesos que usa el design system) en vez de bajar woff2 sueltos a `public/fonts/`: versionadas, con hash en el nombre y cacheables. Siguen siendo self-hosted (CSP `'self'`, offline).
- **`theme-init.js` duplica la matemática del acento a propósito**: corre antes del bundle, no puede importar `accent.ts`. La paridad la cuida `src/app/themeInit.test.ts`, que ejecuta el script en jsdom para los 5 acentos × 2 temas. Mutaciones probadas y detectadas: pasos de `accent-ink` cambiados y almacenamiento vacío tratado como «sin preferencia».
- **Sin `localStorage` disponible, claro y cian**, aunque el sistema esté en oscuro: si no se puede leer la preferencia guardada, no se adivina. Un acento guardado inválido (`orange`, `CYAN`, vacío) también cae en cian.
- **Claves de la spec 007 corregidas** en DEC-3 (`cyan|green|magenta|red|lime`): se usan esas, en inglés, como los ids de `ACCENTS`.

**Desvíos:**
- **Vitest entregaba los `.css?raw` vacíos** (no procesa CSS por defecto), y los tests de paridad de estilos pasaban comparando vacío con vacío. Se activó `css.include` en `vitest.config.ts` y se agregó una guarda de largo mínimo en cada test que lee archivos crudos.
- **El DoD pedía verificar sin FOUC con throttling en `chrome-devtools`.** Se verificó en el navegador integrado, sin throttling: tras recargar con oscuro + rojo guardados, `theme-init.js` se pide antes que `main.tsx`, y `data-theme`, las variables y `theme-color` ya están aplicados. Al ser un script clásico síncrono en `<head>`, frena el parseo antes del `<body>`, así que la red lenta no cambia el orden. La prueba con throttling queda para `REL-1`, contra el build servido.

**Tests:** 276 en total (18 nuevos de `theme-init.js`, más los de estilos y la tabla del design system). Build: 68,6 KB gz de JS, 4,7 KB gz de CSS, 5 woff2.

**Deuda:**
- Servir `theme-init.js` con `Cache-Control: no-cache` en `firebase.json` → `INF-3`.
- Recarga con throttling y Lighthouse contra el build → `REL-1`.
- En `pnpm dev` el CSS lo inyecta JS (no así en el build); no afecta el tema porque lo pone `theme-init.js`, pero puede verse un instante sin estilos en desarrollo.

---

## 2026-12-12 · `DOM-1` a `DOM-8` — Dominio puro

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`, un commit por tarea.

Toda la lógica sin I/O que necesitan las pantallas y la capa de datos: límites y esquemas, errores, formato, alias, ejercicios, registros, calculadora, nivel de carga y acento. 250 tests de dominio, cada uno visto fallar antes de existir el código, y al menos una mutación por módulo con lógica no trivial.

**Decisiones:**
- **`accent-ink` sigue la regla escrita del design system, no los hex de su tabla.** La tabla de `design-system/02-acento.md` no sale de su propia regla («oscurecer hacia negro hasta 4,5:1»): verde (`#00810d`) y magenta (`#ca00b1`) no se alcanzan con ninguna mezcla hacia negro, y cian y rojo quedan uno o dos puntos más oscuros de lo necesario. Se implementó la regla con pasos de 1 %. `accent` y `accent-strong` sí coinciden exacto con la tabla, y `on-accent` es `#0a0a0a` en los cinco.
- **`accent-ink` se mide contra `raised` también en oscuro.** El design system lo mide contra `surface` en oscuro, y con eso el rojo queda en **4,29:1 sobre `raised`**, por debajo de AA, aunque `tokens.css` dice que llega a 4,5 «sobre base, surface y raised». Medido contra el peor fondo, el rojo oscuro pasa de `#ff1a1a` a `#ff2f2f`; los otros cuatro no cambian. Valores resultantes (claro / oscuro): cian `#007b91` / `#1adcff`, verde `#00820c` / `#1aff2f`, magenta `#cc00b4` / `#ff1ae4`, rojo `#e00000` / `#ff2f2f`, lima `#627800` / `#d5ff1a`.
- **Mensajes de validación de cuenta** («Entre 2 y 40 caracteres», «Ingresá un email válido», «Entre 8 y 128 caracteres», «Ingresá tu contraseña»): las specs no los fijan. El login no revela reglas de longitud; solo pide que haya contraseña.
- **`Infinity` y `NaN` como kg dan «Ingresá un número mayor a 0»**, no «Valor fuera de rango»: Zod 4 los trata como no-número y no son algo que la persona tipee.
- **`registerSchema` muestra todos los errores juntos sin configuración extra:** en Zod 4 el `refine` del objeto corre aunque fallen longitudes de otros campos. Se había agregado `when`, la mutación mostró que sobraba y se sacó.
- **Guarda de prototipo en `techniqueImageFor`** (`Object.hasOwn`): sin ella, un ejercicio llamado «constructor» encontraba algo. Misma lección que `SH-2` de bv-bahia-archers-league.
- **`vi.stubEnv('TZ')` en vez de `@types/node`** para probar la fecha local: una dependencia menos.
- **`buildEntryPayload` lanza `AppError` `VALIDATION`** en vez de devolver un resultado: la UI ya maneja errores de campo así para todo lo demás.
- **Modelos en `src/domain/models.ts`** (`Exercise`, `RmEntry`, `Current`, `ExerciseListItem`); `createdAt` de un registro en milisegundos.

**Desvíos:** `design-system/02-acento.md` y el comentario de `--accent-ink` en `tokens.css` quedan desactualizados respecto de los valores de runtime; se corrigen en `UI-1`, cuando se copia `tokens.css` a `src/styles/` y se escribe el test de paridad con `theme-init.js`.

**Tests:** 251 en total (250 de dominio + el de la app). Mutaciones probadas y detectadas: `todayLocal` con UTC, `normalize` y corte de sustitutos en el alias, `hasOwn` en imágenes, desempate por `createdAt`, resultado con % inválido.

**Deuda:**
- Actualizar la tabla de `design-system/02-acento.md` y `tokens.css` con los `accent-ink` nuevos → `UI-1`.
- `pnpm test` sigue sin emuladores → `INF-2` (Java 21).

---

## 2026-12-12 · `INF-1` — Repositorio, dependencias y gate

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`.

Proyecto Vite + React + TypeScript en un solo paquete, con Biome, Vitest y Testing Library. El gate corre en verde con un primer test de la app, que se vio fallar antes de existir el código. `pnpm dev` levanta en :5173 desde el `launch.json`.

**Decisiones:**
- **Ninguna dependencia con menos de dos semanas publicada**, la regla de bv-bahia-archers-league, ahora **impuesta por pnpm** con `minimumReleaseAge: 20160` y `minimumReleaseAgeStrict`. pnpm 11 había agregado sola una excepción para Biome 2.6.11, que salió hoy: se borró la excepción y se bajaron cinco paquetes a la última versión de antes del 2026-11-28 (React Router 8.5.3, Vite 8.4.0, plugin-react 6.3.0, jsdom 31.0.1, user-event 14.6.13; Biome 2.6.9). El lockfile se regeneró de cero porque también había transitivas nuevas (`whatwg-url`).
- **TypeScript 7 (el compilador nativo).** Es la `latest` estable desde julio, el lenguaje es el mismo y el typecheck es mucho más rápido. Ninguna herramienta del proyecto usa la API de TS en JS (Vite y Vitest transpilan con su propio motor), así que no hay riesgo de compatibilidad. Si apareciera uno, la vuelta atrás es la 5.9.
- **La regla de capas la hace cumplir Biome**, no solo la revisión: `noRestrictedImports` prohíbe `firebase`, `firebase/*` y `@firebase/*` fuera de `src/data/firebase/` y de `tests/`. Se probó con un archivo de muestra en `src/ui/`.
- **Biome no formatea markdown.** En la 2.6 alinea las tablas y reescribía `CLAUDE.md` y la documentación; se excluyó `**/*.md`.
- **`.gitattributes` con `eol=lf`**, para cortar los avisos de CRLF y que el repo sea igual en Windows y en CI.
- **`src/domain/brand.ts`** junta nombre y frase de la marca: `DEC-2` se resuelve cambiando un solo archivo (más el `<title>` de `index.html`).

**Desvíos:** el plan decía Node 22 y se usa 24, la versión instalada, que ya es LTS.

**Tests:** 1 (el título de la app). Bundle inicial: 68,6 KB gz, casi todo React.

**Deuda:**
- `pnpm test` todavía no corre contra emuladores: `INF-2` lo envuelve con `firebase emulators:exec` y suma el proyecto `emulator`. Bloqueado por Java 21 (la máquina tiene Java 1.8).
- El `<title>` de `index.html` repite el nombre de la marca. Lo unifica `FE-8` al generar el manifest.

---

## 2026-12-12 · `DEC-3` — Enmienda v2: Firebase y el design system nuevo pasan a la constitución

**Autor:** Claude Opus 5.5 · **Estado:** completado en la rama `chore/fundaciones`. Solo documentación.

Las decisiones de `DEC-1` quedan escritas donde mandan: la constitución y las specs afectadas.

**Decisiones:**
- **Se enmienda en el lugar, marcando `(enmienda v2)`**, en vez de reescribir criterios en silencio. Los IDs (`CAL-A7`, `APA-A4`) no cambian, así la trazabilidad criterio → test sigue igual.
- **`specs/design-system.md` no se borra:** queda como histórico, con la lista de secciones que siguen vigentes porque `design-system/` no las cubre (ritmo de espaciado, mecánica anti-parpadeo, patrones de interacción, localización).
- **CAL-A7 cambia de tres etiquetas a cinco niveles** («Carga liviana / media / pesada» con cortes 70/90 pasa a Liviana / Moderada / Media / Pesada / Máxima con cortes 60/75/85/94), con chip de número + palabra obligatorio.
- **`accent-ink` se suma a las variables que aplica el script anti-parpadeo** (eran 4, ahora 5).

**Deuda:**
- La clave `bv-accent` guarda ahora ids `cyan|green|magenta|red|lime`. No hay usuarios previos, así que no hace falta migrar valores viejos (`orange`, …); si aparece uno, se cae al default. Lo cubre el test de `UI-1`.

---

## 2026-12-12 · `DEC-1` — Arranque: plan de acción, decisiones de fundaciones y configuración de Claude Code

**Autor:** Claude Opus 5.5 · **Estado:** completado. Sin código de producción todavía.

El repo arranca con `specs/` (funcionales y técnicas, agnósticas de stack) y `design-system/` traídos de bv-cross. Se escribió el plan de acción por fases, el `CLAUDE.md`, la configuración de Claude Code y esta bitácora.

**Decisiones** (consultadas con el autor):
- **Firebase como plataforma única** (Auth + Firestore + Hosting), cliente directo bajo Security Rules, **sin Cloud Functions**. Cubre todo lo que pide la spec 006 §1 (caché persistente multi-pestaña, escrituras encoladas, `hasPendingWrites`) sin construir una capa offline propia, y deja a la constitución Art. V con un solo proveedor. `deleteAllData` se hace desde el cliente en lotes: una Function o la extensión "Delete User Data" serían un segundo servicio.
- **Identidad: Google + email/contraseña**, la spec 001 completa. Se evaluó quedarse solo con Google (menos pantallas y superficie) y el autor eligió mantener email.
- **Estilos: CSS propio** con `tokens.css` + `bundle.css` del design system, sin Tailwind. `bundle.css` ya está escrito solo con tokens y con clases `bv-*`, así que los componentes React solo emiten clases. Una dependencia menos (Art. III).
- **Desde cero.** bv-cross local tiene buena parte de la migración a Firebase hecha (dominio, auth, puertos, páginas con tests), pero el autor prefiere reescribir siguiendo las specs. Se usa solo como consulta; nada se copia.
- **`design-system/` es canónico en lo visual** y manda sobre `specs/design-system.md`. Es la versión más nueva y contradice a la spec en varios puntos (ver Desvíos). La enmienda formal queda en `DEC-3`.
- **Fuentes self-hosted** (Archivo, IBM Plex Mono). El design system dice "desde Google Fonts", pero la CSP de `000 tech §8` pide `font-src 'self'` y la app tiene que abrir offline. Servirlas desde el mismo origen cumple las dos cosas.
- **Proyecto sin monorepo:** no hay servidor propio, así que un solo paquete Vite alcanza.
- **Región propuesta `southamerica-east1`** (São Paulo), la más cercana a Argentina. **Es irreversible**: se confirma al crear el proyecto (`INF-3`).
- **Nombre y marca: abiertos** (`DEC-2`). "BV Cross" queda de placeholder, centralizado en un solo módulo para cambiarlo de una vez.

**Desvíos** entre `design-system/` y las specs (se resuelven a favor de `design-system/`, formalizado en `DEC-3`):
- Paleta blanco/negro (`base` `#ffffff` / casi negro) en lugar de crema/verdosa.
- **5 acentos neón con cian por defecto**, no 6 con naranja. APA-A4 pasa de "6 opciones" a 5. `accent-ink` se deriva iterando hasta 4,5:1 y no con un `mix` fijo.
- Tipografía Archivo + IBM Plex Mono tabular; se retira la serif display.
- Escala de carga `load-1..5` con cortes 60/75/85/94 % (`design-system/03-carga.md`) en lugar de la escala HSL de spec 005 §3.
- Foco monocromo (`focus`) en lugar del anillo de acento al 50 %.

**Configuración de Claude Code:**
- `CLAUDE.md` con reglas, fuentes de verdad, skills por momento y errores típicos del dominio.
- `.claude/settings.json`: permisos de comandos de pnpm, emuladores y git de lectura; `firebase deploy` y `git push` piden confirmación; leer `.env*` y credenciales de servicio está denegado.
- `.mcp.json`: MCP oficial de Firebase (`firebase-tools mcp`), verificado que arranca. Con `cmd /c` porque es Windows nativo.
- `.claude/launch.json`: `app` (:5173), `emulators` (UI :4000), `preview` (:4173).
- Skill de proyecto `/cerrar-tarea`: gate + marcar el plan + entrada en esta bitácora.

**Deuda / pendientes del autor:**
- 👤 **Instalar Java 21**: el emulador de Firestore lo necesita y hoy no está en la máquina. Bloquea `INF-2`.
- 👤 Crear el proyecto Firebase real (`INF-3`).
- 👤 Autorizar el MCP `context7` (`/mcp`) y reconectar el MCP de GitHub, que falló con un error de autorización.
- Confirmar el nombre del producto (`DEC-2`) antes de `FE-8` (manifest).
