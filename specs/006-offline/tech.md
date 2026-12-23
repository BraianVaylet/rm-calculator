# Spec técnica 006 — Offline-first y sincronización

## 1. Requisitos de la plataforma de datos

La plataforma elegida (o la capa propia) debe ofrecer:

1. **Caché persistente local** de los datos del usuario (sobrevive recargas) con soporte **multi-pestaña**.
2. **Escrituras locales optimistas** encoladas sin red y reenviadas automáticamente al reconectar.
3. **Suscripciones reactivas** que emiten de inmediato con los cambios locales y marcan si hay escrituras pendientes (`meta.pending`).
4. **Confirmación asincrónica** por escritura (`synced` resuelve/rechaza).
5. **Lecturas desde caché** como respaldo ante error de red.
6. Política de conflictos **last-write-wins** por documento.

Si la plataforma no lo trae, el plan debe diseñar: almacén local (p. ej. base del navegador), cola de operaciones idempotentes con id generado en el cliente, reintentos con backoff y reconciliación.

## 2. Reglas de escritura

- **Nunca esperar la confirmación del servidor** para actualizar la UI o navegar: las operaciones devuelven `WriteResult.value` apenas la escritura queda aplicada localmente.
- **Sin transacciones con lectura** en operaciones que deban funcionar offline (fallan sin red). Única excepción: la precarga de cuenta (spec 003), que ocurre tras un login con red. _(enmienda 2026-12-22, spec 016)_ También cargar y publicar el código de acceso: sin red tienen que fallar, no quedar en cola.
- Ids generados en el cliente para entidades nuevas.
- Lecturas previas a una escritura (spec 004): servidor si hay red; ante error de red, caché.

## 3. Rastreador de escrituras pendientes

```
PendingTracker
  track(synced: Promise)   // +1 ahora; −1 al resolver o rechazar
  count() → n
  subscribe(cb(n)) → unsubscribe
  onError(cb(AppError)) → unsubscribe   // al rechazar: AppError recibido o SYNC_FAILED
  reset()                  // conteo a 0; lo anterior que resuelva o rechace después no cuenta ni avisa (FE-6)
```

- Cada `WriteResult.synced` de los repositorios se registra en un único tracker de la app.
- Alimenta: aviso "Cambios sin sincronizar" (OFF-A4), banner de rechazo (OFF-A5), confirmación de logout y bloqueo de eliminar cuenta (spec 002).

## 4. App shell offline

- Service worker que precachea el build (js, css, html, svg, png, woff2; sin webp desde `FE-10`) y responde navegación con `index.html`, **excluyendo** rutas de callback de identidad y de API.
- Fuentes: van en el precache (son del propio origen); sin caché de runtime (FE-8, 007 plan §4).
- ~~Actualización automática~~ _(enmienda v2, `FE-17`)_: la versión nueva queda esperando hasta que el usuario toca «Actualizar» en el aviso de APA-A11 (`007 tech` §5.1). Nunca se recarga sola.
- Los datos del usuario **no** se cachean en el service worker: los maneja la capa de datos (§1).

## 5. Limpieza

Al cerrar sesión o eliminar la cuenta: cerrar la instancia local de datos y borrar la persistencia local (spec 002 tech §1), y `reset()` del tracker: las escrituras de la instancia cerrada pueden no resolver nunca y no deben contar para la cuenta siguiente.

## 6. Tests requeridos

| Criterio | Nivel | Caso |
| --- | --- | --- |
| OFF-A2, A3 | Integración | Con datos observados: desactivar red → `create` y `addEntry` resuelven `value`; `watchList` emite el cambio con `pending: true`; `count() > 0`; reactivar red → `synced` resuelve, `pending: false`, `count() === 0`, y otra instancia lee el dato |
| OFF-A4 | Componente | `count > 0` muestra el aviso con rol de estado; `0` no |
| OFF-A5 | Unit + componente | `track` de promesa rechazada → `count` vuelve a 0 y `onError` recibe `AppError`; banner y "Entendido" |
| Tracker | Unit | 1 pendiente → 1 y suscriptor notificado; resuelve → 0; dos → 2 |
| OFF-A8 | Manual | Abrir la app instalada en modo avión |
