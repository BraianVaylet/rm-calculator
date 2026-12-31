# Spec 016 — Código de acceso y alias editable

> **Estado:** lista para implementar (2026-12-22). Pedidos del autor del 2026-12-22. Decisiones en `DEC-6` (`docs/ACTION_PLAN.md`) y en `docs/BITACORA.md`. Los contratos, el modelo y las reglas están en [`tech.md`](tech.md).

## Por qué

- **El link de la app es público.** Hoy cualquiera que lo tenga crea una cuenta y ve los ejercicios del box, también quien dejó de entrenar.
- **Dar de baja a mano no escala:** el profe tendría que acordarse de cada persona. Con un código que renueva cuando quiere, quien sigue en el box lo carga una vez y quien se fue queda afuera solo.
- **Al profe le llega solo el alias.** Si alguien puso uno que no se reconoce, hoy no tiene cómo cambiarlo.

## Historias

- **US1** — Como profe, quiero publicar un código y renovarlo cuando haga falta, para que la app la usen solo los que entrenan en el box.
- **US2** — Como atleta, quiero cargar el código una sola vez y seguir como siempre, para que no me demore entre series.
- **US3** — Como atleta que vuelve al box, quiero cargar el código actual y encontrar mis marcas.
- **US4** — Como atleta, quiero corregir mi alias.

## Criterios de aceptación

### Atleta

- **ACC-A1** — Mientras el profe no publique un código, la app funciona como hoy: entra cualquier cuenta y nadie ve la pantalla del código.
- **ACC-A2** — Con un código publicado, el atleta que no cargó el vigente ve la pantalla «Código de acceso» en lugar de cualquier otra con sesión, sin que cambie la dirección: al cargarlo ve lo que iba a abrir. El profe nunca la ve.
- **ACC-A3** — La pantalla tiene: el título «Código de acceso», «Para usar la app necesitás el código del box. Se carga una sola vez, hasta que tu profe publique otro.», el comentario del profe si escribió uno, el campo «Código», «Entrar», «Cerrar sesión» y «Eliminar cuenta».
- **ACC-A4** — Se puede escribir en minúsculas y con espacios. Vacío: «Ingresá el código». Si no es el vigente: «El código no es correcto. Pedile el actual a tu profe.», debajo del campo y sin borrar lo escrito. Sin señal: «Necesitás conexión para esto. Revisá tu señal y probá de nuevo.», y no queda nada pendiente de enviar.
- **ACC-A5** — El código se carga una vez y vale en todos los dispositivos de la cuenta hasta que el profe publique otro.
- **ACC-A6** — El acceso se revisa al abrir la app, al iniciar sesión y al volver a la app otro día, nunca mientras se la usa. Quien ya había entrado entra al instante con lo guardado y la revisión corre por detrás. Si no se puede revisar (sin señal, cupo agotado), vale lo último que se supo: el habilitado entra como siempre, y a quien ya se le pedía el código se le sigue pidiendo. En un dispositivo sin nada guardado se espera hasta 3 segundos; después se entra, y si faltaba el código se pide cuando llega la respuesta.
- **ACC-A7** — Un código nuevo vence al anterior para todos, sin borrar nada: quien carga el nuevo encuentra sus marcas, y una marca cargada sin señal antes del cambio se sincroniza igual, aunque todavía no lo haya cargado.
- **ACC-A8** — El control es del servidor, no de la pantalla: sin el código vigente, una cuenta no puede leer los ejercicios del catálogo, y ningún atleta puede leer el código. Con la app abierta cuando el profe publica otro, se sigue viendo lo que ya estaba, sin errores.

### Profe

- **ACC-A9** — En «Tu cuenta», solo el admin ve «Código de acceso», que abre `/cuenta/codigo`. Un atleta que abre esa dirección va a «Tu cuenta».
- **ACC-A10** — Sin código publicado, la pantalla dice «Todavía no publicaste un código. Cualquiera con el link puede crear una cuenta y entrar.» y ofrece «Publicar un código». Con uno publicado muestra el código con «Copiar», el comentario, «Publicado hoy», «Publicado ayer» o «Publicado hace {n} días», cuántos lo cargaron («Lo cargó 1 atleta», «Lo cargaron {n} atletas», «Todavía no lo cargó nadie.») y «Publicar un código nuevo».
- **ACC-A11** — Publicar abre un diálogo con un código propuesto de 6 letras y números, sin los que se confunden (0 y O; 1, I y L), y un comentario opcional de hasta 300 caracteres, con la aclaración «Lo ven los atletas en la pantalla del código.». El código se puede cambiar por otro de 6 a 20 letras o números. Avisa: «Todos los atletas van a tener que cargarlo para seguir usando la app. En Estadísticas vas a ver a cada uno cuando lo cargue.». Necesita señal y lo dice; tocar dos veces publica uno solo.
- **ACC-A12** — «Ver quién lo cargó» muestra «Con el código» y «Sin el código», por alias, también a quienes no tienen marcas. Sale de la lectura del día de «Atletas» (ATL-A7), con su «Última actualización». Si el código se publicó después de esa lectura, en lugar de las listas dice «Mañana vas a ver acá quién cargó este código.».
- **ACC-A13** — Con un código publicado, «Estadísticas» («Por atleta» y «Por ejercicio») muestra solo a los atletas que lo cargaron. Si no lo cargó nadie: «Todavía nadie cargó el código de acceso.».
- **ACC-A14** — «Compartir la app» muestra el código vigente debajo del QR y lo suma al mensaje: «Sumate a RM DN'T-QT., la app del box para registrar tus RMs y saber cuánto cargar: {dirección}», en otra línea «Código de acceso: {código}» y, si el profe escribió uno, el comentario en la siguiente (enmienda 2026-12-22, `FE-46`). El código nunca va en la dirección ni en el QR. Sin código publicado, solo el link. Si no se pudo leer, dice «No pudimos leer el código de acceso. Probá de nuevo con conexión.» con «Reintentar», y no ofrece «Enviar por WhatsApp». _(enmienda 2026-12-31, spec 019)_ Vale para el profe: el atleta comparte sin el código (COM-A3).
- **ACC-A16** _(2026-12-22, `FE-46`)_ — Con un código publicado, la pantalla del profe tiene «Enviar por WhatsApp» como botón principal. Abre WhatsApp aparte, sin destinatario, con el mensaje «Código de acceso de RM DN'T-QT.: {código}», el comentario si hay y la dirección de la app, cada uno en su línea. Es para quien ya usa la app y tiene que cargar el código nuevo; para sumar a alguien está «Compartir la app». Sin código publicado no aparece.

### Alias

- **ACC-A15** — En «Tu cuenta», «Editar alias» cambia el alias con las reglas del registro. Se ve al instante en el saludo y queda para el próximo arranque, también sin señal. Fuera de límites se rechaza en la app y en el servidor.

## Edge cases

- El profe borra el código desde la consola de Firebase: la app vuelve a quedar abierta para todos, y el próximo código que publique no coincide con ninguno anterior.
- Dos códigos publicados iguales: el segundo también vence al primero. Lo que cuenta es la publicación, no el texto.
- Alguien elimina su cuenta y vuelve a registrarse: tiene que cargar el código.
- Primer ingreso con señal mala, sin que se pueda revisar el acceso: entra. El catálogo no se lee sin el código, y en cuanto el servidor lo rechaza se vuelve a revisar el acceso.
- El profe pierde el rol: pasa a necesitar el código como cualquiera.
- El comentario tiene varias líneas o un texto largo: se ve entero, sin desborde a 320 px.
- Alguien prueba códigos al azar: las reglas no limitan intentos. Lo cubren el largo del código (más de 800 millones de combinaciones) y App Check (`SEC-1`).
- Un mensaje reenviado también lleva el código: se acepta, y publicar uno nuevo lo vence.

## Fuera de alcance

- **Que el código venza solo.** Con un vencimiento automático nadie podría entrar hasta que el profe publique otro.
- **Dar de baja o bloquear a una persona,** o un código por persona.
- **Volver a dejar la app sin código** desde la app: se hace desde la consola.
- Historial de códigos.
- Cambiar el email o la contraseña desde «Tu cuenta».
