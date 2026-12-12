# Spec técnica 001 — Identidad

## 1. Componentes

| Pieza | Responsabilidad |
| --- | --- |
| `AuthService` (puerto, ver 000 §2) | Habla con el proveedor de identidad; mapea todos sus errores a `AppError`. |
| Contexto de sesión | Expone `{ user, ready, signInWithGoogle, signInWithEmail, register, sendPasswordReset, logout, deleteAccount }`. |
| Guardas de ruta | `ProtectedRoute` y `PublicOnlyRoute` (000, FUN-A3..A5). |
| `useAuthAction` | Estado compartido de las pantallas de auth: una acción a la vez, errores de campo y de banner. |
| Dominio | `aliasFromProfile`, esquemas `registerSchema`, `loginSchema`, `resetSchema`. |

## 2. Resolución de sesión

```
onChange(authUser):
  id = ++secuencia
  if authUser:
     profile = getProfile(uid)  (si falla o no hay red → null)
     user = { uid, alias: profile?.alias ?? aliasFromProfile(displayName, email), email, emailVerified }
  else user = null
  si id != secuencia → descartar (llegó tarde una resolución vieja)
  set(user); ready = true
```

- Tras `register`, `signInWithEmail` o `signInWithGoogle` se vuelve a resolver explícitamente con el usuario devuelto (el alias guardado gana sobre el provisorio).
- `ready = false` hasta la primera resolución → spinner de pantalla completa.

## 3. Registro con email

1. Validar `{alias, email, password}` con el esquema + igualdad con la confirmación (error en `fields.confirm`). Todo falla junto: se muestran todos los errores de campo a la vez.
2. Crear la credencial en el proveedor (email normalizado).
3. `ensureSeeded(uid, alias, todayLocal)` (spec 003 tech §3).
4. Enviar email de verificación (fallo no bloqueante).

## 4. Google

- Flujo: `chooseGoogleFlow({ standalone, popupBlocked })` → `'redirect'` si la app corre instalada o el popup fue bloqueado; si no, `'popup'`.
- En el redirect, al volver, el resultado se procesa en el arranque.
- Primer acceso: `ensureSeeded(uid, aliasFromProfile(displayName, email), todayLocal)`. Idempotente: accesos posteriores devuelven `'existing'` sin tocar nada.
- Cancelación (`popup cerrado`, `request cancelado`) → `CANCELLED` → la UI lo ignora.
- El mismo email por ambos métodos debe resolver a **un único uid** (configurar el proveedor para "una cuenta por email").

### `aliasFromProfile(displayName, email)`

```
clean(s) = normalizar NFC → quitar todo lo que no sea [\p{L}\p{N} ._-] → colapsar espacios → trim
source   = clean(displayName) si no vacío, si no clean(parte local del email)
alias    = source[0..40] (sin dejar medio par sustituto UTF-16) → trim
return alias.length ≥ 2 ? alias : 'Atleta'
```

Casos de test: `('Ana Pérez', 'a@x.com')` → `'Ana Pérez'`; `(null, 'juan.cruz@gmail.com')` → `'juan.cruz'`; nombre de 50 caracteres → 40; `(null, 'a@x.com')` → `'Atleta'`; emojis/símbolos se eliminan antes de recortar.

## 5. Login y recuperación

- Login valida `{ email (normalizado), password (1–128, "Ingresá tu contraseña") }`.
- Mapeo de errores del proveedor → códigos de 000 §5. Credencial inválida, contraseña incorrecta y usuario inexistente → **todos** `BAD_CREDENTIALS`.
- `sendPasswordReset` **traga** el error "usuario no encontrado" y resuelve igual (anti-enumeración). Errores de red sí se propagan (`NETWORK`).
- Plantillas de email del proveedor en español.

## 6. `useAuthAction`

```
run(kind: 'email' | 'google', action):
  si running → return            // ref síncrono: corta el doble toque antes del re-render
  running = true; busy = kind; error = null; fields = {}
  try action()
  catch e → AppError
     VALIDATION → fields = primer mensaje por campo
     CANCELLED  → nada
     otro       → error (banner)
  finally running = false; busy = null
```

Todos los botones de la pantalla: `disabled = busy != null`; spinner solo en el de `busy`.

## 7. Seguridad

- Protección contra enumeración de emails activada en el proveedor.
- Rate limiting / atestación del cliente activados (primero en modo monitor, luego exigido cuando las métricas muestren tráfico legítimo).
- La app nunca guarda contraseñas ni tokens propios en almacenamiento accesible por scripts más allá de lo que gestiona el SDK del proveedor.

## 8. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| IDN-A5 | Unit (esquemas) + componente | Tablas de límites del alias/password; confirmación distinta; errores bajo campos |
| IDN-A6 | Componente + integración | `EMAIL_TAKEN` muestra links |
| IDN-A8, A9 | Integración | Primera vez → `'created'` y 11 ejercicios; segunda → `'existing'`; dos en paralelo → 11 exactos |
| IDN-A10 | Unit | Casos de `aliasFromProfile` |
| IDN-A11 | Unit + componente | Cancelar no muestra banner |
| IDN-A12, A13, A17 | Unit (mapeo) + componente | Mensajes exactos |
| IDN-A15 | Componente + integración | Mismo resultado con email existente e inexistente |
| IDN-A18 | Componente | Doble submit → una sola llamada al servicio |
| Guardas | Componente | Sin sesión → login con `from`; con sesión → destino |
