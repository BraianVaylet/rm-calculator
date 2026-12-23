# Spec 012 — Profe visible, ícono, barras del sistema y arranque instantáneo

> **Estado:** lista para planificar (2026-12-17). Pedido del autor del 2026-12-17. Enmienda CAT-A3 y CAT-A11 (009), APA-A10 (007) y amplía STA (011). Decisiones en `docs/BITACORA.md`.
>
> Respuestas del autor (2026-12-17): «usuario activo» = **atleta con al menos una marca**, sin importar cuándo; el ejercicio privado del admin **pide la primera marca** como el de un atleta; la barra de estado/navegación falla en **Android e iPhone**.

## Por qué

- El profe entra a la misma app que los atletas y no tiene cómo saber que tiene el rol activo.
- «Del profe» suena a obligación; «Recomendado» dice lo que es.
- El profe a veces quiere probar un ejercicio antes de recomendarlo.
- Instalada, la app se ve rara: el ícono no se distingue y las barras del sistema no siguen el tema elegido.
- **Entrar tarda.** El requisito duro es abrir, tocar el % y ver el peso en un box con señal mala. El 90 % de las visitas es consulta: los datos casi no cambian entre visitas.
- El profe quiere ver cómo progresan sus atletas sin pedirles el celular.

## Criterios de aceptación

### Rol visible y textos

- **MEJ-A1** — En la Home, en la misma línea que «Hola, {alias}», la cuenta admin ve un tag «ADMINISTRADOR» con el look del chip de carga elegido (borde `accent`, fondo `accent-soft`, texto `ink`). Un atleta no lo ve; mientras el rol no se conoce, tampoco.
- **MEJ-A2** — El badge del detalle de un ejercicio del catálogo dice «Recomendado» (enmienda de CAT-A11, que decía «Del profe»).

### App instalada

- **MEJ-A3** — El ícono de la app instalada (192, 512, maskable y `apple-touch-icon`) es el logo completamente negro sobre fondo blanco. _(Enmienda 2026-12-17: el logo pasa a ser los dedos cruzados de MEJ-A13; antes, la mancuerna.)_
- **MEJ-A4** — Instalada, la barra de estado sigue el tema elegido en la app (claro u oscuro), también la preferencia guardada al abrirla: `theme-color` y `color-scheme` según el tema en el primer pintado y en cada cambio; en iPhone, estilo de barra `default` en claro y `black` en oscuro (el sistema lo lee al abrir la app). _(Enmienda 2026-12-17: la barra de navegación de Android la pinta Chrome con el `theme_color` del manifest, fijo, y la web no la puede cambiar al alternar el tema. El manifest no lleva `theme_color`, así esa barra sigue el tema del teléfono.)_

### Logo y pantalla de inicio

- **MEJ-A13** — El logo de la app son los **dedos cruzados** (contorno, sin acento) en todas partes: header, pantallas de auth, favicon e íconos de la app instalada. Tiene dos versiones: fondo blanco con trazo negro (tema claro) y fondo negro con trazo blanco (tema oscuro). Reemplaza a la mancuerna.
- **MEJ-A14** — Al abrir la app, mientras carga, se ve la pantalla de inicio: fondo `base`, el logo centrado con un alto del **20 %** de la pantalla y debajo, en dos renglones, el nombre de la marca («RM DN'T-QT.») y «ES UNA PROMESA». Sigue el tema (claro: fondo blanco y trazo negro; oscuro: al revés) y aparece desde el primer pintado, antes de que cargue el JavaScript. No agrega espera: se va en cuanto la app puede mostrar la pantalla real.
- **MEJ-A15** — En login, registro y recuperación, arriba del título va la marca **centrada**, como en la pantalla de inicio: el logo más grande que antes (entre 80 y 120 px de alto según la pantalla; antes 52 px alineado a la izquierda) y debajo el nombre de la marca («RM DN'T-QT.»). El resto de la pantalla no cambia. _(Pedido del autor del 2026-12-17.)_

### Ejercicio público o privado del admin

- **MEJ-A5** — En «Nuevo ejercicio», el admin ve la casilla «Ejercicio público» con la ayuda «Lo ven todos los atletas de la app.», **marcada por defecto**. Marcada: se crea en el catálogo como hoy (CAT-A3). Desmarcada: el formulario pasa a ser el del atleta (primera marca, «Genera dolor») y se crea como ejercicio propio del admin, que solo ve él. Enmienda CAT-A3.

### Arranque instantáneo

- **MEJ-A6** — Al arrancar, Auth no carga el iframe de Google ni busca un resultado de redirect salvo que la app haya iniciado un redirect en esa pestaña.
- **MEJ-A7** — Con una sesión anterior en el dispositivo, la app entra directo a la pantalla pedida con la última lista y los últimos detalles conocidos, sin esperar a Auth ni a la red. Cuando llegan los datos nuevos, la pantalla se actualiza sola.
- **MEJ-A8** — Cerrar sesión, borrar la cuenta o que Auth informe que no hay sesión (u otra cuenta) borra la copia local de la sesión y de los datos: nada del usuario queda en el dispositivo (001 tech §7).

### Estadísticas de atletas (admin)

- **MEJ-A9** — En «Estadísticas», el admin ve un selector «Mías» / «Atletas» arriba; «Mías» (por defecto) es la pantalla de 011 tal cual. Un atleta no ve el selector. _(Enmienda del 2026-12-22, spec 017: dentro de «Atletas» hay un segundo selector, «Por atleta» / «Por ejercicio», LEC-A2.)_
- **MEJ-A10** — _(Enmienda del 2026-12-19, spec 014: el selector pasa a ser la lista con buscador y orden de ATL-A1..A3, y el elegido se abre en su vista, ATL-A4.)_ ~~«Atletas» lista en un selector «Atleta» a cada atleta activo (al menos una marca), por alias, sin el propio admin.~~ Del elegido, por cada ejercicio con marca, ordenados por nombre: el nombre, el RM vigente («RM del {fecha}» o «Marca del {fecha}» con el valor), el % de evolución del período elegido (mismo selector y reglas de STA-A2..A5) y el gráfico de progreso de 008 (con 2 marcas o más).
- **MEJ-A11** — Las reglas dejan al admin **solo leer** los perfiles, ejercicios y registros de todos los atletas; un atleta sigue sin poder leer nada de otro.
- **MEJ-A12** — Mientras carga, esqueletos; si falla, el `Alert` del catálogo de errores. Sin atletas activos: «Todavía ningún atleta registró marcas.» Al elegir otro atleta, esqueletos de sus ejercicios mientras cargan.
- **MEJ-A13** — Abrir «Atletas» no lee los registros de todos (cuota del plan gratis: 50.000 lecturas por día). La lista sale de perfiles, ejercicios y catálogo; los registros se leen solo del atleta elegido, una vez por atleta mientras la pantalla está abierta. _(Enmienda del 2026-12-17: 8 turnos de 22 personas por día; con meses de datos, una sola apertura leía más que la cuota.)_ _(Enmienda del 2026-12-22, ATL-A7: la lista y cada atleta se leen una vez por día.)_

## Edge cases

- Admin sin señal al crear un ejercicio privado: anda igual que el alta de un atleta (OFF).
- Sesión local de una cuenta y Auth resuelve otra (otra persona entró en el mismo navegador): se descarta la copia local antes de mostrar nada de la cuenta nueva.
- Copia local corrupta o de otra versión: se ignora y se arranca como hoy.
- Atleta que cambió el modo de un ejercicio y cuya última marca quedó en el otro modo: ese ejercicio no lo hace «activo» (se decide por la marca vigente, `current`). Si es su único ejercicio con marca, no aparece en la lista (MEJ-A13).
- Admin que también registra marcas propias: aparecen en «Mías», no en «Atletas».
- Vínculo a un ejercicio del catálogo borrado (huérfano) con marcas: aparece con el nombre del catálogo.

## Fuera de alcance

- Que el profe edite o borre datos de un atleta.
- Rankings o comparación entre atletas. _(Enmienda del 2026-12-22, spec 017: el profe ve las marcas de todos en cada ejercicio, LEC-A4. Los atletas siguen sin ver las de otros.)_
- Cambiar el modo de un ejercicio privado a público después de creado.
