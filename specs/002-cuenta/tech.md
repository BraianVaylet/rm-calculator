# Spec técnica 002 — Tu cuenta

## 1. Cerrar sesión

```
logout():
  si pendingWrites > 0 → pedir confirmación (CTA-A3)
  authService.signOut():
     1. cerrar sesión en el proveedor
     2. cerrar la instancia local de datos
     3. borrar la caché/persistencia local de datos del dispositivo
     4. recargar el estado de la app (recarga completa o reset equivalente)
  resolver sesión → null → guardas llevan a /login
```

El orden importa: la persistencia local solo puede borrarse con la instancia de datos cerrada.

## 2. Eliminar cuenta

```
deleteAccount(password?):
  1. reauthenticate(password?)          // Google: flujo de Google; email: contraseña
       → CANCELLED: abortar en silencio
       → BAD_CREDENTIALS en el modal: mostrar error y permitir reintentar
  2. accountRepo.deleteAllData(uid)     // en lotes; cascada completa
  3. authService.deleteAccount()        // borra la identidad
       → REAUTH_REQUIRED: abrir el modal de contraseña y reintentar desde 1
  4. limpiar datos locales (como en logout)
  5. resolver sesión → null
```

- **Reautenticar primero** evita borrar los datos y que después falle el borrado de la identidad por "login no reciente".
- Sin funciones de servidor: el borrado lo hace el cliente bajo las reglas de autorización (el dueño puede borrar todo lo suyo).
- Si 3 falla definitivamente tras 2, el próximo login ejecuta `ensureSeeded` y crea una cuenta vacía con precarga. Aceptado y documentado.

### `deleteAllData(uid)`

- Borra todos los registros de todos los ejercicios, todos los ejercicios y el perfil.
- En lotes acotados (respetar el máximo de operaciones por lote de la plataforma; p. ej. ≤ 500). Debe funcionar con **más de un lote** (test con > 500 registros).
- No toca datos de otros usuarios.

## 3. Estados de UI

| Estado | Efecto |
| --- | --- |
| `busy` | Deshabilita ambos botones; spinner en el diálogo activo |
| `pending > 0` | Logout pasa por confirmación; eliminar deshabilitado con texto CTA-A8 |
| `reauth != null` | Modal de contraseña abierto con su propio error |
| `error` | Banner arriba de la pantalla |

## 4. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| CTA-A2, A3 | Componente | Sin pendientes → `logout` directo; con pendientes → diálogo y luego `logout` |
| CTA-A4 | Integración | Tras `signOut` la persistencia local queda vacía |
| CTA-A5..A7 | Componente + integración | Confirmación → reauth → borrado; tras `deleteAllData` no quedan perfil, ejercicios ni registros; otro usuario intacto |
| CTA-A6 | Componente | `REAUTH_REQUIRED` abre modal; `BAD_CREDENTIALS` en el modal muestra error |
| CTA-A8 | Componente | Botón deshabilitado y texto con `pending > 0` |
| CTA-A10 | Componente | `CANCELLED` no muestra banner |
