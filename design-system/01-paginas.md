# Páginas

Las ocho rutas del producto siguen siendo las mismas. Esta es la composición de cada una con los componentes de este sistema: qué bloques lleva, en qué orden y qué cambia respecto del diseño anterior (crema + naranja + serif).

| Ruta | Pantalla | Shell |
|---|---|---|
| `/login` | Iniciar sesión | `AuthLayout` |
| `/register` | Crear cuenta | `AuthLayout` |
| `/recover` | Recuperar cuenta (3 pasos) | `AuthLayout` |
| `/` | Mis ejercicios | `AppHeader` + columna |
| `/exercises/new` | Nuevo ejercicio | `AppHeader` + columna |
| `/exercises/:id` | Detalle y cálculo de carga | `AppHeader` + columna |
| `/exercises/:id/edit` | Editar ejercicio | `AppHeader` + columna |
| `*` | No encontrada | columna centrada |

---

## `/login` — Iniciar sesión

`AuthLayout` con logo `lg`, `title-lg` «Iniciá sesión» y subtítulo «Tus RMs y cargas, listos para entrenar.».

1. `Alert` de error, si la API lo devolvió.
2. `Field` Alias (`autocomplete="username"`, sin autocapitalizar).
3. `Field` Contraseña (`type="password"`, `autocomplete="current-password"`).
4. `Button` `primary` `lg` a ancho completo: «Entrar», con `Spinner` mientras valida.
5. Link centrado «¿Olvidaste tu contraseña?» en `ink-muted` → `/recover`.
6. Pie: «¿No tenés cuenta? **Creá una**» con el link en `accent-ink` → `/register`.

**Cambia:** el fondo crema pasa a `base` blanco puro (negro en oscuro); el título deja la serif y va en `sans` 600; el link del pie es el único acento de la pantalla y ya no es naranja de relleno sino `accent-ink`; los inputs ganan borde `line-control` (3:1) y el foco pasa de halo naranja a anillo monocromo.

## `/register` — Crear cuenta

`AuthLayout`, título «Creá tu cuenta».

1. `Alert` de error general.
2. `Field` Alias con verificación en vivo: `help` «Verificando…», o «Disponible» como `Badge` `ok`, o `error` «Ese alias ya está en uso» / regla de formato.
3. `Field` Contraseña y `Field` Repetir contraseña (error «Las contraseñas no coinciden» bajo el segundo).
4. `Field` tipo `select` con la pregunta de seguridad, y `Field` con la respuesta.
5. `Button` `primary` `lg` «Crear cuenta».
6. Pie: «¿Ya tenés cuenta? **Entrá**».

**Cambia:** el estado del alias se muestra con los tres canales del sistema (texto de ayuda, `Badge ok`, error en `danger`), no sólo con color; el `select` usa `appearance: none` con el chevron del set.

## `/recover` — Recuperar cuenta

Tres pasos, cada uno un `AuthLayout` completo, sin barra de progreso.

1. **Paso 1** — título «Recuperá tu cuenta», subtítulo «Ingresá tu alias y te mostramos tu pregunta de seguridad.»: `Field` Alias + `Button` `lg` «Continuar».
2. **Paso 2** — subtítulo con el alias entre comillas angulares: la pregunta en una `Card`, `Field` respuesta, `Field` nueva contraseña, `Field` repetir, `Button` `lg` «Cambiar contraseña».
3. **Paso 3** — título «Contraseña actualizada», `Alert` `ok` y `Button` `lg` «Ir a iniciar sesión».

**Cambia:** nada estructural. El paso 3 usa `Alert` `ok` en lugar de texto suelto.

## `/` — Mis ejercicios

`AppHeader` (logo · nombre · instalar · estadísticas · cuenta) y columna con `space-5` entre bloques.

1. Encabezado: eyebrow `caption` «Hola, {alias}» en `ink-muted` sobre `h1` `title-xl` «Tus ejercicios» y, a la derecha, `IconButton` `plus` «Nuevo ejercicio» con `data-tone="accent"`, siempre visible y alineado al borde de la lista (enmiendas 2026-12-22, `FE-41` y `FE-45`).
2. `Alert` si falló la carga.
3. Mientras `items === undefined`: tres `Skeleton` de 81px, el alto de `ExerciseRow` con fecha.
4. Con lista vacía: `EmptyState` con `barbell`, «Todavía no cargaste ejercicios» y `ButtonLink` «Nuevo ejercicio». Es la única pantalla con dos rellenos de acento, y hacen lo mismo.
5. Con datos: lista de `ExerciseRow` separadas `space-2.5`. Primero los que tienen marca y después, bajo el título `title-md` «Sin marca», el resto (spec 015); con un solo grupo no hay título. Con «Ordenar por» en «Sin marca» los grupos se dan vuelta y los dos llevan título (enmienda 2026-12-31, `FE-67`). Cada una con el nombre y sus flags al lado (`zap` dolor en `danger`, `message-square` observación en `ink-dim`); debajo la fecha de la marca; y al final un renglón fijo de tags: `Badge` neutro de origen, «Box» si lo cargó la profe o «Propio» con ícono `user` si lo cargó el atleta (enmienda 2026-12-23, `FE-62`), y `Badge` neutro «Nuevo» si el profe lo sumó y todavía no tiene marca. A la derecha, el valor en `tabular-nums` (kg o reps).
6. ~~CTA flotante al pie~~ (retirado el 2026-12-22, `FE-41`): la lista llega hasta abajo, con `space-6` de aire y `env(safe-area-inset-bottom)`.

**Cambia:** los valores pasan a cifras de ancho fijo (`tabular-nums`) y alinean en columna; el hover de la fila ya no tiñe el borde de acento sino de `line-control`; el CTA conserva la sombra pero ahora es `shadow-pop` sin tinte de color.

## `/exercises/new` — Nuevo ejercicio

1. `PageHeader`: «‹» a Ejercicios y «Nuevo ejercicio» (enmienda 2026-12-22, `FE-40`; también en las demás páginas).
2. `Alert` de error general.
3. `Field` Nombre (`maxLength` 60, `autoFocus`), placeholder «Ej: Clean, Back squat, Muscle-up…».
4. `Field` checkbox `--boxed` «Ejercicio gimnástico» con su hint: al activarse, el bloque de RM se reemplaza por el de repeticiones.
5. Campos del registro (`EntryFields`): RM en kg **o** máximo de reps, fecha (hoy por defecto) y comentario opcional.
6. `Field` textarea «Observación (opcional)», hasta 500 caracteres.
7. `Field` checkbox `data-tone="danger"` «Genera dolor» con hint «(lesión o molestia)».
8. `Button` `primary` `lg` a ancho completo «Guardar ejercicio».

**Cambia:** los dos checkbox usan el mismo `.bv-check` (antes eran un `accent-[var(--color-accent)]` nativo y un peer-checked a mano); el tilde del de dolor va en `danger` con `on-danger`.

## `/exercises/:id` — Detalle y cálculo de carga

La pantalla donde vive el producto. Orden de arriba a abajo (enmienda 2026-12-23, `FE-54`): card de base, `Alert` de dolor, dial, porcentajes, porcentaje personalizado y redondeo, «Compartir mi RM» (enmienda 2026-12-31, `FE-71`), «Mis notas», «Notas de la profe», «Mis Series», formulario de registro si está abierto, «Estimación de RM» e «Historial».

1. `PageHeader`: «‹» a Ejercicios, el nombre y los `IconButton` editar y eliminar (`data-tone="danger"`) en un ejercicio propio. Último a la derecha, `IconButton` `info` «Cómo funciona esta página», que abre el **tutorial** (enmienda 2026-12-31, `FE-70`): la página queda bajo un velo `overlay` salvo la parte señalada, con contorno `accent`; al lado, un globo `surface` con flecha, título en `title-md`, texto en `ink-muted`, «1 de 10» en `caption` y `Button` `primary` «Siguiente». La cruz `close` ocupa el lugar exacto del ícono.
2. Los `Badge` «Gimnástico» y «Recomendado», neutros, van en la card de base al lado de «Vigente» y bajan de línea si no entran; sin marcas, debajo del aviso.
3. `Alert` de error.
4. `Card` **RM base**: label «RM base» o «Máximo de reps» + `Badge` «Vigente» (acento), siempre el registro más nuevo (enmienda 2026-12-22, `FE-50`: ya no hay «Histórico»); cifra en `display-lg`, unidad en `ink-muted`, fecha en `caption`/`tabular-nums`; si la vigente es menor que la mejor de la historia, «Mejor marca: 117,5 kg · 03/11/2026» en `caption` e `ink-muted` (enmienda 2026-12-22, `FE-32`). El comentario va en «Mis notas» (enmienda 2026-12-23, `FE-54`). Con más de una marca, a la derecha de la fila de la cifra y alineado abajo: «Evolución» en `caption` `ink-muted` y el % en `title-lg` `tabular-nums`, sin color, como en Estadísticas (enmienda 2026-12-29, `FE-66`).
5. Si genera dolor: `Alert` con `zap`, debajo de la card de base. Las **notas** van debajo de la calculadora (en un gimnástico, debajo de la card de base), en dos `Card` plegables, cada una solo si tiene algo escrito: «Mis notas» (la observación de un ejercicio propio y el comentario del RM vigente) y «Notas de la profe» (la observación de uno del catálogo). Arrancan cerradas (enmienda 2026-12-23, `FE-54`).

   Las cinco secciones plegables llevan un ícono en el título y debajo una línea en `caption` `ink-muted` que dice para qué sirven, visible también cerradas (enmienda 2026-12-23, `FE-60` y `FE-61`): `file-text` Mis notas, `message-square` Notas de la profe, `barbell` Mis Series, `calculator` Estimación de RM y `trending-up` Historial.
6. **Sólo si no es gimnástico:**
   - `LoadDial` centrado con el resultado, el porcentaje activo y el RM de referencia; debajo, el chip de nivel («Nivel 3 · carga media»). Va primero (enmienda 2026-12-23, `FE-54`).
   - `PercentGrid` de 65/75/80/85/90/95 con el peso de cada uno, que manda sobre el porcentaje (sin tick de nivel desde la v2, `UI-6`). A 360×640 se ven los seis debajo del dial sin desplazarse, salvo con «Genera dolor».
   - `Card` con `Field` «Porcentaje personalizado» (1 a 200, sufijo `%`) y `Segmented` «Redondeo (kg)» con Exacto / 1,25 / 2,5 / 5.
   - `Card` plegable **Mis Series** (spec 018, `FE-49`, enmienda 2026-12-23), debajo de las notas y solo con RM: el `title-md` es el botón de 44 px, con la cantidad («Mis Series · 3») y `chevron-right`. Arranca cerrada. Adentro, `Field` «Repeticiones» y «Carga (kg)» lado a lado, como se lee la serie, y `Button` `secondary` a ancho completo «Agregar serie»; debajo, la lista: «5 × 80 kg» en `text-num-lg`, la fecha en `text-num` `ink-muted` y un `IconButton` `trash`, con hairline `line` entre filas. Con 20, una línea en `ink-muted` ocupa el lugar del formulario. Si una serie hace subir el RM estimado, el aviso va entre el título y el panel, visible también cerrada: el texto en `ink`, sin color, y `Button` `secondary` «Guardar como RM» (`FE-51`).
   - Debajo de la `Card` del porcentaje personalizado, **compartir**: una `Card` a todo el ancho que es un solo botón, con borde `line-control` para que se lea como tal. Ícono `share` y «Compartir mi RM» en `title-md`, y debajo, en `caption` `ink-muted`, «Compartí tu RM en otras apps, obtené una captura de tu RM y no te olvides de etiquetar a Don't Quit.». También está en un gimnástico, debajo de la card de base, con «Compartir mi marca» y «tu marca» (enmienda 2026-12-31, `FE-71`; antes era un ícono en la card de base). Abre un `Modal` con el mismo título, la vista previa de la imagen, el texto, «Copiar texto» `secondary` y «Compartir» como único primario («Descargar» donde el navegador no comparte archivos).
7. `Button` `soft` a ancho completo «Registrar nuevo RM» (acento suave como el chip de carga elegido, enmienda 2026-12-16) que se despliega en una `Card` con los campos del registro y las acciones Cancelar / Guardar. La card va antes de la estimación y del historial (enmienda 2026-12-16). El botón está siempre a la vista, en la barra fija de abajo (`bv-cta-bar--fixed`, tamaño `lg`, fondo opaco), y con el formulario abierto no está. Al guardar, encima del botón aparece durante 6 segundos el aviso «Guardado» con la diferencia contra la marca anterior: `ink` sobre `base` invertidos, `radius-md` e ícono `check` (enmienda 2026-12-22, `FE-32`). Si la marca es un récord, el aviso suma «¿Compartís tu nuevo RM?» con «Ahora no» y «Compartir», y se queda hasta que el atleta elige (enmienda 2026-12-31, `FE-69`).
8. **Sólo si no es gimnástico:** `Card` **Estimación de RM** (spec 010, `FE-14`): el `title-md` es un botón de 44 px con `chevron-right` que gira 90° al abrir (`aria-expanded`). Arranca siempre cerrada (enmienda 2026-12-16). Adentro, `Field` «Peso levantado (kg)» y «Repeticiones», la fila «RM estimado» con la cifra en `title-lg` `tabular-nums` («—» sin datos) y `Button` `secondary` a ancho completo «Guardar como RM». Va debajo del botón de registro y antes del historial.
9. `Card` plegable **Historial**, como las dos anteriores (enmienda 2026-12-23, `FE-54`): arranca cerrada. Adentro, el hint «Tocá un RM para ver sus series», solo si alguno tiene (enmienda 2026-12-22, `FE-50`); con 2 marcas o más, el **gráfico de progreso** (spec 008, `FE-15`): línea de 2 px en `ink-muted`, puntos de 8 px en `ink` con anillo `surface`, el elegido en `accent` con guía vertical en `line-control`, guías de mínimo y máximo y eje en hairline `line`, rótulos `tabular-nums` en `ink-muted` y, debajo, valor, fecha y comentario del punto elegido. Después, la lista de `HistoryRow` sin borde propio, con hairline `line` entre filas; el más nuevo con `Badge` «Vigente», sin elegido: la calculadora usa siempre el vigente. El que tiene series dice cuántas y las despliega debajo (enmienda 2026-12-22, `FE-50`). En un ejercicio del catálogo cada `HistoryRow` lleva al costado los `IconButton` editar y borrar (`data-tone="danger"`), porque no tiene pantalla de edición (`FE-12`).
10. ~~`Modal` de técnica~~ (retirado en la v2, `FE-10`) y `Modal` de confirmación de borrado.

**Cambia:** el disco deja de interpolar un HSL calculado en JS y pasa a los cinco niveles discretos de la escala (`load-1`…`load-5`), con el nivel escrito al lado; el número del centro va en `ink`, no en el color de la carga; los chips de % ganan el tick de nivel y pierden el relleno naranja de reposo; la grilla y todas las cifras pasan a cifras de ancho fijo (`tabular-nums`).

## `/exercises/:id/edit` — Editar ejercicio

1. `PageHeader`: «‹» al ejercicio y «Editar ejercicio».
2. `Card` **Nombre**: `Field` + `Button` `secondary` «Guardar nombre».
3. `Card` **Observación y dolor**: `Field` textarea + checkbox de dolor + `Button` `secondary` «Guardar».
4. Sección **Historial**: cada registro como `Card` colapsada con fecha y valor y dos `IconButton` (editar, borrar); al editar, la card se abre con los campos del registro y Cancelar / Guardar.
5. `Button` `secondary` a ancho completo «Agregar registro», que despliega su `Card`.
6. `Card` `--danger` **Eliminar ejercicio** con la explicación y `Button` `danger` a ancho completo.
7. Dos `Modal` de confirmación: borrar un registro y borrar el ejercicio.

**Cambia:** la zona destructiva pasa a `Card --danger` con borde `danger` pleno (antes `border-danger/30`); los botones de guardado de cada card quedan `secondary` para que el único primario de la pantalla sea el que el usuario busca.

## La imagen de una marca (spec 019)

1080 × 1920, para una historia, con todo dentro del 4:5 del medio, que es lo que queda si se la publica en el feed. Usa siempre los tokens del tema oscuro, aunque la app esté en el claro: fondo `base` y letra `ink`. De arriba a abajo: `Logo` y nombre, «MI RM» o «NUEVO RM», el ejercicio, la cifra con su unidad, cuánto subió en una pastilla si es un récord, el logo de Don't Quit y su cuenta de Instagram. Sin acento ni escala de carga.

## `/cuenta` — Tu cuenta

Agrupada por tema (enmienda 2026-12-23, `FE-57`): lo que se abre va en filas `.bv-action` dentro de la card de su grupo, no en botones sueltos.

1. `PageHeader`: «‹» a Ejercicios y «Tu cuenta».
2. En la card de alias y email, `IconButton` `pencil` «Editar alias» a la derecha del alias (`FE-37`). Abre un `Modal` con un `Field` «Alias», la ayuda «Así te mostramos en la app.» y Cancelar / Guardar. «Estadísticas» ya no está acá: se abre desde el encabezado del inicio.
3. Solo para el admin, `Card` **Administración**: «Código de acceso» (`lock`), que abre `/cuenta/codigo` (`FE-36`), y «Compartir la app» (`share`, `FE-44`), que abre un `Modal` con una línea de `bv-modal__text`, el QR, la dirección en `caption` `ink-muted` centrada y «Enviar por WhatsApp» como único primario. El QR es `ink` sobre `base` dentro de un recuadro con `data-theme="light"` y `radius-md`: oscuro sobre blanco también en tema oscuro. Ocupa el ancho del panel hasta 320 px, con el margen de 4 módulos adentro. Con un código publicado, debajo de la dirección va «Código de acceso» en `label` `ink-muted` y el código en `title-lg` `tabular-nums`, centrado; si no se pudo leer, un `Alert` y «Reintentar» ocupan el lugar del primario.
4. `Card` **Apariencia** (`FE-34`): «Color» con las seis pastillas del `AccentPicker` y un `Button` `secondary` a ancho completo con el tema al que se cambia.
5. `Card` del box (CTA-A14): de título, el logo de Don't Quit a 168 px; el aviso «Aplicación de uso exclusivo» en `body` 600 y su texto en `ink-muted`, sin color de alerta porque informa y no advierte; y las filas «Compartir la app» (`share`, solo para el atleta; el admin la tiene en **Administración**), «Instagram» (`instagram`) y «Don't Quit Program» (`globe`), que se abren en otra pestaña. La del atleta abre primero un `Modal` de aviso, «Solo para la gente de Don't Quit», con Cancelar / Aceptar; recién después va el del QR, sin el código de acceso (enmienda 2026-12-31, `FE-68`).
6. `Card` **Ayuda** (CTA-A15): la fila «WhatsApp» (`message-circle`). Es un botón y no un link: el número del autor no se muestra, tampoco al mantener apretado o pasar el mouse.
7. `Button` `secondary` a ancho completo «Cerrar sesión» y, debajo, «Eliminar cuenta»: un `.bv-link` con `data-tone="danger"` y área de 44 px, con la explicación al lado en `caption` e `ink-muted` (`FE-42`). No lleva `Card --danger` ni botón rojo; el rojo pleno queda para la confirmación.
8. Al pie: «Versión {versión}» en `caption`, `ink-muted`, centrado (CTA-A11).

## `/cuenta/codigo` — Código de acceso (solo el profe, spec 016)

1. `PageHeader`: «‹» a Tu cuenta y «Código de acceso».
2. Sin código: una línea en `ink-muted` y `Button` `primary` `lg` a ancho completo «Publicar un código».
3. Con código, `Card`: el código en `display-lg` `tabular-nums` con espaciado, para leerlo en voz alta o copiarlo a la pizarra, y `Button` `secondary` «Copiar», que pasa 2 segundos a `check` «Copiado». Un código largo se parte y el botón baja. Debajo, hace cuánto se publicó y cuántos lo cargaron en `caption` `ink-muted`; el comentario, tras una línea `line`.
4. Con código, «Enviar por WhatsApp» a ancho completo, el único primario (`FE-46`). Debajo, `Button` `secondary` a ancho completo «Publicar un código nuevo». Abre un `Modal` con el aviso, `Field` «Código» y «Comentario (opcional)», y Cancelar / Publicar.
5. `Card` «Ver quién lo cargó»: el `title-md` es un botón de 44 px con `chevron-right` que gira 90°, como «Estimación de RM». Arranca cerrada. Adentro, «Última actualización» y las listas «Con el código» y «Sin el código», por alias, sin borde por fila ni chevron porque no se tocan.

## Código de acceso — la pantalla del atleta (spec 016)

No tiene dirección propia: ocupa el lugar de la que se iba a abrir. Un `AuthLayout` con el título y una línea; el comentario del profe en `.bv-note`, sin etiqueta; `Field` «Código» y `Button` `primary` `lg` «Entrar». Al pie, «Cerrar sesión» y «Eliminar cuenta» como en «Tu cuenta».

## `/estadisticas` — Estadísticas

1. `PageHeader`: «‹» a Ejercicios y «Estadísticas». Dentro de un atleta, «‹» a Atletas y el alias; ahí no está el selector «Mías» / «Atletas». Dentro de un ejercicio de «Por ejercicio», igual, con su nombre.
2. `Alert` si falló la carga.
3. Sección **Evolución** (`title-md`): `Segmented` «Período» a ancho completo con 3 meses / 6 meses / 1 año / Todo. Debajo, una `Card` centrada con `caption` «Promedio», la cifra en `display-lg` `tabular-nums` («+8,3 %») y `caption` «en {n} ejercicios», ambos en `ink-muted`. Después, una fila por ejercicio con el mismo `.bv-row` de la Home: nombre, debajo «100 → 112,5 kg» en `ink-dim`, y a la derecha el % en `tabular-nums`; sin % va «Una sola marca» o «Sin marcas en el período» en `caption` `ink-dim`. El % no lleva color: el signo dice la dirección (el acento queda para la selección). Sin ningún %: «Todavía no hay marcas para comparar en este período.» en `ink-muted`.
4. ~~Sección **RM por ejercicio**~~ (retirada 2026-12-23, `FE-53`): repetía el inicio.
5. Primera carga: dos `Skeleton` de 81 px.
6. **Atletas** (solo el profe): debajo del primer `Segmented`, otro igual, «Ver», con «Por atleta» y «Por ejercicio». En «Por ejercicio», una `.bv-row` por ejercicio con «{n} atletas» en `ink-dim` y el chevron. Al abrir uno, una sola `Card` con una línea por atleta (`.bv-marks`): alias entero (17/500, puede ocupar varias líneas), fecha y «Hace más de 90 días» en `ink-dim`, y el valor en `tabular-nums` a la derecha. Las líneas no tienen borde propio ni chevron porque no se tocan. Con un código publicado aparecen solo quienes lo cargaron (`FE-36`). En «Por atleta», arriba del buscador, una `Card` con «Activos» e «Inactivos» en dos columnas: el label en `label` `ink-muted`, la cifra en `title-lg` `tabular-nums` y, debajo, qué quieren decir en `caption` `ink-muted` (`FE-47`). Las cifras no llevan color: ni activo es bueno ni inactivo es un error.
7. Si la lectura falló y no hay nada guardado: `Alert` y `Button` `secondary` «Reintentar», que gira mientras vuelve a leer.

## `*` — No encontrada

Columna centrada vertical: `404` en `display-xl` y `accent-ink`, `h1` `title-md` «Esta página no existe», una línea en `ink-muted` y `ButtonLink` `secondary` «Ir al inicio».

**Cambia:** el `404` pasa de relleno de acento a `accent-ink`, porque a 48px un neón sobre blanco no llega ni a 3:1.
