# Spec 001 — Identidad: registro, inicio de sesión y recuperación

> **Estado:** lista para planificar. **Qué** y **por qué**.

## Por qué

La persona necesita una cuenta propia para que sus RMs estén guardados en la nube y disponibles en todos sus dispositivos, con una forma estándar de entrar (Google en un toque, o email y contraseña) y de recuperar el acceso.

## User stories

- **US1** — Como persona nueva, quiero crear mi cuenta con email y contraseña, para empezar a registrar mis RMs.
- **US2** — Como persona nueva o existente, quiero entrar con mi cuenta de Google, para no crear ni recordar otra contraseña.
- **US3** — Como usuario con cuenta de email, quiero iniciar sesión con email y contraseña.
- **US4** — Como usuario que olvidó su contraseña, quiero recibir un email para definir una nueva.
- **US5** — Como usuario, quiero que la app me muestre con un nombre visible (alias).
- **US6** — Como usuario, quiero que mi sesión se mantenga entre visitas.

## Criterios de aceptación

### Pantallas

- **IDN-A1** — Login y registro ofrecen "Continuar con Google" arriba, un divisor "o con tu email" y el formulario, en la misma pantalla, usables con una mano.
- **IDN-A2** — **Login** (`/login`): título "Iniciá sesión", subtítulo "Tus RMs y cargas, listos para entrenar.". Campos Email y Contraseña; botón "Entrar"; link "Olvidé mi contraseña"; footer "¿No tenés cuenta? Creá una".
- **IDN-A3** — **Registro** (`/register`): título "Creá tu cuenta", subtítulo "Tus RMs guardados en la nube, en todos tus dispositivos.". Campos Alias (hint "Así te mostramos en la app."), Email, Contraseña (hint "Mínimo 8 caracteres."), "Repetí la contraseña"; botón "Crear cuenta"; footer "¿Ya tenés cuenta? Iniciá sesión".
- **IDN-A4** — **Recuperación** (`/recover`): título "Recuperá tu contraseña", subtítulo "Te mandamos un link para elegir una nueva.", campo Email, botón "Enviar instrucciones", footer "Volver a iniciar sesión".

### Registro con email

- **IDN-A5** — Validaciones (errores bajo cada campo): email válido; contraseña de 8 a 128; alias de 2 a 40 (letras con o sin acento, números, espacios, punto, guion y guion bajo; sin espacios en los extremos); las dos contraseñas iguales ("Las contraseñas no coinciden"). El alias es solo un nombre visible: no sirve para entrar y puede repetirse entre usuarios.
- **IDN-A6** — Si el email ya está registrado: "Ya existe una cuenta con ese email." con links "Iniciar sesión" y "Recuperar contraseña".
- **IDN-A7** — Tras registrarse se envía un email de verificación. No verificar no impide usar la app.
- **IDN-A8** — La cuenta nueva queda lista con los ejercicios precargados (spec 003) y entra a la Home.

### Google

- **IDN-A9** — El primer acceso con Google crea la cuenta y la deja lista (precarga incluida) sin pasos extra; los siguientes entran directo.
- **IDN-A10** — Alias con Google: el nombre de la cuenta de Google; si no tiene, lo que va antes del @ del email. Se ajusta a las reglas del alias (se eliminan caracteres no permitidos, se colapsan espacios, se recorta a 40); si queda con menos de 2 caracteres, "Atleta".
- **IDN-A11** — Si la persona cierra la ventana de Google sin terminar, vuelve a la pantalla sin mensaje de error.

### Inicio de sesión

- **IDN-A12** — Credenciales incorrectas o email inexistente → un único mensaje genérico "Email o contraseña incorrectos.".
- **IDN-A13** — Demasiados intentos → "Demasiados intentos. Esperá unos minutos.".
- **IDN-A14** — La sesión persiste entre visitas hasta cerrar sesión.

### Recuperación

- **IDN-A15** — Siempre responde con el mismo mensaje, exista o no la cuenta: pantalla "Revisá tu correo" con "Si existe una cuenta con ese email, te enviamos las instrucciones." y botón "Volver a iniciar sesión".
- **IDN-A16** — El link del email permite definir una contraseña nueva y después entrar con ella.

### Comunes

- **IDN-A17** — Login, registro y recuperación requieren conexión; sin señal: "Necesitás conexión para esto. Revisá tu señal y probá de nuevo.".
- **IDN-A18** — Mientras una acción está en curso, su botón muestra spinner y **todos** los botones de la pantalla quedan deshabilitados; un doble toque no dispara dos acciones.
- **IDN-A19** — En la Home el usuario se ve como "Hola, {alias}".

## Edge cases

- **Mismo email por ambos métodos:** una sola cuenta con los mismos datos, nunca dos. Si la plataforma no puede vincular, mensaje `USE_ORIGINAL_METHOD`.
- **Doble toque en "Continuar con Google" o "Crear cuenta":** una sola cuenta y una sola precarga.
- **Email con mayúsculas o espacios:** `Ana@Mail.com ` y `ana@mail.com` son la misma cuenta.
- **App instalada (modo standalone) o popup bloqueado:** el login con Google usa redirección en vez de ventana emergente.
- **Cuenta de Google sin nombre:** se usa lo que va antes del @.
- **Nombre de Google con emojis o símbolos:** se eliminan; si no queda nada útil, "Atleta".
- **Perfil todavía sin crear al resolver la sesión** (registro en curso o sin señal): el alias provisorio sale del perfil del proveedor; se actualiza al terminar.

## Fuera de alcance

- Entrar con alias. Preguntas de seguridad.
- Otros proveedores (Apple, Facebook, GitHub), link mágico, 2FA.
- Editar alias, email o contraseña desde la app.
- Verificación de email obligatoria.
